function matchSymptoms(symptoms, diseases) {
  const text = symptoms.toLowerCase();
  const keywords = [...new Set(text.match(/[a-z]{4,}/g) || [])];

  return diseases
    .map((disease) => {
      const matchedSymptoms = disease.symptoms.filter((symptom) => {
        const normalized = symptom.toLowerCase();
        return text.includes(normalized) || keywords.some((word) => normalized.includes(word));
      });
      return { disease, matchedSymptoms };
    })
    .filter((item) => item.matchedSymptoms.length > 0)
    .sort((a, b) => b.matchedSymptoms.length - a.matchedSymptoms.length)
    .slice(0, 3)
    .map(({ disease, matchedSymptoms }) => ({
      disease: disease.name,
      matchPercent: Math.min(100, Math.round((matchedSymptoms.length / disease.symptoms.length) * 100)),
      matchedSymptoms,
      description: disease.description,
      doctorConsultation: disease.doctorConsultation,
      severity: disease.severity
    }));
}

module.exports = matchSymptoms;
