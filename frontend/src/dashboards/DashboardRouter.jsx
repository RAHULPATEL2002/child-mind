import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import ChildDashboard from './ChildDashboard';
import ParentDashboard from './ParentDashboard';
import TherapistDashboard from './TherapistDashboard';

const DashboardRouter = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!user) {
    return <div>Access denied. Please sign in to view the dashboard.</div>;
  }

  switch (user.role) {
    case 'child':
      return <ChildDashboard />;
    case 'parent':
      return <ParentDashboard />;
    case 'therapist':
      return <TherapistDashboard />;
    default:
      return <div>Access denied. Your account does not have permission to view this dashboard.</div>;
  }
};

export default DashboardRouter;
