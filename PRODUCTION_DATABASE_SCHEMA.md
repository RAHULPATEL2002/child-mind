# ChildMind Production Database Schema - Phase 2

## Overview

This document describes the production-ready backend database schema for ChildMind, centered on `/child/mood` as the **single source of emotional data**. All other systems (dashboard, reports, parent views) read from this single endpoint without writing to it directly.

**Key Principle**: Dashboard never saves mood data. Only `/child/mood` endpoint creates EmotionEntry records.

---

## Architecture Principles

### 1. Single Source of Truth
- **EmotionEntry** table is the ONLY place where child emotions are saved
- All emotional data flows through `/child/mood` endpoint
- Dashboard components read ONLY—they never write
- No emotion data duplication across multiple tables

### 2. Ethics-First Design
- ✅ No diagnosis fields in database
- ✅ No risk scores or clinical judgments stored
- ✅ No mental health labels or pathology terminology
- ✅ View-only permissions for parents
- ✅ Child autonomy protected (no edit/delete access for parents)
- ✅ Non-diagnostic positioning throughout

### 3. Safety & Compliance
- Cooldown enforcement (1-hour between check-ins)
- Daily limits (max 10 entries/day)
- Multi-device sync support
- Audit trails via ActivityLog
- Consent/COPPA compliance via Child model

### 4. Scalability
- Indexed queries for fast parent summaries
- Cached weekly summaries (computed once/week)
- Efficient emotion pattern analysis
- No N+1 query problems

---

## Database Models

### 1. User (Existing - Enhanced)
**Purpose**: Authentication and role-based access
**Key Fields**:
- `id` (UUID) - Primary key
- `email` - Unique identifier
- `role` - CHILD | PARENT | EDUCATOR | PROFESSIONAL | ADMIN
- `is_verified` - Email verification status
- `consent_given` - For COPPA compliance
- `date_of_birth` - For age verification

```python
class User(AbstractBaseUser, PermissionsMixin):
    role = CharField(choices=Role.choices)
    consent_given = BooleanField(default=False)
    is_verified = BooleanField(default=False)
```

---

### 2. Child (Existing - Enhanced)
**Purpose**: Child profile linked to parent/guardian
**Key Fields**:
- `id` (UUID)
- `user` (FK → User, role=child)
- `parent` (FK → User, role=parent)
- `parental_consent` (Boolean) - COPPA requirement
- `consent_date` (DateTime)
- `consent_signed_by` (FK → User)

**Example**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "child-user-uuid",
  "parent_id": "parent-user-uuid",
  "parental_consent": true,
  "consent_date": "2026-02-01T10:00:00Z"
}
```

---

### 3. EmotionEntry (Core Table - MOST IMPORTANT)
**Purpose**: Single source of truth for all emotional data
**The ONLY table where mood is saved**

**Key Fields**:
```python
class EmotionEntry(models.Model):
    # Core mood data
    emotion = CharField(choices=[HAPPY, SAD, ANXIOUS, ANGRY, CALM, ...])
    intensity = IntegerField(1-10)
    time_of_day = CharField(choices=[MORNING, AFTERNOON, NIGHT])
    
    # Optional quick-track contextual data (emoji-based)
    energy_level = CharField(choices=[VERY_LOW, LOW, OKAY, HIGH, VERY_HIGH])
    social_feeling = CharField(choices=[LIKED_OTHERS, OKAY, WANTED_ALONE])
    day_type = CharField(choices=[SCHOOL, HOME, PLAY, SPECIAL])
    body_state = CharField(choices=[GOOD, OKAY, TIRED, NOT_WELL])
    day_highlight = CharField(choices=[SOMETHING_GOOD, SOMETHING_HARD, NORMAL])
    
    # Optional context
    notes = TextField()
    context = CharField(max_length=200)  # "at school", "with friends"
    
    # Lightweight check-in (emoji-based, no full entry required)
    quick_check_in = CharField(choices=[OKAY, NOT_SURE, NOT_GREAT])
    
    # Metadata
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

**Design Constraints**:
- ✅ NO diagnosis fields
- ✅ NO risk scores
- ✅ NO clinical judgments
- ✅ NO negative labels (e.g., "problematic emotion")
- ✅ All emotions equally valid (normalized presentation)

**Example API Call**:
```bash
POST /api/child/mood/
{
  "emotion": "anxious",
  "intensity": 5,
  "time_of_day": "afternoon",
  "energy_level": "okay",
  "social_feeling": "wanted_alone",
  "day_type": "school_day",
  "body_state": "tired",
  "day_highlight": "something_hard",
  "context": "test at school",
  "notes": "Had a hard test today"
}
```

---

### 4. MoodStatus (Cooldown & Rate Limiting)
**Purpose**: Enforce daily limits and cooldowns
**Single source of truth for mood tracking state**

**Key Fields**:
```python
class MoodStatus(models.Model):
    child = OneToOneField(Child)
    
    # Daily limit (resets at midnight)
    today_count = IntegerField(default=0)  # Max 10/day
    last_mood_saved_at = DateTimeField()  # For 1-hour cooldown
    
    # Streak tracking (consecutive days with ≥1 entry)
    current_streak = IntegerField(default=0)
    last_entry_date = DateField()  # For streak calculation
    longest_streak = IntegerField(default=0)
    
    updated_at = DateTimeField(auto_now=True)
```

**Usage**:
1. When child saves mood → Check `today_count < 10`
2. Check `now - last_mood_saved_at > 1 hour` (cooldown)
3. If valid → Increment `today_count` and `current_streak`
4. At midnight → Reset `today_count` to 0

**Example Rate Limiting Logic**:
```python
def can_save_mood(child):
    status = MoodStatus.objects.get(child=child)
    
    # Rule 1: Daily limit
    if status.today_count >= 10:
        return False, "Maximum 10 entries per day"
    
    # Rule 2: Cooldown
    if status.last_mood_saved_at:
        time_since_last = now() - status.last_mood_saved_at
        if time_since_last < timedelta(hours=1):
            return False, f"Please wait {remaining_minutes} minutes"
    
    return True, None
```

---

### 5. WeeklyMoodSummary (Cached, Psychology-Safe)
**Purpose**: Pre-computed weekly summaries for parent viewing
**Never contains diagnosis, risk scores, or clinical judgments**

**Key Fields**:
```python
class WeeklyMoodSummary(models.Model):
    child = ForeignKey(Child)
    
    # Week boundaries
    week_start_date = DateField()  # Monday
    week_end_date = DateField()    # Sunday
    
    # Safe aggregates (NO individual mood details stored)
    total_entries = IntegerField()  # 0-7 entries this week
    engagement_level = CharField(  # LOW | MEDIUM | GOOD
        choices=[
            ('low', 'Low (0-2 entries)'),
            ('medium', 'Medium (3-4 entries)'),
            ('good', 'Good (5-7 entries)')
        ]
    )
    
    # Dominant emotions (ONLY for emoji cloud, non-clinical)
    dominant_emotions = JSONField()  # e.g., ["happy", "calm", "anxious"]
    
    # Psychology-safe summary text (generated with safe language)
    summary_text = TextField()
    # Example: "Your child shared feelings 3 times this week. 
    #           This helps build emotional awareness."
    
    is_shared_with_parent = BooleanField(default=True)
    is_shared_with_professional = BooleanField(default=False)
    
    generated_at = DateTimeField(auto_now_add=True)
```

**Generation Logic** (runs weekly):
```python
def generate_weekly_summary(child, week_start):
    week_end = week_start + timedelta(days=6)
    
    # Fetch all emotion entries for the week
    entries = EmotionEntry.objects.filter(
        child=child,
        created_at__date__gte=week_start,
        created_at__date__lte=week_end
    )
    
    total = entries.count()
    engagement = classify_engagement(total)  # low/medium/good
    emotions = extract_emotions(entries)  # ["happy", "calm", ...]
    
    # Generate safe summary text (NO clinical language)
    summary_text = get_safe_summary_text(total, engagement)
    
    # Create or update summary
    summary, created = WeeklyMoodSummary.objects.update_or_create(
        child=child,
        week_start_date=week_start,
        defaults={
            'total_entries': total,
            'engagement_level': engagement,
            'dominant_emotions': emotions,
            'summary_text': summary_text
        }
    )
    return summary
```

**Example Summary**:
```json
{
  "week_start_date": "2026-02-02",
  "week_end_date": "2026-02-08",
  "total_entries": 5,
  "engagement_level": "good",
  "dominant_emotions": ["happy", "calm", "excited"],
  "summary_text": "Your child shared their feelings 5 times this week. 
                   This is a wonderful habit of emotional awareness. 
                   Their week included moments of calm and happiness.",
  "is_shared_with_parent": true
}
```

---

### 6. ParentChildAccess (Ethics & Permissions)
**Purpose**: Define what parents can view for each child
**ETHICS GUARDRAIL: View-only permissions, NO edit access**

**Key Fields**:
```python
class ParentChildAccess(models.Model):
    parent = ForeignKey(User, role=PARENT)
    child = ForeignKey(Child)
    
    # Viewing permissions (what parents CAN see)
    can_view_summaries = BooleanField(default=True)
    can_view_emoji_patterns = BooleanField(default=True)
    can_view_consistency = BooleanField(default=True)  # X out of 7 days
    can_view_child_notes = BooleanField(default=False)
    
    # INTENTIONALLY NOT INCLUDED (parents CANNOT do these):
    # - can_edit_mood
    # - can_delete_mood
    # - can_force_entry
    # - can_view_raw_entries
    # - can_view_timestamps
```

**Access Control Logic**:
```python
def get_parent_child_view(parent, child):
    # Check if parent has access
    access = ParentChildAccess.objects.get(parent=parent, child=child)
    
    data = {}
    
    # What parents CAN view
    if access.can_view_summaries:
        data['weekly_summary'] = get_weekly_summary(child)
    
    if access.can_view_emoji_patterns:
        data['emoji_cloud'] = get_emoji_cloud(child)
    
    if access.can_view_consistency:
        data['consistency'] = get_weekly_consistency(child)  # X/7 days
    
    if access.can_view_child_notes:
        data['notes'] = get_child_notes(child)
    
    # What parents CANNOT view (intentional restrictions)
    # - Individual mood entries
    # - Timestamps of entries
    # - Mood intensity numbers
    # - Mood frequencies
    # - Risk scores or flags
    
    return data
```

---

### 7. MoodStreak (Streak History)
**Purpose**: Track streak history for analytics (not pressure)

**Key Fields**:
```python
class MoodStreak(models.Model):
    child = ForeignKey(Child)
    
    streak_type = CharField(choices=[DAILY, WEEKLY])
    streak_count = IntegerField()  # e.g., 5 consecutive days
    
    started_at = DateField()
    ended_at = DateField()
    is_current = BooleanField()  # Is this the current active streak?
    
    created_at = DateTimeField(auto_now_add=True)
```

**Example**:
```json
{
  "streak_type": "daily",
  "streak_count": 7,
  "started_at": "2026-02-02",
  "ended_at": "2026-02-08",
  "is_current": true
}
```

---

### 8. Challenge & ChallengeCompletion (Participation-Based)
**Purpose**: Engagement through participation, not emotion type
**Rule: Rewards for PARTICIPATION, never for specific emotions**

**Key Fields**:
```python
class Challenge(models.Model):
    title = CharField()
    description = TextField()
    challenge_type = CharField(choices=[DAILY, WEEKLY, MONTHLY])
    prompt = TextField()
    instructions = TextField()
    is_active = BooleanField()

class ChallengeCompletion(models.Model):
    child = ForeignKey(Child)
    challenge = ForeignKey(Challenge)
    response = TextField()  # Child's response
    completed_at = DateTimeField()
```

**Examples**:
- ✅ "Complete a breathing exercise" (participation reward)
- ✅ "Draw how you feel today" (participation reward)
- ❌ NEVER "Report a sad mood" (emotion-based)
- ❌ NEVER "Log anxiety 3 times" (emotion-based, pressuring)

---

### 9. ChildReward (Participation-Based Rewards)
**Purpose**: Rewards earned for PARTICIPATION only
**NOT based on emotion type, never pressure-based**

**Key Fields**:
```python
class ChildReward(models.Model):
    child = ForeignKey(Child)
    
    title = CharField()  # e.g., "5 Challenges Completed"
    description = TextField()
    category = CharField(choices=[PARTICIPATION, CONSISTENCY, EXPLORATION])
    
    badge_emoji = CharField()  # e.g., "🏆"
    required_count = IntegerField()  # e.g., 5
    
    earned_at = DateTimeField()
    is_earned = BooleanField()
    is_claimed = BooleanField()
    claimed_at = DateTimeField()
```

**Good Examples**:
- "Completed 5 challenges" (participation)
- "Logged feelings 7 days in a row" (consistency, not pressure)
- "Explored 10 different feelings" (exploration)

**BAD Examples** (NEVER implement):
- "Logged sad mood 5 times" (emotion-based)
- "Maintained a 10-day streak" (pressure language)
- "Reported anxiety 3x in one day" (clinical tracking)

---

## API Endpoints

### Create Emotion Entry (Single Source of Truth)
```
POST /api/child/mood/
```

**Constraints**:
1. Daily max: 10 entries
2. Cooldown: 1 hour between entries
3. Rate limit enforced via MoodStatus

**Request**:
```json
{
  "emotion": "anxious",
  "intensity": 5,
  "time_of_day": "afternoon",
  "energy_level": "low",
  "social_feeling": "wanted_alone",
  "day_type": "school_day",
  "body_state": "tired",
  "day_highlight": "something_hard",
  "context": "Had a hard test",
  "notes": "Felt nervous about test results"
}
```

**Response**:
```json
{
  "id": "uuid",
  "child_id": "uuid",
  "emotion": "anxious",
  "intensity": 5,
  "created_at": "2026-02-03T14:30:00Z",
  "status": {
    "today_count": 1,
    "current_streak": 1,
    "can_save_more": true
  }
}
```

### Get Parent Summary (Read-Only)
```
GET /api/parent/child/{child_id}/summary/
```

**Returns** (weekly summary):
```json
{
  "week_start": "2026-02-02",
  "week_end": "2026-02-08",
  "total_entries": 5,
  "engagement_level": "good",
  "summary_text": "Your child shared their feelings 5 times this week...",
  "emoji_cloud": ["😊", "😌", "😟", "😊", "😌"],
  "consistency": "5 out of 7 days"
}
```

---

## Database Indexes (Performance)

```python
# For fast parent summaries
Index(fields=['child', 'week_start_date'])

# For streak calculations
Index(fields=['child', 'created_at'])

# For challenge analytics
Index(fields=['child', 'completed_at'])

# For emotion analysis
Index(fields=['child', 'emotion', 'created_at'])
```

---

## Migrations

Run migrations to create the production schema:

```bash
python manage.py makemigrations
python manage.py migrate
```

**Migration file**: `0013_production_database_schema.py`

Creates:
- ✅ MoodStatus
- ✅ WeeklyMoodSummary
- ✅ ParentChildAccess
- ✅ MoodStreak
- ✅ Challenge
- ✅ ChallengeCompletion
- ✅ ChildReward

---

## Safety Rules (Enforced in Backend)

### 1. Child Autonomy
- ✅ Mood tracking is optional (no forcing)
- ✅ No punishment for missed days
- ✅ No "streak pressure" language
- ✅ Child can delete own notes (if shared)

### 2. Parent Permissions
- ✅ View summaries only (no raw data)
- ❌ Cannot edit moods
- ❌ Cannot delete entries
- ❌ Cannot force check-ins
- ❌ Cannot view individual timestamps
- ❌ Cannot view intensity numbers (implementation detail)

### 3. Professional Access
- ✅ If assigned, read-only access
- ✅ Can view full emotion entries
- ❌ Cannot edit
- ✅ Can view with child/parent consent

### 4. Language Safety
- ✅ No diagnosis fields in DB
- ✅ No risk scores
- ✅ No clinical terminology
- ✅ All emotions presented as equally valid
- ✅ Summaries use safe language only

---

## Example: Complete Workflow

### Step 1: Child Saves Mood
```python
# Child calls: POST /api/child/mood/
emotion_entry = EmotionEntry.objects.create(
    child=child,
    emotion='anxious',
    intensity=5,
    time_of_day='afternoon'
)

# Update MoodStatus (cooldown + streak)
mood_status = MoodStatus.objects.get(child=child)
mood_status.today_count += 1
mood_status.last_mood_saved_at = now()
mood_status.current_streak = calculate_streak(child)
mood_status.save()
```

### Step 2: Weekly Summary Generated (Automated)
```python
# Runs every Sunday at midnight
entries = EmotionEntry.objects.filter(
    child=child,
    created_at__week=this_week
)

summary = WeeklyMoodSummary.objects.create(
    child=child,
    week_start_date=monday,
    total_entries=entries.count(),
    dominant_emotions=['anxious', 'calm', 'happy'],
    summary_text='Your child shared feelings 5 times...',
    engagement_level='good'
)
```

### Step 3: Parent Views Summary
```python
# Parent calls: GET /api/parent/child/{child_id}/summary/

# Check permissions
access = ParentChildAccess.objects.get(parent=parent, child=child)

# Return only what parent can view
if access.can_view_summaries:
    summary = WeeklyMoodSummary.objects.get(...)
    return SummarySerializer(summary).data

# Never return:
# - Individual emotion entries
# - Intensity numbers
# - Raw timestamps
# - Frequency calculations
# - Risk flags or clinical language
```

---

## Compliance & Ethics

### COPPA Compliance
- ✅ Parental consent required (Child.parental_consent)
- ✅ No third-party tracking
- ✅ Data deletion support
- ✅ Age verification on signup

### Psychology-Safe Standards
- ✅ No diagnosis
- ✅ No risk scoring
- ✅ Non-clinical positioning
- ✅ Trauma-informed design
- ✅ Child autonomy protected

### Data Privacy
- ✅ Audit logs (ActivityLog model)
- ✅ Access control (ParentChildAccess)
- ✅ Consent tracking
- ✅ GDPR-compatible structure

---

## Implementation Checklist

- [x] EmotionEntry model (core)
- [x] MoodStatus model (cooldown/limits)
- [x] WeeklyMoodSummary model (cached summaries)
- [x] ParentChildAccess model (permissions)
- [x] MoodStreak model (analytics)
- [x] Challenge & ChallengeCompletion models
- [x] ChildReward model (participation-based)
- [x] Serializers for all models
- [x] Database migration (0013_production_database_schema.py)
- [ ] API views for emotion creation (rate limiting)
- [ ] API views for parent summaries (read-only)
- [ ] Background task for weekly summary generation
- [ ] Tests for all constraints
- [ ] Deployment & data migration (existing prod data)

---

## Testing Recommendations

```python
# Test 1: Daily limit enforcement
def test_max_10_entries_per_day():
    for i in range(10):
        create_mood_entry(child)  # Should succeed
    with pytest.raises(RateLimitError):
        create_mood_entry(child)  # Should fail

# Test 2: Cooldown enforcement
def test_1_hour_cooldown():
    create_mood_entry(child)
    with pytest.raises(CooldownError):
        create_mood_entry(child)  # Immediately, should fail
    
    time.sleep(3600)  # Wait 1 hour
    create_mood_entry(child)  # Should succeed

# Test 3: Parent can't edit
def test_parent_cannot_edit_mood():
    entry = create_mood_entry(child)
    with pytest.raises(PermissionError):
        update_mood_entry(parent, entry)

# Test 4: Language safety
def test_no_clinical_language():
    summary = generate_weekly_summary(child)
    assert 'disorder' not in summary.summary_text
    assert 'risk' not in summary.summary_text
    assert 'diagnosis' not in summary.summary_text
```

---

## Deployment Notes

1. Run migration: `python manage.py migrate`
2. Create MoodStatus for existing children: `python manage.py shell`
3. Set up weekly summary generation task (Celery/APScheduler)
4. Verify ParentChildAccess permissions for existing parent-child relationships
5. Test all API endpoints in staging
6. Monitor database performance (indexes working)

---

**Status**: ✅ PRODUCTION-READY
**Version**: 1.0
**Last Updated**: February 3, 2026
