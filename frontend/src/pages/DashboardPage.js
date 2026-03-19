import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import RewardsSection from '../components/RewardsSection';
import '../styles/dashboard.css';

// Helper function to determine time of day
const getTimeOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'night';
};

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedChild, setSelectedChild] = useState(null);

  const { data: dashboardData, isLoading } = useQuery(
    'dashboard',
    () => api.get('/api/dashboard/overview/').then(res => res.data),
    { enabled: !!user }
  );

  const { data: analytics } = useQuery(
    ['analytics', selectedChild],
    () => api.get(`/api/dashboard/analytics/?child_id=${selectedChild}`).then(res => res.data),
    { enabled: !!selectedChild }
  );

  useEffect(() => {
    if (dashboardData?.children?.length > 0 && !selectedChild) {
      setSelectedChild(dashboardData.children[0].child_id);
    }
  }, [dashboardData, selectedChild]);

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
      </div>
    );
  }

  const currentChild = user?.role === 'parent' && selectedChild 
    ? dashboardData?.children?.find(c => c.child_id === selectedChild)
    : null;

  const childName = currentChild?.child_name || user?.first_name || 'Friend';
  const timeOfDay = getTimeOfDay();
  const greeting = timeOfDay === 'morning' ? '👋 Good morning!' : timeOfDay === 'afternoon' ? '👋 Good afternoon!' : '👋 Good evening!';

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        
        {/* Parent Child Selector */}
        {user?.role === 'parent' && dashboardData?.children && (
          <div className="parent-selector-bar">
            <label htmlFor="child-select">Viewing:</label>
            <select
              id="child-select"
              value={selectedChild || ''}
              onChange={(e) => setSelectedChild(e.target.value)}
              className="child-select"
            >
              {dashboardData.children.map((child) => (
                <option key={child.child_id} value={child.child_id}>
                  {child.child_name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 1️⃣ Welcome Header */}
        <div className="welcome-header">
          <div className="welcome-content">
            <h1 className="welcome-greeting">{greeting}</h1>
            <p className="welcome-subtitle">Let's take care of how you're feeling today 💙</p>
          </div>
          <div className="welcome-accent"></div>
        </div>

        {selectedChild && user?.role === 'parent' ? (
          // 🏠 Parent View - Child Details
          <>
            {/* Dashboard Cards */}
            <div className="dashboard-cards-section">
              {/* Today's Challenge */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Today's Challenge</h3>
                </div>
                <p className="card-description">Log your mood 3 times today and unlock the "Daily Champion" badge!</p>
                <button className="card-button">Start Challenge</button>
              </div>

              {/* My Progress Tree */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">🌱 My Progress</h3>
                </div>
                <p className="card-description">Watch your growth as you complete more check-ins and challenges.</p>
                <button className="card-button">View Details</button>
              </div>

              {/* Play Games */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Play Games</h3>
                </div>
                <p className="card-description">Have fun while tracking your emotions through interactive games.</p>
                <button className="card-button" onClick={() => navigate('/games')}>Play Now</button>
              </div>

              {/* Save Your Mood */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Save Your Mood 💙</h3>
                </div>
                <p className="card-description">Tell us how you're feeling today. It helps us understand you better and build your weekly and monthly reports.</p>
                <button className="card-button" onClick={() => navigate('/child/mood')}>How I Feel Today</button>
              </div>
            </div>

            {/* Rewards & Progress */}
            <div id="rewards" className="rewards-section">
              <RewardsSection childId={selectedChild} isReadOnly={true} />
            </div>

            {/* Analytics Section */}
            {analytics && (
              <>
                {/* Trends Card */}
                <div className="analytics-card trends-card">
                  <h3 className="analytics-title">📈 Emotion Trends</h3>
                  <div className="trend-display">
                    <div className="trend-item">
                      <span className="trend-label">Overall Trend:</span>
                      <span className="trend-value">{analytics.trends?.trend_direction || 'N/A'}</span>
                    </div>
                    <div className="trend-item">
                      <span className="trend-label">Wellbeing Score:</span>
                      <span className="trend-value">{analytics.trends?.average_wellbeing_score?.toFixed(1) || 'N/A'}/10</span>
                    </div>
                    <div className="trend-item">
                      <span className="trend-label">Dominant Emotion:</span>
                      <span className="trend-value">{analytics.trends?.dominant_emotion || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Patterns Alert */}
                {analytics.patterns && analytics.patterns.length > 0 && (
                  <div className="analytics-card patterns-card">
                    <h3 className="analytics-title">⚠️ Patterns Detected</h3>
                    <div className="patterns-list">
                      {analytics.patterns.map((pattern, idx) => (
                        <div key={idx} className={`pattern-item severity-${pattern.severity}`}>
                          <strong className="pattern-title">{pattern.title}</strong>
                          <p className="pattern-description">{pattern.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {analytics.recommendations && analytics.recommendations.length > 0 && (
                  <div className="analytics-card recommendations-card">
                    <h3 className="analytics-title">💡 Recommendations</h3>
                    <div className="recommendations-list">
                      {analytics.recommendations.map((rec, idx) => (
                        <div key={idx} className="recommendation-item">
                          <div className="rec-header">
                            <strong className="rec-title">{rec.title}</strong>
                            <span className="rec-category">{rec.category}</span>
                          </div>
                          <p className="rec-description">{rec.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          // 👶 Child/Self View
          <>
            {/* Dashboard Cards */}
            <div className="dashboard-cards-section">
              {/* Today's Challenge */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Today's Challenge</h3>
                </div>
                <p className="card-description">Log your mood 3 times today and unlock the "Daily Champion" badge!</p>
                <button className="card-button">Start Challenge</button>
              </div>

              {/* My Progress Tree */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">🌱 My Progress</h3>
                </div>
                <p className="card-description">Watch your growth as you complete more check-ins and challenges.</p>
                <button className="card-button">View Details</button>
              </div>

              {/* Play Games */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Play Games</h3>
                </div>
                <p className="card-description">Have fun while tracking your emotions through interactive games.</p>
                <button className="card-button" onClick={() => navigate('/games')}>Play Now</button>
              </div>

              {/* Save Your Mood */}
              <div className="dashboard-card">
                <div className="card-header">
                  <h3 className="card-title">Save Your Mood 💙</h3>
                </div>
                <p className="card-description">Tell us how you're feeling today. It helps us understand you better and build your weekly and monthly reports.</p>
                <button className="card-button" onClick={() => navigate('/child/mood')}>How I Feel Today</button>
              </div>
            </div>

            {/* Rewards & Progress */}
            <div className="rewards-section">
              <RewardsSection />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;






