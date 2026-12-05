require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const connectDB = require('./config/database');
const User = require('./models/User');
const Consultation = require('./models/Consultation');
const matchSymptoms = require('./services/symptomMatcher');

const app = express();
const PORT = process.env.PORT || 5000;
const COOKIE_NAME = 'healthcare_session';
const COOKIE_MAX_AGE = 8 * 60 * 60 * 1000;
const diseasesData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/diseases.json'), 'utf8'));

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '16kb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts. Try again later.' }
});

const analysisLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

const nearbyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

const authSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).when('$registration', {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  email: Joi.string().trim().email().max(254).required(),
  password: Joi.string().min(8).max(72).custom((value, helpers) => (
    Buffer.byteLength(value, 'utf8') <= 72 ? value : helpers.error('string.max', { limit: 72 })
  )).required(),
  consent: Joi.boolean().valid(true).when('$registration', {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional()
  })
});

const analysisSchema = Joi.object({
  symptoms: Joi.string().trim().min(2).max(2000).required()
});

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
  maxAge: COOKIE_MAX_AGE
});

const authenticate = asyncRoute(async (req, res, next) => {
  const token = req.cookies?.[COOKIE_NAME] || req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);

  if (!token) {
    return res.status(401).json({ success: false, error: 'Please sign in to continue.' });
  }

  try {
    const payload = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id name email');
    if (!user) {
      return res.status(401).json({ success: false, error: 'Session is no longer valid.' });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error instanceof URIError) {
      return res.status(401).json({ success: false, error: 'Please sign in again.' });
    }
    throw error;
  }
});

const issueSession = (user, res) => {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie(COOKIE_NAME, token, cookieOptions());
  return { id: user.id, name: user.name, email: user.email };
};

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'healthy' : 'unavailable',
    service: 'Healthcare API',
    database: connected ? 'connected' : 'disconnected'
  });
});

app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
  const { error, value } = authSchema.validate(req.body, { abortEarly: false, context: { registration: true } });
  if (error) {
    return res.status(400).json({ success: false, error: error.details[0].message });
  }

  const email = value.email.toLowerCase();
  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(value.password, 12);
  const user = await User.create({
    name: value.name,
    email,
    passwordHash,
    consentAt: new Date()
  });
  res.status(201).json({ success: true, user: issueSession(user, res) });
}));

app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const { error, value } = authSchema.validate(req.body, { abortEarly: false, context: { registration: false } });
  if (error) {
    return res.status(400).json({ success: false, error: error.details[0].message });
  }

  const user = await User.findOne({ email: value.email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(value.password, user.passwordHash))) {
    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
  }
  res.json({ success: true, user: issueSession(user, res) });
}));

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ success: true });
});

app.delete('/api/auth/me', authenticate, asyncRoute(async (req, res) => {
  await Consultation.deleteMany({ userId: req.user._id });
  await User.deleteOne({ _id: req.user._id });
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ success: true });
}));

app.post('/api/analyze-symptoms', authenticate, analysisLimiter, asyncRoute(async (req, res) => {
  const { error, value } = analysisSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({ success: false, error: error.details[0].message });
  }

  const predictions = matchSymptoms(value.symptoms, diseasesData);

  const resultPredictions = predictions.length > 0 ? predictions : [{
    disease: 'No close database match',
    matchPercent: 0,
    matchedSymptoms: [],
    description: 'This symptom database could not identify a close match. It cannot rule out illness; consult a qualified healthcare professional.'
  }];
  const consultation = await Consultation.create({
    userId: req.user._id,
    symptoms: value.symptoms,
    predictions: resultPredictions
  });

  res.json({
    success: true,
    message: 'Symptom information saved.',
    consultationId: consultation.id,
    predictions: resultPredictions
  });
}));

app.get('/api/consultations', authenticate, asyncRoute(async (req, res) => {
  const consultations = await Consultation.find({ userId: req.user._id })
    .select('symptoms predictions createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({
    success: true,
    consultations: consultations.map((item) => ({
      consultationId: item._id.toString(),
      timestamp: item.createdAt,
      symptoms: item.symptoms,
      results: { success: true, consultationId: item._id.toString(), predictions: item.predictions }
    }))
  });
}));

app.delete('/api/consultations', authenticate, asyncRoute(async (req, res) => {
  await Consultation.deleteMany({ userId: req.user._id });
  res.json({ success: true });
}));

const nearbyCache = new Map();
app.get('/api/nearby-care', nearbyLimiter, asyncRoute(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return res.status(400).json({ success: false, error: 'Valid latitude and longitude are required.' });
  }

  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = nearbyCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  const query = `[out:json][timeout:10];(node["amenity"~"hospital|clinic|doctors"](around:5000,${lat},${lng});way["amenity"~"hospital|clinic|doctors"](around:5000,${lat},${lng});relation["amenity"~"hospital|clinic|doctors"](around:5000,${lat},${lng});node["healthcare"~"hospital|clinic|doctor"](around:5000,${lat},${lng});way["healthcare"~"hospital|clinic|doctor"](around:5000,${lat},${lng});relation["healthcare"~"hospital|clinic|doctor"](around:5000,${lat},${lng}););out center tags;`;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'HealthcarePlus/1.0 (nearby-care search)' },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) {
    throw new Error(`OpenStreetMap search returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const distanceInKm = (placeLat, placeLng) => {
    const radians = (degrees) => degrees * Math.PI / 180;
    const dLat = radians(placeLat - lat);
    const dLng = radians(placeLng - lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat)) * Math.cos(radians(placeLat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };
  const uniqueElements = [...new Map(payload.elements.map((element) => [`${element.type}/${element.id}`, element])).values()];
  const places = uniqueElements.map((element) => {
    const tags = element.tags || {};
    const placeLat = element.lat ?? element.center?.lat;
    const placeLng = element.lon ?? element.center?.lon;
    if (!tags.name || !Number.isFinite(placeLat) || !Number.isFinite(placeLng)) return null;
    const address = [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']].filter(Boolean).join(' ');
    return {
      name: tags.name,
      address: address || tags['addr:full'] || '',
      type: tags.amenity || tags.healthcare,
      distance: `${distanceInKm(placeLat, placeLng).toFixed(1)} km`,
      lat: placeLat,
      lng: placeLng,
      phone: tags.phone || tags['contact:phone'] || '',
      facilities: []
    };
  }).filter(Boolean).sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));

  const data = {
    success: true,
    hospitals: places.filter((place) => place.type === 'hospital'),
    doctors: places.filter((place) => place.type !== 'hospital'),
    attribution: 'Map data © OpenStreetMap contributors'
  };
  nearbyCache.set(cacheKey, { data, expiresAt: Date.now() + 5 * 60 * 1000 });
  if (nearbyCache.size > 200) nearbyCache.delete(nearbyCache.keys().next().value);
  res.json(data);
}));

const buildDirectory = path.join(__dirname, '../frontend/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(buildDirectory)) {
  app.use(express.static(buildDirectory));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(buildDirectory, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
  }
  if (error.status === 413) {
    return res.status(413).json({ success: false, error: 'Request is too large.' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, error: 'Request body must be valid JSON.' });
  }
  if (error instanceof mongoose.Error.ValidationError || error.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'Invalid request data.' });
  }
  console.error('Request failed:', error.message);
  res.status(500).json({ success: false, error: 'An unexpected server error occurred.' });
});

async function startServer() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
  }
  await connectDB();
  return app.listen(PORT, () => {
    console.log(`Healthcare API listening on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Backend startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer, authSchema, analysisSchema };
