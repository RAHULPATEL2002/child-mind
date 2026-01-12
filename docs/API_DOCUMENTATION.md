# API Documentation

## Base URL
```
http://localhost:8000/api
```

## Authentication

All API endpoints (except registration and login) require JWT authentication.

### Login
**POST** `/auth/login/`

Request body:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "access": "jwt_access_token",
  "refresh": "jwt_refresh_token"
}
```

### Refresh Token
**POST** `/auth/refresh/`

Request body:
```json
{
  "refresh": "jwt_refresh_token"
}
```

## Endpoints

### Users

#### Get Current User
**GET** `/users/me/`

Returns the current authenticated user's profile.

#### Register User
**POST** `/users/register/`

Request body:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "password_confirm": "password123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "parent",
  "phone": "+1234567890"
}
```

### Children

#### List Children
**GET** `/children/`

Returns list of children accessible to the current user.

#### Create Child
**POST** `/children/`

Request body:
```json
{
  "user": "user_uuid",
  "date_of_birth": "2015-01-01",
  "gender": "male",
  "grade_level": "3rd Grade",
  "school_name": "Elementary School"
}
```

#### Get Child
**GET** `/children/{id}/`

#### Update Child
**PUT** `/children/{id}/`

#### Delete Child
**DELETE** `/children/{id}/`

### Emotion Entries

#### List Emotion Entries
**GET** `/emotion-entries/?child={child_id}&emotion={emotion}&time_of_day={time}`

Query parameters:
- `child`: Filter by child ID
- `emotion`: Filter by emotion type
- `time_of_day`: Filter by time of day

#### Create Emotion Entry
**POST** `/emotion-entries/`

Request body:
```json
{
  "child": "child_uuid",
  "emotion": "happy",
  "intensity": 7,
  "time_of_day": "morning",
  "notes": "Feeling great today!",
  "context": "at school"
}
```

#### Get Emotion Trends
**GET** `/emotion-entries/trends/?child_id={child_id}&days=30`

Returns emotion trend analysis for specified period.

#### Get Weekly Summary
**GET** `/emotion-entries/weekly_summary/?child_id={child_id}`

### Assessments

#### List Assessments
**GET** `/assessments/?child={child_id}&assessment_type={type}&completed={bool}`

#### Create Assessment
**POST** `/assessments/`

Request body:
```json
{
  "child": "child_uuid",
  "assessment_type": "puzzle",
  "title": "Emotion Puzzle"
}
```

#### Complete Assessment
**POST** `/assessments/{id}/complete/`

Request body:
```json
{
  "score": 85,
  "responses": {},
  "duration_seconds": 300
}
```

### Alerts

#### List Alerts
**GET** `/alerts/?child={child_id}&alert_type={type}&severity={severity}&is_read={bool}`

#### Mark Alert as Read
**POST** `/alerts/{id}/mark_read/`

### Recommendations

#### List Recommendations
**GET** `/recommendations/?child={child_id}&category={category}&is_applied={bool}`

#### Apply Recommendation
**POST** `/recommendations/{id}/apply/`

### Dashboard

#### Get Dashboard Overview
**GET** `/dashboard/overview/`

Returns dashboard summary for current user.

#### Get Analytics
**GET** `/dashboard/analytics/?child_id={child_id}`

Returns comprehensive analytics including trends, patterns, and recommendations.

### Professionals

#### List Professionals
**GET** `/professionals/?credential_type={type}&is_verified={bool}`

#### Get Professional Profile
**GET** `/professionals/{id}/`

### Expert Articles

#### List Articles
**GET** `/articles/?is_published={bool}&author={author_id}`

#### Get Article
**GET** `/articles/{id}/`

#### Increment Views
**POST** `/articles/{id}/increment_views/`

### Consultations

#### List Consultations
**GET** `/consultations/?child={child_id}&professional={professional_id}&status={status}`

#### Create Consultation
**POST** `/consultations/`

Request body:
```json
{
  "child": "child_uuid",
  "professional": "professional_uuid",
  "scheduled_at": "2024-01-15T10:00:00Z",
  "duration_minutes": 60
}
```

### Forum

#### List Forum Posts
**GET** `/forum/posts/?post_type={type}&is_moderated={bool}&is_pinned={bool}`

#### Create Forum Post
**POST** `/forum/posts/`

Request body:
```json
{
  "title": "Post Title",
  "content": "Post content...",
  "post_type": "discussion"
}
```

#### Like Forum Post
**POST** `/forum/posts/{id}/like/`

#### List Forum Comments
**GET** `/forum/comments/?post={post_id}`

#### Create Forum Comment
**POST** `/forum/comments/`

Request body:
```json
{
  "post": "post_uuid",
  "content": "Comment content..."
}
```

## Error Responses

All errors follow this format:

```json
{
  "error": "Error message",
  "detail": "Detailed error information"
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `500`: Internal Server Error

## Rate Limiting

API requests are rate-limited to prevent abuse. Limits:
- Authenticated users: 1000 requests/hour
- Unauthenticated: 100 requests/hour

## Pagination

List endpoints support pagination:
- `?page=1` - Page number
- `?page_size=20` - Items per page

Response format:
```json
{
  "count": 100,
  "next": "http://api/endpoint/?page=2",
  "previous": null,
  "results": [...]
}
```






