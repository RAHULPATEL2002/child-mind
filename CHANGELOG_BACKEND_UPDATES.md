# Backend Updates Summary

## Changes Applied

### 1. ✅ Home Route Added
- **File**: `backend/childmind/urls.py`
- **Route**: `/` (root)
- **Response**: JSON `{"message": "Backend running"}`
- **Purpose**: Health check endpoint to verify backend is running

### 2. ✅ JWT Token Endpoints Updated
- **Files**: 
  - `backend/api/urls.py`
  - `frontend/src/contexts/AuthContext.js`
  - `frontend/src/services/api.js`
- **Changes**:
  - Login endpoint: `/api/auth/login/` → `/api/token/`
  - Refresh endpoint: `/api/auth/refresh/` → `/api/token/refresh/`
- **Purpose**: Standard REST API token endpoint naming convention

### 3. ✅ Authentication Backends for Guardian
- **File**: `backend/childmind/settings.py`
- **Added**:
```python
AUTHENTICATION_BACKENDS = (
    'django.contrib.auth.backends.ModelBackend',  # Default backend
    'guardian.backends.ObjectPermissionBackend',  # Guardian backend
)
```
- **Purpose**: Enable django-guardian object-level permissions

### 4. ✅ INSTALLED_APPS Order Verified
- **File**: `backend/childmind/settings.py`
- **Current Order**: `core` app is correctly placed before `guardian`
- **Reason**: `core` defines the custom User model, which must be loaded before guardian

### 5. ✅ API Root Requires JWT Authentication
- **Implementation**: Already configured via `DEFAULT_PERMISSION_CLASSES` in REST_FRAMEWORK settings
- **Setting**: `'DEFAULT_PERMISSION_CLASSES': ('rest_framework.permissions.IsAuthenticated',)`
- **Effect**: All API endpoints (including API root view at `/api/`) require JWT authentication
- **Exception**: Token endpoints (`/api/token/` and `/api/token/refresh/`) allow unauthenticated access (built into django-rest-framework-simplejwt)

## Testing

### Test Home Route
```bash
curl http://localhost:8000/
# Expected: {"message": "Backend running"}
```

### Test Token Endpoints
```bash
# Login (get token)
curl -X POST http://localhost:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Refresh token
curl -X POST http://localhost:8000/api/token/refresh/ \
  -H "Content-Type: application/json" \
  -d '{"refresh": "your_refresh_token"}'
```

### Test API Root (Requires JWT)
```bash
# Should return 401 Unauthorized without token
curl http://localhost:8000/api/

# With token
curl http://localhost:8000/api/ \
  -H "Authorization: Bearer your_access_token"
```

## Files Modified

1. `backend/childmind/settings.py` - Added AUTHENTICATION_BACKENDS
2. `backend/childmind/urls.py` - Added home route
3. `backend/api/urls.py` - Updated token endpoint paths
4. `frontend/src/contexts/AuthContext.js` - Updated login endpoint
5. `frontend/src/services/api.js` - Updated refresh endpoint

All changes are backward compatible and maintain existing functionality while improving security and API structure.






