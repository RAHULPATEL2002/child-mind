/**
 * Minimal JWT Authentication Example Components
 * 
 * This file demonstrates the complete JWT authentication flow:
 * 1. Login using email + password via /api/token/
 * 2. Store access token in localStorage
 * 3. Attach Bearer token to Axios requests
 * 4. Call /api/me/ after login
 * 5. Handle 401 errors and logout
 */

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

/**
 * Minimal Login Component
 * Demonstrates JWT authentication flow
 */
export const MinimalLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Login using AuthContext (which handles token storage and /api/me/ call)
    const result = await login(email, password);

    if (result.success) {
      // Login successful - user data is now available via useAuth()
      console.log('Login successful!');
    } else {
      setError(result.error || 'Login failed');
    }
    
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px' }}>
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Email:
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>
            Password:
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </label>
        </div>
        {error && <div style={{ color: 'red', marginBottom: '15px' }}>{error}</div>}
        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#4A90E2',
            color: 'white',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
};

/**
 * Minimal Profile Component
 * Demonstrates accessing authenticated user data
 */
export const MinimalProfile = () => {
  const { user, logout } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Example: Manually fetch user data using /api/me/
  const fetchUserData = async () => {
    setLoading(true);
    try {
      // Token is automatically attached via axios interceptor
      const response = await api.get('/api/me/');
      setUserData(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        // 401 error - token invalid/expired
        // AuthContext logout will be triggered by interceptor
        console.error('Unauthorized - token expired');
      } else {
        console.error('Error fetching user data:', error);
      }
    }
    setLoading(false);
  };

  if (!user) {
    return <div>Please login to view profile</div>;
  }

  return (
    <div style={{ maxWidth: '600px', margin: '50px auto', padding: '20px' }}>
      <h2>Profile</h2>
      
      {/* User data from AuthContext */}
      <div style={{ marginBottom: '30px', padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
        <h3>User Data (from AuthContext)</h3>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Name:</strong> {user.first_name} {user.last_name}</p>
        <p><strong>Role:</strong> {user.role}</p>
        <p><strong>Member since:</strong> {new Date(user.date_joined).toLocaleDateString()}</p>
      </div>

      {/* Manual fetch example */}
      <div style={{ marginBottom: '30px', padding: '20px', backgroundColor: '#f0f8ff', borderRadius: '8px' }}>
        <h3>Manual API Call Example</h3>
        <button
          onClick={fetchUserData}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#50E3C2',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            marginBottom: '15px'
          }}
        >
          {loading ? 'Loading...' : 'Fetch User Data via /api/me/'}
        </button>
        {userData && (
          <pre style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '4px', overflow: 'auto' }}>
            {JSON.stringify(userData, null, 2)}
          </pre>
        )}
      </div>

      {/* Logout button */}
      <button
        onClick={logout}
        style={{
          padding: '10px 20px',
          backgroundColor: '#D0021B',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Logout
      </button>
    </div>
  );
};

/**
 * Example component showing the complete authentication flow
 */
export const AuthFlowExample = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      {!isAuthenticated ? <MinimalLogin /> : <MinimalProfile />}
    </div>
  );
};

