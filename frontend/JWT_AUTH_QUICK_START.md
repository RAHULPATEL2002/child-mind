# JWT Authentication Quick Start Guide

## ✅ Implementation Complete

All requirements have been implemented. The React frontend has a complete JWT authentication flow.

## Quick Test

1. **Start Backend** (Terminal 1):
   ```bash
   cd backend
   python manage.py runserver
   ```

2. **Start Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm start
   ```

3. **Test Login**:
   - Open `http://localhost:3000/login`
   - Enter your credentials
   - Check browser DevTools:
     - **Application → Local Storage**: Should see `token` and `refresh`
     - **Network tab**: Requests should include `Authorization: Bearer <token>`

## Implementation Checklist

✅ **Login via /api/token/**
- Location: `src/contexts/AuthContext.js` → `login()` function
- Sends email and password to `/api/token/`
- Receives access and refresh tokens

✅ **Token Storage**
- Location: `src/contexts/AuthContext.js`
- Stores in `localStorage.getItem('token')`
- Also stores refresh token

✅ **Bearer Token Attachment**
- Location: `src/services/api.js` → Request interceptor
- Automatically adds: `Authorization: Bearer <token>`
- Applied to all API requests

✅ **Call /api/me/ After Login**
- Location: `src/contexts/AuthContext.js` → `login()` function
- Fetches user data immediately after token receipt
- Updates user state

✅ **401 Error Handling**
- Location: `src/services/api.js` → Response interceptor
- Attempts token refresh on 401
- Logs out user if refresh fails
- Redirects to login page

✅ **Example Components**
- `LoginPage.js` - Full login form
- `ProfilePage.js` - User profile display
- `JWTAuthExample.js` - Minimal example with comments

✅ **Backend URL**
- Configured: `http://127.0.0.1:8000`
- Location: `src/services/api.js`
- Can override with `REACT_APP_API_URL` env variable

## Code Examples

### Using Authentication in Your Components

```javascript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { user, login, logout, isAuthenticated } = useAuth();

  // User is logged in if isAuthenticated is true
  // User data available in user object
  // login() and logout() functions available
}
```

### Making Authenticated API Calls

```javascript
import api from '../services/api';

// Token is automatically attached
const response = await api.get('/api/endpoint/');
const data = response.data;
```

## File Locations

| Component | Location |
|-----------|----------|
| Auth Context | `src/contexts/AuthContext.js` |
| API Service | `src/services/api.js` |
| Login Page | `src/pages/LoginPage.js` |
| Profile Page | `src/pages/ProfilePage.js` |
| Example Component | `src/components/JWTAuthExample.js` |

## Testing Authentication

### Test 1: Login Flow
1. Navigate to `/login`
2. Enter credentials
3. Submit form
4. Should redirect to dashboard
5. Check localStorage for tokens

### Test 2: API Calls
1. Open DevTools → Network tab
2. After login, make any API call
3. Check request headers
4. Should see: `Authorization: Bearer <token>`

### Test 3: 401 Handling
1. Manually set expired token: `localStorage.setItem('token', 'invalid')`
2. Make API request
3. Should trigger token refresh attempt
4. If refresh fails, should redirect to login

## Environment Configuration

Create `frontend/.env` (optional):
```env
REACT_APP_API_URL=http://127.0.0.1:8000
```

Default is already set to `http://127.0.0.1:8000`.

## Documentation

- **Complete Guide**: `docs/FRONTEND_JWT_AUTH.md`
- **Summary**: `FRONTEND_AUTH_SUMMARY.md`
- **Example Component**: `src/components/JWTAuthExample.js`

## Troubleshooting

**Token not being sent?**
- Check localStorage has 'token' key
- Check Network tab for Authorization header
- Verify axios interceptor is working

**401 errors?**
- Verify backend is running
- Check CORS settings
- Verify token format in localStorage
- Check backend logs

**User data not loading?**
- Check if /api/me/ endpoint works
- Verify token is valid
- Check browser console for errors

---

**Status**: ✅ Ready to Use






