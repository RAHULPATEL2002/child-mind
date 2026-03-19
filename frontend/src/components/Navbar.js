import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isAuthenticated) {
    return null;
  }

  const role = (user?.role || '').toLowerCase();
  const links = [
    { path: '/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/child/mood', label: 'How I Feel', icon: '😊' },
    { path: '/child/games', label: 'Games', icon: '🎮' },
    { path: '/articles', label: 'Articles', icon: '📚' },
    { path: '/professionals', label: 'Professionals', icon: '🩺' },
    { path: '/forum', label: 'Forum', icon: '💬' },
  ];

  if (role === 'parent') {
    links.push({ path: '/articles/saved', label: 'Saved', icon: '🔖' });
  }
  if (role === 'professional') {
    links.push({ path: '/verification', label: 'Verification', icon: '✅' });
  }

  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      <div className="navbar-container">
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-icon">🧠</span>
          <span className="brand-text">ChildMind</span>
        </Link>

        <button
          className="navbar-toggle"
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((prev) => !prev)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul className={`navbar-menu ${isMenuOpen ? 'active' : ''}`}>
          {links.map((link) => (
            <li key={link.path}>
              <Link to={link.path} onClick={() => setIsMenuOpen(false)}>
                <span className="nav-icon">{link.icon}</span>
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/profile" onClick={() => setIsMenuOpen(false)}>
              <span className="nav-icon">👤</span>
              Profile
            </Link>
          </li>
          <li>
            <button onClick={handleLogout} className="logout-btn">
              <span className="nav-icon">🚪</span>
              Logout
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
