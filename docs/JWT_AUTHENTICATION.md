# JWT Authentication Implementation Guide

This document describes the complete JWT authentication flow implemented in the ChildMind backend.

## Overview

The application uses Django REST Framework SimpleJWT for token-based authentication. All protected endpoints require a valid JWT access token in the Authorization header.

## Configuration

### Settings (`backend/childmind/settings.py`)

1. **Custom User Model**:
```python
AUTH_USER_MODEL = 'core.User'
```

2. **REST Framework Configuration**:
```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    # ... other settings
}
```

3. **JWT Settings**:
```python
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=1),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
    # ... other settings
}
```

## API Endpoints

### 1. Obtain Token (Login)

**Endpoint**: `POST /api/token/`

**Description**: Authenticate user and receive access and refresh tokens.

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response** (200 OK):
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

**Error Response** (401 Unauthorized):
```json
{
  "detail": "No active account found with the given credentials"
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

### 2. Refresh Token

**Endpoint**: `POST /api/token/refresh/`

**Description**: Get a new access token using a valid refresh token.

**Request Body**:
```json
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

**Response** (200 OK):
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:8000/api/token/refresh/ \
  -H "Content-Type: application/json" \
  -d '{"refresh": "your_refresh_token_here"}'
```

### 3. Get Current User (Protected)

**Endpoint**: `GET /api/me/`

**Description**: Get details of the currently authenticated user. Requires JWT authentication.

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response** (200 OK):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "parent",
  "phone": "+1234567890",
  "profile_picture": null,
  "language_preference": "en",
  "timezone": "UTC",
  "date_joined": "2024-01-01T12:00:00Z",
  "consent_given": true,
  "consent_date": "2024-01-01T12:00:00Z"
}
```

**Error Response** (401 Unauthorized):
```json
{
  "detail": "Authentication credentials were not provided."
}
```

**cURL Example**:
```bash
curl -X GET http://localhost:8000/api/me/ \
  -H "Authorization: Bearer your_access_token_here"
```

## Authentication Flow

### Complete Flow Example

1. **User Registration** (if needed):
```bash
POST /api/users/register/
```

2. **User Login**:
```bash
POST /api/token/
# Returns: { "access": "...", "refresh": "..." }
```

3. **Store Tokens**:
   - Store `access` token in memory/session storage
   - Store `refresh` token securely (e.g., httpOnly cookie)

4. **Access Protected Endpoints**:
```bash
GET /api/me/
Authorization: Bearer <access_token>
```

5. **Refresh Token** (when access token expires):
```bash
POST /api/token/refresh/
# Returns: { "access": "..." }
```

## Frontend Integration

### React Example

```javascript
// Login
const login = async (email, password) => {
  const response = await fetch('http://localhost:8000/api/token/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  
  const data = await response.json();
  localStorage.setItem('access_token', data.access);
  localStorage.setItem('refresh_token', data.refresh);
};

// Get Current User
const getCurrentUser = async () => {
  const token = localStorage.getItem('access_token');
  const response = await fetch('http://localhost:8000/api/me/', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  
  return await response.json();
};

// Refresh Token
const refreshToken = async () => {
  const refresh = localStorage.getItem('refresh_token');
  const response = await fetch('http://localhost:8000/api/token/refresh/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh }),
  });
  
  const data = await response.json();
  localStorage.setItem('access_token', data.access);
};
```

## Token Claims

The JWT access token includes the following claims:
- `user_id`: User's UUID
- `email`: User's email address
- `role`: User's role (child, parent, educator, professional, admin)
- Standard JWT claims (`exp`, `iat`, `jti`, `token_type`)

## Security Considerations

1. **Token Storage**:
   - Access tokens: Store in memory or session storage (not localStorage for production)
   - Refresh tokens: Store securely (httpOnly cookies recommended)

2. **Token Expiration**:
   - Access tokens expire after 1 hour
   - Refresh tokens expire after 7 days
   - Refresh tokens are rotated on each use

3. **HTTPS**: Always use HTTPS in production to protect tokens in transit

4. **Token Blacklisting**: Implemented for refresh token rotation

## Protected Endpoints

All endpoints under `/api/` (except `/api/token/` and `/api/token/refresh/`) require authentication:
- `/api/me/`
- `/api/users/`
- `/api/children/`
- `/api/emotion-entries/`
- `/api/assessments/`
- `/api/alerts/`
- `/api/recommendations/`
- `/api/dashboard/`
- `/api/professionals/`
- `/api/articles/`
- `/api/consultations/`
- `/api/forum/posts/`
- `/api/forum/comments/`

## Testing

### Using Django REST Framework Browsable API

1. Navigate to `http://localhost:8000/api/token/`
2. Enter credentials in the form
3. Get tokens from response
4. Use "Authorize" button with format: `Bearer <token>`

### Using cURL

See examples above in each endpoint section.

### Using Python Requests

```python
import requests

# Login
response = requests.post(
    'http://localhost:8000/api/token/',
    json={'email': 'user@example.com', 'password': 'password123'}
)
tokens = response.json()
access_token = tokens['access']

# Get current user
headers = {'Authorization': f'Bearer {access_token}'}
response = requests.get('http://localhost:8000/api/me/', headers=headers)
user_data = response.json()
print(user_data)
```

## Troubleshooting

### Common Issues

1. **401 Unauthorized**:
   - Check if token is included in Authorization header
   - Verify token format: `Bearer <token>` (with space)
   - Check if token has expired

2. **Token Expired**:
   - Use refresh token to get new access token
   - If refresh token expired, user must login again

3. **Invalid Token**:
   - Verify token wasn't tampered with
   - Check if token was blacklisted (after refresh)

4. **CORS Issues**:
   - Ensure CORS is configured in settings
   - Check allowed origins include frontend URL

## Implementation Files

- **Views**: `backend/api/views.py`
  - `CustomTokenObtainPairView`: Login endpoint
  - `MeView`: Current user endpoint
  
- **URLs**: `backend/api/urls.py`
  - `/api/token/`: Token obtain endpoint
  - `/api/token/refresh/`: Token refresh endpoint
  - `/api/me/`: Current user endpoint

- **Serializers**: `backend/core/serializers.py`
  - `UserSerializer`: User data serialization
  - `CustomTokenObtainPairSerializer`: Custom token serializer with user data

- **Settings**: `backend/childmind/settings.py`
  - JWT configuration
  - REST Framework configuration
  - Authentication classes






