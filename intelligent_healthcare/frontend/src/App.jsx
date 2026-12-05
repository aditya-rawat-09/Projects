import React, { useState, useContext } from 'react';
import './App.css';
import { LanguageContext } from './context/LanguageContext';
import { AuthContext } from './context/AuthContext';
import { ThemeContext } from './context/ThemeContext';
import Auth from './components/Auth';
import Questionnaire from './components/Questionnaire';
import ResultsDisplay from './components/ResultsDisplay';
import History from './components/History';
import Bot3D from './components/Bot3D';
import DoctorsList from './components/DoctorsList';
import HospitalsList from './components/HospitalsList';

function App() {
  const { language, toggleLanguage, t } = useContext(LanguageContext);
  const { user, logout, deleteAccount, loading: authLoading, authError } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [showAuth, setShowAuth] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [currentView, setCurrentView] = useState('home');
  const [analysisResults, setAnalysisResults] = useState(null);
  const [requestError, setRequestError] = useState('');
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [accountError, setAccountError] = useState('');

  const startConsultation = () => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setRequestError('');
    setCurrentView('questionnaire');
  };

  const handleQuestionnaireComplete = async (answers) => {
    setAnalysisLoading(true);
    setRequestError('');
    try {
      const res = await fetch('/api/analyze-symptoms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          symptoms: `${answers.symptoms}. Duration: ${answers.duration}. Severity: ${answers.severity}`,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze your symptoms.');
      setAnalysisResults(data);
      setCurrentView('results');
    } catch (error) {
      setRequestError(error.message || 'Could not analyze your symptoms. Please try again.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const openHistory = () => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setCurrentView('history');
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Delete your account and all stored consultation history? This cannot be undone.')) return;
    setAccountError('');
    try {
      await deleteAccount();
      setCurrentView('home');
      setShowMenu(false);
    } catch (error) {
      setAccountError(error.response?.data?.error || 'Could not delete the account. Please try again.');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout request failed:', error);
    }
  };

  if (authLoading) {
    return <main className="loading">Connecting securely...</main>;
  }

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (currentView === 'questionnaire') {
    return (
      <Questionnaire
        onComplete={handleQuestionnaireComplete}
        onBack={() => setCurrentView('home')}
        error={requestError}
        loading={analysisLoading}
      />
    );
  }

  if (currentView === 'results') {
    return (
      <ResultsDisplay
        results={analysisResults}
        onBack={() => setCurrentView('home')}
      />
    );
  }

  if (currentView === 'history') {
    return (
      <History
        onBack={() => setCurrentView('home')}
        onViewResult={(results) => {
          setAnalysisResults(results);
          setCurrentView('results');
        }}
      />
    );
  }

  if (currentView === 'doctors') {
    return (
      <DoctorsList onBack={() => setCurrentView('home')} />
    );
  }

  if (currentView === 'hospitals') {
    return (
      <HospitalsList onBack={() => setCurrentView('home')} />
    );
  }

  return (
    <div className="app">
      {showAuth && <Auth onClose={() => setShowAuth(false)} />}
      {authError && <p role="alert">{authError}</p>}
      <nav className="navbar">
        <button className="hamburger" onClick={() => setShowMenu(!showMenu)}>
          <span></span>
          <span></span>
          <span></span>
        </button>
        <div className="logo">
          <div className="logo-text">Healthcare Plus</div>
        </div>
        <div className="navbar-right">
          <button className="lang-toggle" onClick={toggleLanguage}>
            {language === 'en' ? 'हिं' : 'EN'}
          </button>
          {user ? (
            <button className="nav-link login-btn" onClick={handleLogout}>{t('logout')}</button>
          ) : (
            <button className="nav-link login-btn" onClick={() => setShowAuth(true)}>{t('login')}</button>
          )}
        </div>
        <div className={`nav-links ${showMenu ? 'active' : ''}`}>
          <button className="close-menu" onClick={() => setShowMenu(false)}>✕</button>
          {user && (
            <div className="user-info">
              <div className="user-avatar">{user.name.charAt(0).toUpperCase()}</div>
              <div className="user-details">
                <div className="user-name-menu">{user.name}</div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>
          )}
          <button className="nav-link" onClick={() => { openHistory(); setShowMenu(false); }}>History</button>
          <button className="nav-link" onClick={() => { setCurrentView('doctors'); setShowMenu(false); }}>👨⚕️ Find Doctors</button>
          <button className="nav-link" onClick={() => { setCurrentView('hospitals'); setShowMenu(false); }}>🏥 Find Hospitals</button>
          <button className="nav-link" onClick={() => { scrollToSection('about'); setShowMenu(false); }}>{t('about')}</button>
          <button className="nav-link" onClick={() => { scrollToSection('features'); setShowMenu(false); }}>{t('features')}</button>
          <button className="nav-link" onClick={() => { scrollToSection('footer'); setShowMenu(false); }}>{t('contact')}</button>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          {user && (
            <button className="nav-link" onClick={handleLogout}>{t('logout')}</button>
          )}
          {user && <button className="nav-link" onClick={handleDeleteAccount}>Delete account and data</button>}
          {accountError && <p role="alert">{accountError}</p>}
          <button className="cta-button" onClick={() => { startConsultation(); setShowMenu(false); }}>
            {t('startConsultation')}
          </button>
        </div>
      </nav>
      
      <main className="hero">
        <div className="hero-content">
          <h1>Healthcare Plus</h1>
          <p className="hero-tagline">Healthcare for Good Today. Tomorrow. Always</p>
          <p className="hero-description">Review general health information, keep a private consultation history, and find nearby care listings. This service is not a medical diagnostic tool.</p>
          <div className="hero-stats">
            <div className="stat">
              <div className="stat-number">Private</div>
              <div className="stat-label">Consultations</div>
            </div>
            <div className="stat">
              <div className="stat-number">Open</div>
              <div className="stat-label">Care listings</div>
            </div>
            <div className="stat">
              <div className="stat-number">You</div>
              <div className="stat-label">Control your data</div>
            </div>
          </div>
        </div>
      </main>
      
      <button className="sticky-consult-btn" onClick={startConsultation}>
        {t('startConsultation')}
      </button>
      
      <div className="bot-assistant">
        <Bot3D onClick={startConsultation} />
      </div>
      
      <section id="about" className="about">
        <h2>{t('about')} Healthcare Plus</h2>
        <div className="about-content-detailed">
          <div className="about-text">
            <p>Healthcare Plus provides general symptom information and nearby care listings. Symptom matching is based on a limited reference dataset; it is not clinically validated and must not be used to diagnose or treat a condition.</p>
            <div className="about-features-list">
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>General symptom information, not a diagnosis</span>
              </div>
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>Reference dataset with limited coverage</span>
              </div>
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>Consult a qualified health professional for care decisions</span>
              </div>
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>Nearby listings sourced from OpenStreetMap</span>
              </div>
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>Multi-language support (English & Hindi)</span>
              </div>
              <div className="about-feature">
                <span className="feature-icon">✓</span>
                <span>Consultations stored in your account</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <section id="features" className="features">
        <h2>{t('features')}</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon-large">🔍</div>
            <h3>Smart Symptom Analysis</h3>
            <p>Simple keyword matching can show related reference information. Results are not a diagnosis and are not clinically validated.</p>
            <ul className="feature-list">
              <li>Multi-symptom detection</li>
              <li>Context-aware analysis</li>
              <li>Severity assessment</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="feature-icon-large">💊</div>
            <h3>Treatment Recommendations</h3>
            <p>Use results as general information only. Do not start, stop, or change medication based on this service.</p>
            <ul className="feature-list">
              <li>No treatment recommendations</li>
              <li>No medication advice</li>
              <li>Consult a qualified professional</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="feature-icon-large">🏥</div>
            <h3>Healthcare Network</h3>
            <p>Browse nearby OpenStreetMap hospital and clinic listings. Confirm availability and contact details directly with providers.</p>
            <ul className="feature-list">
              <li>Location-based search</li>
              <li>Listings from OpenStreetMap</li>
              <li>Confirm details with the provider</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="feature-icon-large">📊</div>
            <h3>Health History</h3>
            <p>Review and remove consultation records associated with your account.</p>
            <ul className="feature-list">
              <li>Consultation records</li>
              <li>Progress tracking</li>
              <li>Export reports</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="feature-icon-large">🌐</div>
            <h3>Multi-Language Support</h3>
            <p>Access healthcare information in your preferred language with support for English and Hindi.</p>
            <ul className="feature-list">
              <li>English interface</li>
              <li>Hindi support</li>
              <li>Easy switching</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="feature-icon-large">🔒</div>
            <h3>Privacy & Security</h3>
            <p>Your health data is protected with enterprise-grade security and complete privacy compliance.</p>
            <ul className="feature-list">
              <li>Sign-in required for consultations</li>
              <li>Delete your history from your account</li>
              <li>Location is shared with OpenStreetMap for nearby searches</li>
            </ul>
          </div>
        </div>
      </section>
      
      <section className="how-it-works">
        <h2>How It Works</h2>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <div className="step-icon">📝</div>
            <h3>Answer Questions</h3>
            <p>Answer a short set of questions about your symptoms and context.</p>
          </div>
          <div className="step-card">
            <div className="step-number">2</div>
            <div className="step-icon">🤖</div>
            <h3>Reference matching</h3>
            <p>A limited reference dataset is searched for matching symptom keywords.</p>
          </div>
          <div className="step-card">
            <div className="step-number">3</div>
            <div className="step-icon">📊</div>
            <h3>Get Results</h3>
            <p>Review general information and discuss concerns with a qualified healthcare professional.</p>
          </div>
          <div className="step-card">
            <div className="step-number">4</div>
            <div className="step-icon">🏥</div>
            <h3>Find Care</h3>
            <p>Connect with nearby hospitals and doctors for professional consultation and treatment.</p>
          </div>
        </div>
      </section>

      <section id="findcare" className="findcare-section">
        <h2>Find Healthcare Near You</h2>
        <p>Find nearby hospital and clinic listings sourced from OpenStreetMap.</p>
        <button className="cta-button" onClick={() => setCurrentView('hospitals')}>Find hospitals</button>
        <button className="cta-button" onClick={() => setCurrentView('doctors')}>Find clinics and doctors</button>
      </section>

      <footer className="footer" id="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h3>Healthcare Plus</h3>
            <p className="footer-description">General health information and nearby care listings. Not a medical service.</p>
          </div>
          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li><a href="#about">About Us</a></li>
              <li><a href="#features">Features</a></li>
              <li><a href="#findcare">Find Healthcare</a></li>
              <li><button onClick={startConsultation}>Start Consultation</button></li>
              <li><button onClick={openHistory}>My History</button></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Information</h4>
            <ul className="footer-links">
              <li><a href="#disclaimer">Medical disclaimer</a></li>
              <li><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap attribution</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-disclaimer">
            <p id="disclaimer"><strong>Medical disclaimer:</strong> Symptom results are unvalidated reference-dataset matches, not a diagnosis. Do not rely on this service for medical decisions. Contact a qualified health professional; in an emergency, call local emergency services.</p>
          </div>
          <div className="footer-copyright">
            <p>&copy; {new Date().getFullYear()} Healthcare Plus.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
