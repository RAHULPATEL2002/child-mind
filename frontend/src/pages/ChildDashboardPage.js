import React from 'react';
import { Link } from 'react-router-dom';
import './ChildDashboardPage.css';

const ChildDashboardPage = () => {
  return (
    <div className="child-dashboard-page">
      <div className="container">
        <h1 className="page-title">Welcome! 👋</h1>
        <p className="welcome-message">How are you feeling today?</p>
        
        <div className="quick-actions">
          <Link to="/emotions" className="action-card">
            <span className="action-emoji">😊</span>
            <h3>Share Your Feelings</h3>
            <p>Tell us how you're feeling</p>
          </Link>
          
          <Link to="/assessments" className="action-card">
            <span className="action-emoji">🎮</span>
            <h3>Play Games</h3>
            <p>Fun puzzles and activities</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ChildDashboardPage;






