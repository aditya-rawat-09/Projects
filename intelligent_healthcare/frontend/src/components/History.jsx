import React, { useState, useEffect } from 'react';
import './History.css';

function History({ onBack, onViewResult }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/consultations')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load consultation history.');
        setHistory(data.consultations);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const clearHistory = async () => {
    if (window.confirm('Are you sure you want to clear all history?')) {
      setError('');
      try {
        const response = await fetch('/api/consultations', { method: 'DELETE' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not clear history.');
        setHistory([]);
      } catch (requestError) {
        setError(requestError.message);
      }
    }
  };

  return (
    <div className="history-wrapper">
      <div className="history-container">
        <button onClick={onBack} className="back-btn">← Back</button>
        <div className="history-header">
          <h2>Consultation History</h2>
          {history.length > 0 && (
            <button onClick={clearHistory} className="clear-btn">Clear All</button>
          )}
        </div>

        {error && <p role="alert">{error}</p>}
        {loading ? (
          <p>Loading your consultations...</p>
        ) : history.length === 0 ? (
          <div className="empty-history">
            <p>No consultation history yet</p>
            <p className="empty-subtitle">Your past consultations will appear here</p>
          </div>
        ) : (
          <div className="history-list">
            {history.map((item, index) => (
              <div key={index} className="history-card" onClick={() => onViewResult(item.results)}>
                <div className="history-date">
                  {new Date(item.timestamp).toLocaleDateString()} - {new Date(item.timestamp).toLocaleTimeString()}
                </div>
                <div className="history-symptoms"><strong>Symptoms:</strong> {item.symptoms}</div>
                {item.results?.predictions && item.results.predictions.length > 0 && (
                  <div className="history-diagnosis">
                    <strong>Top database match:</strong> {item.results.predictions[0].disease}
                  </div>
                )}
                <div className="view-details">View Details →</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default History;
