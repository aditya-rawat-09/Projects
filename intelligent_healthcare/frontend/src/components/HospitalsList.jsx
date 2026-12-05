import React, { useEffect, useState } from 'react';
import './HospitalsList.css';

function HospitalsList({ onBack }) {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!navigator.geolocation) {
      setError('Location access is unavailable in this browser.');
      setLoading(false);
      return () => { active = false; };
    }

    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const response = await fetch(`/api/nearby-care?lat=${latitude}&lng=${longitude}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load nearby listings.');
        if (active) setHospitals(data.hospitals || []);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }, () => {
      if (active) {
        setError('Allow location access to find hospitals nearby.');
        setLoading(false);
      }
    }, { timeout: 10000 });

    return () => { active = false; };
  }, []);

  return (
    <div className="hospitals-list">
      <button className="back-btn" onClick={onBack}>← Back</button>
      <h1>Nearby hospitals</h1>
      <p className="subtitle">Listings from OpenStreetMap; contact the provider to confirm details.</p>
      {loading && <div className="loading">Finding nearby hospitals...</div>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && hospitals.length === 0 && <p>No nearby hospital listings were found.</p>}

      <div className="hospitals-grid">
        {hospitals.map((place, index) => (
          <div key={`${place.name}-${place.lat}-${index}`} className="hospital-card">
            <div className="hospital-icon">🏥</div>
            <h3>{place.name}</h3>
            {place.address && <p className="address">📍 {place.address}</p>}
            <div className="hospital-info">
              <span className="distance">{place.distance}</span>
            </div>
            <div className="hospital-actions">
              {place.phone && <a href={`tel:${place.phone}`} className="btn-call">Call</a>}
              <a
                href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=17/${place.lat}/${place.lng}`}
                target="_blank"
                rel="noreferrer"
                className="btn-directions"
              >
                View map
              </a>
            </div>
          </div>
        ))}
      </div>
      <p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></p>
    </div>
  );
}

export default HospitalsList;
