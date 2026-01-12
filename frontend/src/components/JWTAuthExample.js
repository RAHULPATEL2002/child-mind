/**
 * JWT Authentication Flow Example Component
 * 
 * This is a minimal example demonstrating the complete JWT authentication flow:
 * 1. Login with email + password via /api/token/
 * 2. Store tokens in localStorage
 * 3. Attach Bearer token to requests
 * 4. Call /api/me/ after login
 * 5. Handle 401 errors and logout
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const JWTAuthExample = () => {
  const { user, login, logout, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState(null);

  // Example: Fetch user data on component mount if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchUserData();
    }
  }, [isAuthenticated]);

  const fetchUserData = async () => {
    try {
      // This will automatically include Bearer token from axios interceptor
      const response = await api.get('/api/me/');
      setUserData(response.data);
    } catch (err) {
      console.error('Failed to fetch user data:', err);
      // 401 errors are handled by the axios interceptor
      if (err.response?.status === 401) {
        logout();
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Step 1: Login via /api/token/
    // The login function in AuthContext handles:
    // - POST /api/token/ with email and password
    // - Storing tokens in localStorage
    // - Setting Authorization header
    // - Calling /api/me/ to get user data
    const result = await login(email, password);

    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Login failed');
    } else {
      // Login successful, user data is now available
      setEmail('');
      setPassword('');
    }
  };

  const handleLogout = () => {
    logout();
    setUserData(null);
  };

  if (isAuthenticated) {
    return (
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <h2>✅ Authenticated</h2>
        <p>You are logged in successfully!</p>
        
        {user && (
          <div style={{ 
            background: '#f5f5f5', 
            padding: '15px', 
            borderRadius: '8px',
            marginTop: '20px'
          }}>
            <h3>User Profile (from /api/me/)</h3>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Name:</strong> {user.first_name} {user.last_name}</p>
            <p><strong>Role:</strong> {user.role}</p>
            {userData && (
              <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
                <h4>Full User Data:</h4>
                <pre style={{ background: '#fff', padding: '10px', borderRadius: '4px', overflow: 'auto' }}>
                  {JSON.stringify(userData, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
        
        <button 
          onClick={handleLogout}
          style={{
            marginTop: '20px',
            padding: '10px 20px',
            background: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Logout
        </button>

        <div style={{ marginTop: '30px', padding: '15px', background: '#e7f3ff', borderRadius: '8px' }}>
          <h4>🔐 How it works:</h4>
          <ol style={{ textAlign: 'left' }}>
            <li>Token stored in localStorage as 'token'</li>
            <li>Axios interceptor adds: <code>Authorization: Bearer {'<token>'}</code></li>
            <li>All API requests include the token automatically</li>
            <li>401 errors trigger automatic logout</li>
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto' }}>
      <h2>🔐 JWT Authentication Example</h2>
      
      <form onSubmit={handleLogin} style={{ marginTop: '20px' }}>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="email" style={{ display: 'block', marginBottom: '5px' }}>
            Email:
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '8px',
              borderRadius: '4px',
              border: '1px solid #ddd'
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="password" style={{ display: 'block', marginBottom: '5px' }}>
            Password:
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '8px',
              borderRadius: '4px',
              border: '1px solid #ddd'
            }}
          />
        </div>

        {error && (
          <div style={{
            padding: '10px',
            background: '#fee',
            color: '#c33',
            borderRadius: '4px',
            marginBottom: '15px'
          }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px',
            background: loading ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <div style={{ marginTop: '30px', padding: '15px', background: '#f9f9f9', borderRadius: '8px', fontSize: '14px' }}>
        <h4>📝 Authentication Flow:</h4>
        <ol style={{ textAlign: 'left' }}>
          <li>POST /api/token/ with email & password</li>
          <li>Receive access & refresh tokens</li>
          <li>Store tokens in localStorage</li>
          <li>Set Authorization header</li>
          <li>GET /api/me/ to fetch user data</li>
        </ol>
      </div>
    </div>
  );
};

export default JWTAuthExample;






