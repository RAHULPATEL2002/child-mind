import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user } = useAuth();
  const [selectedChild, setSelectedChild] = useState(null);

  const { data: dashboardData, isLoading } = useQuery(
    'dashboard',
    () => api.get('/dashboard/overview/').then(res => res.data),
    { enabled: !!user }
  );

  const { data: analytics, refetch: refetchAnalytics } = useQuery(
    ['analytics', selectedChild],
    () => api.get(`/dashboard/analytics/?child_id=${selectedChild}`).then(res => res.data),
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

  return (
    <div className="dashboard-page">
      <div className="container">
        <h1 className="page-title">Dashboard</h1>
        
        {user?.role === 'parent' && dashboardData?.children && (
          <>
            <div className="children-selector">
              <label htmlFor="child-select">Select Child:</label>
              <select
                id="child-select"
                value={selectedChild || ''}
                onChange={(e) => setSelectedChild(e.target.value)}
              >
                {dashboardData.children.map((child) => (
                  <option key={child.child_id} value={child.child_id}>
                    {child.child_name}
                  </option>
                ))}
              </select>
            </div>

            {selectedChild && (
              <div className="dashboard-grid">
                <div className="dashboard-card">
                  <h3>Quick Stats</h3>
                  <div className="stats-grid">
                    <div className="stat-item">
                      <div className="stat-value">{dashboardData.children.find(c => c.child_id === selectedChild)?.recent_entries || 0}</div>
                      <div className="stat-label">Entries This Week</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{dashboardData.children.find(c => c.child_id === selectedChild)?.unread_alerts || 0}</div>
                      <div className="stat-label">Unread Alerts</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{dashboardData.children.find(c => c.child_id === selectedChild)?.recent_recommendations || 0}</div>
                      <div className="stat-label">Recommendations</div>
                    </div>
                  </div>
                </div>

                {analytics && (
                  <>
                    <div className="dashboard-card">
                      <h3>Emotion Trends</h3>
                      <div className="trend-info">
                        <p><strong>Trend:</strong> {analytics.trends?.trend_direction || 'N/A'}</p>
                        <p><strong>Average Wellbeing:</strong> {analytics.trends?.average_wellbeing_score?.toFixed(2) || 'N/A'}</p>
                        <p><strong>Dominant Emotion:</strong> {analytics.trends?.dominant_emotion || 'N/A'}</p>
                      </div>
                    </div>

                    {analytics.patterns && analytics.patterns.length > 0 && (
                      <div className="dashboard-card alerts-card">
                        <h3>⚠️ Patterns Detected</h3>
                        <ul className="patterns-list">
                          {analytics.patterns.map((pattern, idx) => (
                            <li key={idx} className={`pattern-item pattern-${pattern.severity}`}>
                              <strong>{pattern.title}</strong>
                              <p>{pattern.description}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analytics.recommendations && analytics.recommendations.length > 0 && (
                      <div className="dashboard-card recommendations-card">
                        <h3>💡 Recommendations</h3>
                        <ul className="recommendations-list">
                          {analytics.recommendations.map((rec, idx) => (
                            <li key={idx} className="recommendation-item">
                              <strong>{rec.title}</strong>
                              <p>{rec.description}</p>
                              <span className="rec-category">{rec.category}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;






