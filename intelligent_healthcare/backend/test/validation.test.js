const test = require('node:test');
const assert = require('node:assert/strict');
const { authSchema, analysisSchema } = require('../server');

test('registration requires consent and does not request optional demographic data', () => {
  const details = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'strong-pass-123'
  };
  const registration = authSchema.validate({ ...details, consent: true }, {
    context: { registration: true }
  });
  const withoutConsent = authSchema.validate(details, { context: { registration: true } });

  assert.equal(registration.error, undefined);
  assert.equal('age' in registration.value, false);
  assert.ok(withoutConsent.error);
  assert.ok(authSchema.validate({
    email: details.email,
    password: details.password
  }, { context: { registration: false } }).error === undefined);
});

test('symptom submissions reject missing and oversized symptom descriptions', () => {
  assert.ok(analysisSchema.validate({}).error);
  assert.ok(analysisSchema.validate({ symptoms: 'a'.repeat(2001) }).error);
});
