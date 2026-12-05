import React, { useEffect, useState } from 'react';
import './DoctorsList.css';

function DoctorsList({ onBack }) {
  const [doctors, setDoctors] = useState([]);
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
        if (active) setDoctors(data.doctors || []);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }, () => {
      if (active) {
        setError('Allow location access to find clinics and doctors nearby.');
        setLoading(false);
      }
    }, { timeout: 10000 });

    return () => { active = false; };
  }, []);

  return (
    <div className="doctors-list">
      <button className="back-btn" onClick={onBack}>← Back</button>
      <h1>Nearby clinics and doctors</h1>
      <p className="subtitle">Listings from OpenStreetMap; contact the provider to confirm details.</p>
      {loading && <div className="loading">Finding nearby listings...</div>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && doctors.length === 0 && <p>No nearby clinic or doctor listings were found.</p>}
      <div className="doctors-grid">
        {doctors.map((place, index) => (
          <div key={`${place.name}-${place.lat}-${index}`} className="doctor-card">
            <h3>{place.name}</h3>
            <p className="specialization">{place.type === 'doctors' ? 'Doctor' : 'Clinic'}</p>
            {place.address && <p className="clinic">{place.address}</p>}
            <div className="doctor-info">
              <span>📍 {place.distance}</span>
            </div>
            <div className="doctor-actions">
              {place.phone && <a href={`tel:${place.phone}`} className="btn-call">Call</a>}
              <a
                href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=17/${place.lat}/${place.lng}`}
                target="_blank"
                rel="noreferrer"
                className="btn-call"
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

export default DoctorsList;
