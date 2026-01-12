# REST API CRUD Endpoints Documentation

Complete documentation for Child, EmotionEntry, Assessment, and Alert CRUD endpoints.

## Overview

All endpoints use:
- **ModelViewSet** for full CRUD operations
- **JWT Authentication** (Bearer token required)
- **Filtering, Search, and Ordering** capabilities
- **Role-based permissions** via `IsChildOwner` permission class

## Authentication

All endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_access_token>
```

## Base URL

```
http://127.0.0.1:8000/api
```

---

## Child Endpoints

### List Children
**GET** `/children/`

Get a list of children accessible to the current user.

**Query Parameters**:
- `parent` - Filter by parent ID
- `gender` - Filter by gender
- `grade_level` - Filter by grade level
- `parental_consent` - Filter by consent status (true/false)
- `search` - Search in first name, last name, email, school name, grade level
- `ordering` - Order by `created_at`, `updated_at`, `date_of_birth` (prefix with `-` for descending)

**Response** (200 OK):
```json
{
  "count": 10,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": "uuid",
      "user": {
        "id": "uuid",
        "email": "child@example.com",
        "first_name": "John",
        "last_name": "Doe",
        ...
      },
      "date_of_birth": "2015-01-01",
      "gender": "male",
      "grade_level": "3rd Grade",
      "school_name": "Elementary School",
      ...
    }
  ]
}
```

**Example**:
```bash
GET /api/children/?search=john&ordering=-created_at
```

### Create Child
**POST** `/children/`

Create a new child profile.

**Request Body**:
```json
{
  "user": "user_uuid",
  "date_of_birth": "2015-01-01",
  "gender": "male",
  "grade_level": "3rd Grade",
  "school_name": "Elementary School",
  "special_needs": "None",
  "emergency_contact": "Jane Doe",
  "emergency_phone": "+1234567890"
}
```

**Response** (201 Created):
```json
{
  "id": "uuid",
  "user": {...},
  "parent": "parent_uuid",
  ...
}
```

### Retrieve Child
**GET** `/children/{id}/`

Get details of a specific child.

**Response** (200 OK):
```json
{
  "id": "uuid",
  "user": {...},
  "date_of_birth": "2015-01-01",
  ...
}
```

### Update Child
**PUT** `/children/{id}/`

Update a child profile (all fields required).

**Request Body**: Same as create

**Response** (200 OK): Updated child object

### Partial Update Child
**PATCH** `/children/{id}/`

Partially update a child profile (only include fields to update).

**Request Body**:
```json
{
  "grade_level": "4th Grade",
  "school_name": "New School"
}
```

**Response** (200 OK): Updated child object

### Delete Child
**DELETE** `/children/{id}/`

Delete a child profile.

**Response** (204 No Content)

---

## EmotionEntry Endpoints

### List Emotion Entries
**GET** `/emotion-entries/`

Get a list of emotion entries.

**Query Parameters**:
- `emotion` - Filter by emotion type (happy, sad, anxious, etc.)
- `time_of_day` - Filter by time (morning, afternoon, night)
- `child` - Filter by child ID
- `intensity` - Filter by intensity (1-10)
- `search` - Search in notes, context, child name
- `ordering` - Order by `created_at`, `updated_at`, `intensity`, `emotion`

**Response** (200 OK):
```json
{
  "count": 50,
  "results": [
    {
      "id": "uuid",
      "child": "child_uuid",
      "child_name": "John",
      "emotion": "happy",
      "intensity": 7,
      "time_of_day": "morning",
      "notes": "Feeling great!",
      "context": "at school",
      "created_at": "2024-01-15T10:00:00Z",
      ...
    }
  ]
}
```

**Example**:
```bash
GET /api/emotion-entries/?emotion=happy&time_of_day=morning&ordering=-intensity
```

### Create Emotion Entry
**POST** `/emotion-entries/`

Create a new emotion entry.

**Request Body**:
```json
{
```

---

## Game Session Endpoints 🔧

### Record a Game Session
**POST** `/game-sessions/`

Used by the frontend games to report gameplay (score, duration, metadata).

**Request Body**:
```json
{
  "game_key": "memory_match",
  "score": 150,
  "duration_seconds": 60,
  "metadata": {"level": 3}
}
```

**Notes**: When authenticated as a child, the child is inferred from the token and will be set automatically.

---

## Reward Endpoints 🏅

### List / Create Rewards
**GET** `/rewards/` — list rewards for the authenticated user (child/parent/admin).
**POST** `/rewards/` — create a reward (parents/staff may create; children cannot create rewards for other children).

### Claim a Reward
**POST** `/rewards/{id}/claim/`

Marks a reward as claimed (`claimed_at` set to current server time).


---

## AI Emotion Log Endpoints 🤖

### Create an AI Emotion Log
**POST** `/ai-logs/`

Log the classifier output detected from free-text input. You can include `detected_emotion`, `confidence`, `input_text`, and `matches`.

**Request Body**:
```json
{
  "detected_emotion": "happy",
  "confidence": 0.85,
  "input_text": "I had pizza today!",
  "matches": ["pizza", "happy"]
}
```

These logs are stored and can be read by the parent / staff according to role-based permissions.

  "child": "child_uuid",
  "emotion": "happy",
  "intensity": 7,
  "time_of_day": "morning",
  "notes": "Feeling great today!",
  "context": "at school"
}
```

**Response** (201 Created): Created emotion entry object

### Retrieve Emotion Entry
**GET** `/emotion-entries/{id}/`

Get details of a specific emotion entry.

### Update Emotion Entry
**PUT** `/emotion-entries/{id}/`

Update an emotion entry.

### Partial Update Emotion Entry
**PATCH** `/emotion-entries/{id}/`

Partially update an emotion entry.

### Delete Emotion Entry
**DELETE** `/emotion-entries/{id}/`

Delete an emotion entry.

### Additional Actions

#### Get Emotion Trends
**GET** `/emotion-entries/trends/?child_id={id}&days=30`

Get emotion trend analysis for a child.

#### Get Weekly Summary
**GET** `/emotion-entries/weekly_summary/?child_id={id}`

Get weekly emotion summary for a child.

---

## Assessment Endpoints

### List Assessments
**GET** `/assessments/`

Get a list of assessments.

**Query Parameters**:
- `assessment_type` - Filter by type (puzzle, game, quiz, drawing, story)
- `completed` - Filter by completion status (true/false)
- `child` - Filter by child ID
- `search` - Search in title, child name
- `ordering` - Order by `created_at`, `completed_at`, `score`

**Response** (200 OK):
```json
{
  "count": 20,
  "results": [
    {
      "id": "uuid",
      "child": "child_uuid",
      "child_name": "John",
      "assessment_type": "puzzle",
      "title": "Emotion Puzzle",
      "completed": true,
      "score": 85,
      "created_at": "2024-01-15T10:00:00Z",
      ...
    }
  ]
}
```

**Example**:
```bash
GET /api/assessments/?assessment_type=puzzle&completed=false&ordering=-created_at
```

### Create Assessment
**POST** `/assessments/`

Create a new assessment.

**Request Body**:
```json
{
  "child": "child_uuid",
  "assessment_type": "puzzle",
  "title": "Emotion Puzzle",
  "completed": false
}
```

**Response** (201 Created): Created assessment object

### Retrieve Assessment
**GET** `/assessments/{id}/`

Get details of a specific assessment.

### Update Assessment
**PUT** `/assessments/{id}/`

Update an assessment.

### Partial Update Assessment
**PATCH** `/assessments/{id}/`

Partially update an assessment.

### Delete Assessment
**DELETE** `/assessments/{id}/`

Delete an assessment.

### Complete Assessment
**POST** `/assessments/{id}/complete/`

Mark an assessment as completed.

**Request Body**:
```json
{
  "score": 85,
  "responses": {...},
  "duration_seconds": 300
}
```

**Response** (200 OK): Updated assessment object

---

## Alert Endpoints

### List Alerts
**GET** `/alerts/`

Get a list of alerts.

**Query Parameters**:
- `alert_type` - Filter by type (emotional_pattern, behavioral_change, etc.)
- `severity` - Filter by severity (low, medium, high, critical)
- `is_read` - Filter by read status (true/false)
- `child` - Filter by child ID
- `search` - Search in title, message, child name
- `ordering` - Order by `created_at`, `read_at`, `severity`

**Response** (200 OK):
```json
{
  "count": 15,
  "results": [
    {
      "id": "uuid",
      "child": "child_uuid",
      "child_name": "John",
      "alert_type": "emotional_pattern",
      "severity": "medium",
      "title": "High Frequency of Negative Emotions",
      "message": "Over 70% of recent entries show negative emotions...",
      "is_read": false,
      "created_at": "2024-01-15T10:00:00Z",
      ...
    }
  ]
}
```

**Example**:
```bash
GET /api/alerts/?severity=high&is_read=false&ordering=-created_at
```

### Create Alert
**POST** `/alerts/`

Create a new alert (typically created by system, but API allows manual creation).

**Request Body**:
```json
{
  "child": "child_uuid",
  "alert_type": "emotional_pattern",
  "severity": "medium",
  "title": "Alert Title",
  "message": "Alert message..."
}
```

**Response** (201 Created): Created alert object

### Retrieve Alert
**GET** `/alerts/{id}/`

Get details of a specific alert.

### Update Alert
**PUT** `/alerts/{id}/`

Update an alert.

### Partial Update Alert
**PATCH** `/alerts/{id}/`

Partially update an alert.

### Delete Alert
**DELETE** `/alerts/{id}/`

Delete an alert.

### Mark Alert as Read
**POST** `/alerts/{id}/mark_read/`

Mark an alert as read.

**Response** (200 OK): Updated alert object with `is_read: true` and `read_at` timestamp

---

## Common Features

### Pagination

All list endpoints support pagination:

**Query Parameters**:
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

**Response Format**:
```json
{
  "count": 100,
  "next": "http://api/endpoint/?page=2",
  "previous": null,
  "results": [...]
}
```

### Filtering

All endpoints support DjangoFilterBackend:

**Syntax**:
```
GET /api/endpoint/?field=value&field2=value2
```

### Search

Endpoints with SearchFilter support:

**Syntax**:
```
GET /api/endpoint/?search=query
```

Searches across multiple fields (see search_fields in each ViewSet).

### Ordering

All endpoints support ordering:

**Syntax**:
```
GET /api/endpoint/?ordering=field          # Ascending
GET /api/endpoint/?ordering=-field         # Descending
GET /api/endpoint/?ordering=field1,-field2 # Multiple fields
```

### Error Responses

**400 Bad Request**:
```json
{
  "field_name": ["Error message"]
}
```

**401 Unauthorized**:
```json
{
  "detail": "Authentication credentials were not provided."
}
```

**403 Forbidden**:
```json
{
  "detail": "You do not have permission to perform this action."
}
```

**404 Not Found**:
```json
{
  "detail": "Not found."
}
```

## Permissions

### Role-Based Access

- **Child**: Can only access their own data
- **Parent**: Can access their children's data
- **Educator/Professional**: Can access data they're authorized for
- **Admin**: Can access all data

### IsChildOwner Permission

The `IsChildOwner` permission class ensures:
- Children can only access their own records
- Parents can only access their children's records
- Admins can access all records

## Example Requests

### Complete Flow Example

```bash
# 1. Login to get token
POST /api/token/
{
  "email": "parent@example.com",
  "password": "password123"
}

# Response: { "access": "...", "refresh": "..." }

# 2. List children (with filter and ordering)
GET /api/children/?parent=parent_uuid&ordering=-created_at
Authorization: Bearer <access_token>

# 3. Create emotion entry
POST /api/emotion-entries/
Authorization: Bearer <access_token>
{
  "child": "child_uuid",
  "emotion": "happy",
  "intensity": 8,
  "time_of_day": "morning",
  "notes": "Great start to the day!"
}

# 4. Search emotion entries
GET /api/emotion-entries/?search=happy&emotion=happy&ordering=-created_at
Authorization: Bearer <access_token>

# 5. Get unread alerts
GET /api/alerts/?is_read=false&ordering=-severity
Authorization: Bearer <access_token>

# 6. Mark alert as read
POST /api/alerts/{alert_id}/mark_read/
Authorization: Bearer <access_token>
```

## Implementation Files

- **Views**: `backend/api/views.py`
  - `ChildViewSet`
  - `EmotionEntryViewSet`
  - `AssessmentViewSet`
  - `AlertViewSet`

- **Serializers**: `backend/core/serializers.py`
  - `ChildSerializer`
  - `EmotionEntrySerializer`
  - `AssessmentSerializer`
  - `AlertSerializer`

- **Permissions**: `backend/api/permissions.py`
  - `IsChildOwner`

- **URLs**: `backend/api/urls.py`
  - Registered with DefaultRouter






