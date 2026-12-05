import React from 'react';
import './ResultsDisplay.css';

function ResultsDisplay({ results, onBack }) {
  return (
    <div className="results-wrapper">
      <div className="results-container">
        <button onClick={onBack} className="back-btn">← Back</button>
        <h2>Analysis Results</h2>
        
        <div className="results-content">
          <div className="disclaimer" role="note">
            <strong>Important:</strong> These are database keyword matches only, not probabilities or a medical diagnosis.
            The reference dataset is not clinically validated. Do not use this information to make treatment decisions;
            consult a qualified healthcare professional.
          </div>
          <div className="consultation-info">
            <p><strong>Consultation ID:</strong> {results?.consultationId}</p>
            <p><strong>Status:</strong> <span className="status-success">Success</span></p>
          </div>
          
          {results?.predictions && results.predictions.length > 0 && (
            <div className="predictions-section">
              <h3>Possible Conditions</h3>
              {results.predictions.map((pred, index) => (
                <div key={index} className="prediction-card">
                  <div className="prediction-header">
                    <h4>{pred.disease}</h4>
                    <span className="confidence-badge">{pred.matchPercent}% Database overlap</span>
                  </div>
                  
                  <div className="prediction-section">
                    <h5>📝 Description</h5>
                    <p>{pred.description}</p>
                  </div>
                  
                  {pred.doctorConsultation && (
                    <div className="prediction-section doctor-advice">
                      <h5>👨‍⚕️ Doctor Consultation</h5>
                      <p>{pred.doctorConsultation}</p>
                    </div>
                  )}
                  
                  {pred.duration && (
                    <div className="info-tags">
                      <span className="info-tag">⏱️ Duration: {pred.duration}</span>
                      {pred.severity && <span className="info-tag severity">🚨 Severity: {pred.severity}</span>}
                      {pred.contagious && <span className="info-tag contagious">⚠️ Contagious</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}

export default ResultsDisplay;
