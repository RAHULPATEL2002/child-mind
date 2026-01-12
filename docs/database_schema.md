# Database Schema Documentation

## Overview
This document describes the database schema for ChildMind application using MySQL.

## Tables

### users
Stores user accounts for all roles (children, parents, educators, professionals, admins).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| email | VARCHAR(255) | Unique email address |
| first_name | VARCHAR(100) | First name |
| last_name | VARCHAR(100) | Last name |
| role | VARCHAR(20) | User role (child, parent, educator, professional, admin) |
| password | VARCHAR(255) | Hashed password |
| is_active | BOOLEAN | Account active status |
| is_staff | BOOLEAN | Staff/admin status |
| date_joined | DATETIME | Registration date |
| last_login | DATETIME | Last login timestamp |
| phone | VARCHAR(20) | Phone number (optional) |
| profile_picture | VARCHAR(255) | Profile picture path |
| language_preference | VARCHAR(10) | Preferred language (default: 'en') |
| timezone | VARCHAR(50) | User timezone |
| consent_given | BOOLEAN | User consent status |
| consent_date | DATETIME | Consent date |
| data_sharing_preferences | JSON | Data sharing preferences |

**Indexes:**
- PRIMARY KEY (id)
- UNIQUE (email)

### children
Stores child profiles linked to parent accounts.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to users (one-to-one) |
| parent_id | UUID | Foreign key to users (parent) |
| date_of_birth | DATE | Child's date of birth |
| gender | VARCHAR(20) | Gender |
| grade_level | VARCHAR(50) | School grade level |
| school_name | VARCHAR(200) | School name |
| special_needs | TEXT | Special needs information |
| emergency_contact | VARCHAR(200) | Emergency contact name |
| emergency_phone | VARCHAR(20) | Emergency phone number |
| parental_consent | BOOLEAN | Parental consent status |
| consent_date | DATETIME | Consent date |
| consent_signed_by_id | UUID | User who signed consent |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- FOREIGN KEY (parent_id) REFERENCES users(id)
- FOREIGN KEY (consent_signed_by_id) REFERENCES users(id)

### professional_profiles
Stores mental health professional profiles.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to users (one-to-one) |
| credential_type | VARCHAR(50) | Type of credential |
| license_number | VARCHAR(100) | License number |
| license_state | VARCHAR(100) | License state |
| years_of_experience | INTEGER | Years of experience |
| specialization | VARCHAR(200) | Specialization area |
| bio | TEXT | Professional biography |
| website | VARCHAR(255) | Website URL |
| consultation_fee | DECIMAL(10,2) | Consultation fee |
| is_verified | BOOLEAN | Verification status |
| verified_at | DATETIME | Verification timestamp |
| languages_spoken | JSON | Languages spoken |
| availability | JSON | Availability schedule |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)

### emotion_entries
Stores daily emotion tracking entries.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| child_id | UUID | Foreign key to children |
| emotion | VARCHAR(20) | Emotion type |
| intensity | INTEGER | Intensity (1-10) |
| time_of_day | VARCHAR(20) | Time of day (morning, afternoon, night) |
| notes | TEXT | Additional notes |
| context | VARCHAR(200) | Context (e.g., "at school") |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (child_id) REFERENCES children(id)
- INDEX (child_id, created_at)
- INDEX (emotion, created_at)

### assessments
Stores gamified assessments and puzzles.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| child_id | UUID | Foreign key to children |
| assessment_type | VARCHAR(20) | Type (puzzle, game, quiz, etc.) |
| title | VARCHAR(200) | Assessment title |
| completed | BOOLEAN | Completion status |
| score | INTEGER | Score (optional) |
| responses | JSON | Assessment responses |
| duration_seconds | INTEGER | Duration in seconds |
| created_at | DATETIME | Creation timestamp |
| completed_at | DATETIME | Completion timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (child_id) REFERENCES children(id)

### alerts
Stores alerts for concerning patterns.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| child_id | UUID | Foreign key to children |
| alert_type | VARCHAR(30) | Alert type |
| severity | VARCHAR(20) | Severity level |
| title | VARCHAR(200) | Alert title |
| message | TEXT | Alert message |
| is_read | BOOLEAN | Read status |
| created_at | DATETIME | Creation timestamp |
| read_at | DATETIME | Read timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (child_id) REFERENCES children(id)

### recommendations
Stores AI-generated recommendations.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| child_id | UUID | Foreign key to children |
| title | VARCHAR(200) | Recommendation title |
| description | TEXT | Description |
| category | VARCHAR(100) | Category |
| evidence_based | BOOLEAN | Evidence-based flag |
| source | VARCHAR(200) | Source information |
| is_applied | BOOLEAN | Applied status |
| created_at | DATETIME | Creation timestamp |
| applied_at | DATETIME | Applied timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (child_id) REFERENCES children(id)

### expert_articles
Stores expert articles and resources.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| author_id | UUID | Foreign key to users (professional) |
| title | VARCHAR(200) | Article title |
| content | TEXT | Article content |
| summary | TEXT | Article summary |
| tags | JSON | Tags array |
| is_published | BOOLEAN | Published status |
| views_count | INTEGER | View count |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |
| published_at | DATETIME | Publication timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (author_id) REFERENCES users(id)

### consultations
Stores consultation bookings.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| child_id | UUID | Foreign key to children |
| professional_id | UUID | Foreign key to users (professional) |
| scheduled_at | DATETIME | Scheduled time |
| duration_minutes | INTEGER | Duration in minutes |
| status | VARCHAR(20) | Status (pending, confirmed, completed, cancelled) |
| notes | TEXT | General notes |
| parent_notes | TEXT | Parent notes |
| professional_notes | TEXT | Professional notes |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (child_id) REFERENCES children(id)
- FOREIGN KEY (professional_id) REFERENCES users(id)

### forum_posts
Stores community forum posts.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| author_id | UUID | Foreign key to users |
| title | VARCHAR(200) | Post title |
| content | TEXT | Post content |
| post_type | VARCHAR(20) | Post type |
| is_moderated | BOOLEAN | Moderation status |
| is_pinned | BOOLEAN | Pinned status |
| views_count | INTEGER | View count |
| likes_count | INTEGER | Like count |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (author_id) REFERENCES users(id)

### forum_comments
Stores comments on forum posts.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| post_id | UUID | Foreign key to forum_posts |
| author_id | UUID | Foreign key to users |
| content | TEXT | Comment content |
| is_moderated | BOOLEAN | Moderation status |
| likes_count | INTEGER | Like count |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (post_id) REFERENCES forum_posts(id)
- FOREIGN KEY (author_id) REFERENCES users(id)

### activity_logs
Stores audit logs for security and compliance.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to users (nullable) |
| action_type | VARCHAR(20) | Action type |
| resource_type | VARCHAR(50) | Resource type |
| resource_id | UUID | Resource ID |
| description | TEXT | Description |
| ip_address | VARCHAR(45) | IP address |
| user_agent | TEXT | User agent string |
| created_at | DATETIME | Creation timestamp |

**Indexes:**
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES users(id)
- INDEX (user_id, created_at)
- INDEX (action_type, created_at)

## Relationships

1. **User → Child**: One-to-one (child user account)
2. **User → Child**: One-to-many (parent to children)
3. **User → ProfessionalProfile**: One-to-one
4. **Child → EmotionEntry**: One-to-many
5. **Child → Assessment**: One-to-many
6. **Child → Alert**: One-to-many
7. **Child → Recommendation**: One-to-many
8. **Child → Consultation**: One-to-many
9. **User → ExpertArticle**: One-to-many (author)
10. **User → ForumPost**: One-to-many (author)
11. **ForumPost → ForumComment**: One-to-many
12. **User → ActivityLog**: One-to-many

## Data Protection

- All sensitive data is encrypted at rest
- Personal information is stored with proper access controls
- Activity logs track all data access
- Parental consent is required for child accounts
- Data retention policies are enforced






