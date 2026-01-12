import React from 'react';
import { useQuery } from 'react-query';
import api from '../services/api';
import './ProfessionalsPage.css';

const ProfessionalsPage = () => {
  const { data: professionals, isLoading } = useQuery(
    'professionals',
    () => api.get('/api/professionals/').then(res => res.data)
  );

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="professionals-page">
      <div className="container">
        <h1 className="page-title">Find a Professional 👨‍⚕️</h1>
        <p>Connect with verified mental health professionals</p>
        
        {professionals && professionals.length > 0 ? (
          <div className="professionals-grid">
            {professionals.map((prof) => (
              <div key={prof.id} className="professional-card">
                <h3>{prof.user?.first_name} {prof.user?.last_name}</h3>
                <p className="credential">{prof.credential_type}</p>
                <p className="specialization">{prof.specialization}</p>
                <p className="experience">{prof.years_of_experience} years of experience</p>
                {prof.bio && <p className="bio">{prof.bio.substring(0, 150)}...</p>}
                {prof.is_verified && <span className="verified-badge">✓ Verified</span>}
              </div>
            ))}
          </div>
        ) : (
          <div className="professionals-grid sample-grid">
            <div className="professional-card">
              <h3>Dr. Maya Singh</h3>
              <p className="credential">Child Psychologist</p>
              <p className="specialization">Play-based therapy, anxiety</p>
              <p className="experience">10 years of experience</p>
              <p className="bio">Offers child-centered therapy and parent coaching.</p>
              <span className="verified-badge">✓ Verified</span>
            </div>

            <div className="professional-card">
              <h3>James Miller, LMFT</h3>
              <p className="credential">Marriage & Family Therapist</p>
              <p className="specialization">Behavioral interventions, family support</p>
              <p className="experience">8 years of experience</p>
              <p className="bio">Works with families to build routines and emotion tools.</p>
            </div>

            <div className="professional-card">
              <h3>Olivia Chen, PhD</h3>
              <p className="credential">Clinical Child Psychologist</p>
              <p className="specialization">Trauma-informed care, emotion regulation</p>
              <p className="experience">12 years of experience</p>
              <p className="bio">Provides evidence-informed therapy and assessments.</p>
              <span className="verified-badge">✓ Verified</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfessionalsPage;






