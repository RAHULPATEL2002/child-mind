# Frontend JWT Authentication Flow

Complete documentation for the React frontend JWT authentication implementation.

## Overview

The frontend implements a complete JWT authentication flow with:
- Email/password login via `/api/token/`
- Secure token storage (localStorage)
- Automatic token attachment to all API requests
- User data fetching via `/api/me/`
- Automatic 401 error handling and logout
- Token refresh on expiration

## Architecture

### Components

1. **AuthContext** (`frontend/src/contexts/AuthContext.js`)
   - Central authentication state management
   - Provides login, logout, and user state
   - Handles token storage and user data fetching

2. **API Service** (`frontend/src/services/api.js`)
   - Axios instance configured with base URL
   - Request interceptor: Adds Bearer token to all requests
   - Response interceptor: Handles 401 errors and token refresh

3. **Login Component** (`frontend/src/pages/LoginPage.js`)
   - Login form with email and password
   - Calls AuthContext login function
   - Handles errors and success states

4. **Profile Component** (`frontend/src/pages/ProfilePage.js`)
   - Displays current user information
   - Uses data from `/api/me/` endpoint

## Authentication Flow

### 1. Login Process

```javascript
// User submits login form
const result = await login(email, password);

// Behind the scenes:
// Step 1: POST /api/token/
const response = await api.post('/api/token/', { email, password });
// Response: { access: "...", refresh: "..." }

// Step 2: Store tokens
localStorage.setItem('token', access);
localStorage.setItem('refresh', refresh);

// Step 3: Set Authorization header
api.defaults.headers.common['Authorization'] = `Bearer ${access}`;

// Step 4: Fetch user data
const userResponse = await api.get('/api/me/');
// Response: { id, email, first_name, last_name, role, ... }
```

### 2. Making Authenticated Requests

All API requests automatically include the Bearer token:

```javascript
import api from '../services/api';

// Token is automatically added by request interceptor
const response = await api.get('/api/users/');
const data = await api.post('/api/children/', childData);
```

### 3. Handling 401 Errors

The response interceptor handles 401 errors:

```javascript
// If 401 error occurs:
// 1. Try to refresh token using refresh token
// 2. If refresh succeeds, retry original request
// 3. If refresh fails, clear tokens and redirect to login
```

## Code Examples

### Using AuthContext

```javascript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { user, login, logout, isAuthenticated, loading } = useAuth();

  const handleLogin = async () => {
    const result = await login(email, password);
    if (result.success) {
      console.log('Logged in!', user);
    } else {
      console.error('Login failed:', result.error);
    }
  };

  if (loading) return <div>Loading...</div>;
  
  if (!isAuthenticated) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div>
      <p>Welcome, {user.first_name}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### Making Authenticated API Calls

```javascript
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

function DataComponent() {
  const { logout } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Token is automatically attached
        const response = await api.get('/api/dashboard/overview/');
        setData(response.data);
      } catch (error) {
        if (error.response?.status === 401) {
          // 401 handled by interceptor, but you can handle it here too
          logout();
        }
      }
    };
    fetchData();
  }, []);

  return <div>{/* Render data */}</div>;
}
```

### Custom API Call with Error Handling

```javascript
import api from '../services/api';

async function updateProfile(data) {
  try {
    const response = await api.put('/api/users/me/', data);
    return { success: true, data: response.data };
  } catch (error) {
    if (error.response?.status === 401) {
      // Token expired - interceptor will try refresh, then retry
      // If refresh fails, user will be logged out automatically
      return { success: false, error: 'Unauthorized' };
    }
    return { success: false, error: error.response?.data || 'Request failed' };
  }
}
```

## Token Storage

### Current Implementation: localStorage

```javascript
// Stored in localStorage:
localStorage.setItem('token', accessToken);      // Access token
localStorage.setItem('refresh', refreshToken);   // Refresh token

// Retrieved on app load:
const token = localStorage.getItem('token');
```

### Security Considerations

**For Production:**
- Consider using httpOnly cookies for refresh tokens
- Store access tokens in memory (not localStorage)
- Implement token rotation
- Use secure, sameSite cookie flags

## API Configuration

### Base URL

Default: `http://127.0.0.1:8000`

Can be configured via environment variable:
```env
REACT_APP_API_URL=http://127.0.0.1:8000
```

### Request Headers

All requests automatically include:
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

## Error Handling

### Login Errors

```javascript
const result = await login(email, password);
if (!result.success) {
  // result.error contains error message
  console.error(result.error);
  // Common errors:
  // - "No active account found with the given credentials"
  // - "Authentication credentials were not provided"
}
```

### 401 Unauthorized

Automatically handled by axios interceptor:
1. Attempts token refresh
2. Retries original request if refresh succeeds
3. Logs out user if refresh fails

### Network Errors

```javascript
try {
  const response = await api.get('/api/endpoint/');
} catch (error) {
  if (error.response) {
    // Server responded with error status
    console.error('Status:', error.response.status);
    console.error('Data:', error.response.data);
  } else if (error.request) {
    // Request made but no response
    console.error('No response from server');
  } else {
    // Error setting up request
    console.error('Error:', error.message);
  }
}
```

## Components

### LoginPage

**Location**: `frontend/src/pages/LoginPage.js`

**Features**:
- Email and password input
- Form validation
- Loading state
- Error display
- Redirects to dashboard on success

**Usage**:
```javascript
<Route path="/login" element={<LoginPage />} />
```

### ProfilePage

**Location**: `frontend/src/pages/ProfilePage.js`

**Features**:
- Displays current user information
- Shows user role, email, name
- Protected route (requires authentication)

**Usage**:
```javascript
<PrivateRoute>
  <ProfilePage />
</PrivateRoute>
```

### JWTAuthExample

**Location**: `frontend/src/components/JWTAuthExample.js`

**Purpose**: Minimal example demonstrating the complete auth flow

**Features**:
- Complete login/logout flow
- User data display
- Educational comments
- Error handling examples

## Testing the Implementation

### 1. Test Login

```bash
# Start the backend
cd backend
python manage.py runserver

# Start the frontend
cd frontend
npm start

# Open browser to http://localhost:3000/login
# Enter credentials and test login
```

### 2. Test Token Storage

Open browser DevTools → Application → Local Storage:
- Should see `token` and `refresh` keys after login

### 3. Test API Calls

Open browser DevTools → Network tab:
- All requests should include `Authorization: Bearer <token>` header
- Requests to `/api/me/` should return user data

### 4. Test 401 Handling

```javascript
// Manually expire token for testing
localStorage.setItem('token', 'expired_token');

// Make an API request
// Should trigger token refresh or logout
```

## Troubleshooting

### Token Not Being Sent

**Problem**: Requests don't include Authorization header

**Solution**:
- Check if token exists: `localStorage.getItem('token')`
- Verify axios interceptor is working
- Check browser DevTools Network tab

### 401 Errors After Login

**Problem**: Getting 401 even after successful login

**Solutions**:
- Verify backend is running on correct port
- Check CORS settings in backend
- Verify token format in localStorage
- Check backend logs for authentication errors

### User Data Not Loading

**Problem**: Login succeeds but user is null

**Solutions**:
- Check if `/api/me/` endpoint is accessible
- Verify token is valid
- Check browser console for errors
- Verify backend returns correct user data

### Refresh Token Not Working

**Problem**: 401 errors not triggering token refresh

**Solutions**:
- Check if refresh token exists in localStorage
- Verify `/api/token/refresh/` endpoint is accessible
- Check interceptor logic in `api.js`
- Verify backend token refresh endpoint

## File Structure

```
frontend/src/
├── contexts/
│   └── AuthContext.js          # Authentication context
├── services/
│   └── api.js                  # Axios instance with interceptors
├── pages/
│   ├── LoginPage.js            # Login component
│   └── ProfilePage.js          # Profile component
├── components/
│   ├── PrivateRoute.js         # Protected route wrapper
│   └── JWTAuthExample.js       # Example component
└── App.js                      # Main app with AuthProvider
```

## Summary

The JWT authentication flow is fully implemented and ready to use:

✅ Login via `/api/token/`  
✅ Token storage in localStorage  
✅ Automatic token attachment to requests  
✅ User data fetching via `/api/me/`  
✅ 401 error handling and logout  
✅ Token refresh on expiration  
✅ Complete React components  

All requirements have been met and the implementation follows best practices for JWT authentication in React applications.






