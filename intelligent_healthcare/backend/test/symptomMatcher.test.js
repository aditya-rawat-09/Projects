const test = require('node:test');
const assert = require('node:assert/strict');
const matchSymptoms = require('../services/symptomMatcher');
const diseaseDatabase = require('../../data/diseases.json');

const diseases = [
  { name: 'Flu', symptoms: ['fever', 'cough', 'body aches'], description: 'Flu information' },
  { name: 'Migraine', symptoms: ['headache', 'light sensitivity'], description: 'Migraine information' }
];

test('returns ranked database matches and labels overlap without claiming a diagnosis', () => {
  const matches = matchSymptoms('fever and cough', diseases);

  assert.equal(matches[0].disease, 'Flu');
  assert.equal(matches[0].matchPercent, 67);
  assert.deepEqual(matches[0].matchedSymptoms, ['fever', 'cough']);
});

test('returns no matches for unrelated text', () => {
  assert.deepEqual(matchSymptoms('sore ankle', diseases), []);
});

test('matches added symptom phrases from the disease database', () => {
  const coldMatches = matchSymptoms('I have a stuffy nose', diseaseDatabase);
  const migraineMatches = matchSymptoms('I see a visual aura', diseaseDatabase);
  const clusterMatches = matchSymptoms('tearing in one eye, drooping eyelid, restlessness during attacks', diseaseDatabase);

  assert.equal(coldMatches[0].disease, 'Common Cold');
  assert.equal(migraineMatches[0].disease, 'Migraine');
  assert.equal(clusterMatches[0].disease, 'Cluster Headache');
  assert.equal(clusterMatches[0].severity, 'severe');
});
