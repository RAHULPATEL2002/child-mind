import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <div className="dashboard-simple container">
      <h1>Welcome{user?.first_name ? `, ${user.first_name}` : ''}!</h1>
      <p className="lead">Here's a quick snapshot of your child's emotional check-ins and tools.</p>

      <div className="dashboard-grid">
        <section className="card">
          <h3>Emotion Health</h3>
          <p>Overview and insights about recent emotional logs will appear here.</p>
        </section>

        <section className="card">
          <h3>Daily Activities</h3>
          <ul>
            <li><Link to="/games/emotion">Emotion Game</Link></li>
            <li><a href="#" onClick={(e) => e.preventDefault()}>Breathing Exercise (coming soon)</a></li>
            <li><Link to="/emotion-log">Log an Emotion</Link></li>
          </ul>
        </section>

        <section className="card">
          <h3>AI Insights</h3>
          <p>Smart suggestions and high-level patterns will be shown here.</p>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
