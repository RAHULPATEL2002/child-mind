# Backend Architecture & Data Flow Diagrams

## 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       ChildMind System                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│   CHILD APP          │
│ (React Frontend)     │
│                      │
│ ├─ Dashboard         │
│ ├─ Mood Check-in     │
│ ├─ Games             │
│ └─ Challenges        │
└──────────┬───────────┘
           │
           │ API Requests
           ↓
┌──────────────────────────────────────────────────────────────────┐
│         DJANGO BACKEND - Single Source of Truth                 │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  /child/mood/ Endpoint (ONLY place emotions saved)       │  │
│  │  ├─ Rate Limit Check (MoodService)                       │  │
│  │  ├─ Cooldown Check (1 hour)                              │  │
│  │  ├─ Daily Limit Check (max 10)                           │  │
│  │  └─ Create EmotionEntry                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
│           ↓ Updates                                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  MoodStatus (Real-time Tracking)                          │  │
│  │  ├─ today_count (incremented)                             │  │
│  │  ├─ last_mood_saved_at (for cooldown)                     │  │
│  │  ├─ current_streak (recalculated)                         │  │
│  │  └─ longest_streak (historical)                           │  │
│  └──────────────────────────────────────────────────────────┘  │
│           ↓ Aggregated (Weekly)                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  WeeklyMoodSummary (Psychology-Safe Cache)               │  │
│  │  ├─ total_entries (0-7 this week)                         │  │
│  │  ├─ engagement_level (low/medium/good)                    │  │
│  │  ├─ dominant_emotions (emoji cloud)                       │  │
│  │  └─ summary_text (safe language)                          │  │
│  │  ★ NO individual entries stored                           │  │
│  │  ★ NO raw data exposed                                    │  │
│  │  ★ NO clinical language used                              │  │
│  └──────────────────────────────────────────────────────────┘  │
│           ↓ Shared With (If permissions allow)                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  /api/parent/summaries/ Endpoint (Read-Only)             │  │
│  │  ├─ Check ParentChildAccess permissions                   │  │
│  │  ├─ Return weekly summary only                            │  │
│  │  ├─ Never return raw entries                              │  │
│  │  └─ Apply view filters based on permissions               │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
           ↑
           │ API Requests (Parent App)
           │
┌──────────────────────┐
│   PARENT APP         │
│ (React Frontend)     │
│                      │
│ ├─ Child Dashboard   │
│ ├─ Weekly Summary    │
│ ├─ Emoji Patterns    │
│ └─ Consistency View  │
└──────────────────────┘
```

---

## 2. Emotion Entry Data Flow

```
┌─────────────────────────────────────────┐
│  CHILD INITIATES MOOD CHECK-IN          │
│  (Clicks MicroCheckIn or Full Entry)    │
└──────────────┬──────────────────────────┘
               │
               ↓
┌─────────────────────────────────────────┐
│  FRONTEND: MicroCheckIn.jsx OR          │
│            QuickCheckIn.jsx             │
│  ├─ User selects emotion                │
│  ├─ Optional quick-track data           │
│  └─ Calls emotionApi.saveQuickCheckIn() │
└──────────────┬──────────────────────────┘
               │
               ↓
┌─────────────────────────────────────────┐
│  API CALL: POST /api/child/mood/        │
│  Headers: Authorization, Content-Type   │
│  Body: {                                │
│    emotion: "anxious",                  │
│    intensity: 5,                        │
│    time_of_day: "afternoon",            │
│    energy_level: "low",                 │
│    ...                                  │
│  }                                      │
└──────────────┬──────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  BACKEND: EmotionEntryViewSet            │
│  ├─ Authenticate user                   │
│  └─ Call MoodService.save_mood()         │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  MOODSERVICE: Rate Limiting Logic        │
│  ├─ Get MoodStatus for child             │
│  ├─ Check: today_count < 10?             │
│  │   └─ If no, raise RateLimitError      │
│  ├─ Check: now - last_saved > 1 hour?    │
│  │   └─ If no, raise CooldownError       │
│  └─ If passes, continue                  │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  DATABASE: Create EmotionEntry           │
│  ├─ INSERT emotion_entries (...)         │
│  │  ├─ id: uuid                          │
│  │  ├─ child_id: <child.id>              │
│  │  ├─ emotion: "anxious"                │
│  │  ├─ intensity: 5                      │
│  │  ├─ energy_level: "low"               │
│  │  └─ created_at: NOW                   │
│  └─ Success!                             │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  MOODSERVICE: Update MoodStatus          │
│  ├─ Increment today_count                │
│  ├─ Update last_mood_saved_at = NOW      │
│  ├─ Recalculate current_streak           │
│  │  └─ Check consecutive days with ≥1    │
│  ├─ Update longest_streak if needed      │
│  └─ SAVE MoodStatus                      │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  RESPONSE to Child App                   │
│  ├─ status: 201 Created                  │
│  ├─ entry: {                             │
│  │   id, emotion, intensity, ...         │
│  │ }                                     │
│  ├─ status: {                            │
│  │   today_count: 1,                     │
│  │   current_streak: 5,                  │
│  │   can_save_more: true                 │
│  │ }                                     │
│  └─ message: "Mood saved! 💙"            │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  FRONTEND: Update Dashboard              │
│  ├─ Show success feedback                │
│  ├─ Update GrowthProgress component      │
│  ├─ Refresh FeelingsSummary (emoji cloud)│
│  └─ Update local state                   │
└──────────────────────────────────────────┘
```

---

## 3. Weekly Summary Generation Flow

```
┌──────────────────────────────────┐
│  CELERY BEAT: Sunday 00:30 UTC   │
│  Triggers: generate_weekly_       │
│            summaries task        │
└──────────────┬───────────────────┘
               │
               ↓
┌──────────────────────────────────┐
│  SUMMARYSERVICE:                 │
│  generate_all_weekly_summaries()  │
│  ├─ For each Child:              │
│  │  └─ generate_summary(child)   │
│  └─ Return results               │
└──────────────┬───────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  FOR THIS CHILD:                         │
│  ├─ Get week_start = Monday              │
│  ├─ Get week_end = Sunday                │
│  └─ Query EmotionEntry:                  │
│     WHERE child_id = X                   │
│     AND created_at BETWEEN               │
│         week_start AND week_end          │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  AGGREGATE DATA:                         │
│  ├─ total_entries = COUNT(entries)       │
│  ├─ engagement_level = classify(count)   │
│  │  ├─ count 0-2 → 'low'                 │
│  │  ├─ count 3-4 → 'medium'              │
│  │  └─ count 5-7 → 'good'                │
│  ├─ dominant_emotions = UNIQUE(emotions) │
│  │  └─ e.g., ["anxious","calm","happy"]  │
│  └─ summary_text = SELECT_SAFE_MESSAGE   │
│     └─ Uses template based on engagement │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  DATABASE: Create/Update                 │
│  WeeklyMoodSummary                       │
│  ├─ INSERT OR UPDATE:                    │
│  │  ├─ child_id: X                       │
│  │  ├─ week_start_date: "2026-02-02"    │
│  │  ├─ week_end_date: "2026-02-08"      │
│  │  ├─ total_entries: 5                  │
│  │  ├─ engagement_level: "good"          │
│  │  ├─ dominant_emotions: [...]          │
│  │  ├─ summary_text: "Your child..."     │
│  │  ├─ is_shared_with_parent: true       │
│  │  └─ generated_at: NOW                 │
│  └─ Success!                             │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  RESULT: Weekly Summary Ready            │
│  ├─ Parent can now view via API          │
│  ├─ Data is psychology-safe              │
│  ├─ No raw emotion entries exposed       │
│  ├─ No clinical language used            │
│  └─ Only patterns and engagement level   │
└──────────────────────────────────────────┘
```

---

## 4. Parent Summary View Flow

```
┌──────────────────────────────┐
│  PARENT CLICKS ON CHILD CARD │
│  (In Parent Dashboard)       │
└──────────────┬───────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  FRONTEND: ParentDashboard.jsx           │
│  ├─ Renders ChildEmotionalWellBeing      │
│  ├─ Renders EmotionalBalanceWeekly       │
│  ├─ Calls API:                           │
│  │  GET /api/parent/child/{child_id}/    │
│  │      summary/                         │
│  └─ Headers: Authorization               │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  BACKEND: ParentSummaryViewSet           │
│  ├─ Authenticate parent                  │
│  ├─ Verify: child_id in request          │
│  └─ Call: check_access(parent, child)    │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  PERMISSION CHECK:                       │
│  ├─ Query ParentChildAccess              │
│  │  WHERE parent_id = X                  │
│  │  AND child_id = Y                     │
│  ├─ Verify permissions:                  │
│  │  ├─ can_view_summaries = true?        │
│  │  ├─ can_view_emoji_patterns = true?   │
│  │  ├─ can_view_consistency = true?      │
│  │  └─ can_view_child_notes = true?      │
│  └─ If all denied → 403 Forbidden        │
└──────────────┬───────────────────────────┘
               │
               ↓ (If permissions OK)
┌──────────────────────────────────────────┐
│  FETCH DATA:                             │
│  ├─ Query WeeklyMoodSummary:             │
│  │  WHERE child_id = Y                   │
│  │  AND week_start_date = THIS_WEEK      │
│  └─ Get summary object                   │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  FILTER RESPONSE:                        │
│  ├─ Always include:                      │
│  │  ├─ summary_text (psychology-safe)    │
│  │  ├─ engagement_level (low/med/good)   │
│  │  └─ total_entries (count only)        │
│  ├─ If can_view_emoji_patterns:          │
│  │  └─ Include: dominant_emotions        │
│  ├─ If can_view_consistency:             │
│  │  └─ Include: X out of 7 days text     │
│  ├─ If can_view_child_notes:             │
│  │  └─ Include: notes (if child shared)  │
│  └─ NEVER include:                       │
│     ├─ Individual mood entries           │
│     ├─ Timestamps                        │
│     ├─ Intensity numbers                 │
│     ├─ Mood frequencies (raw counts)     │
│     └─ Clinical terminology              │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  RESPONSE TO PARENT APP:                 │
│  {                                       │
│    "summary_text": "Your child shared    │
│      their feelings 5 times...",         │
│    "engagement_level": "good",           │
│    "total_entries": 5,                   │
│    "dominant_emotions": ["calm","happy"],│
│    "consistency": "5 out of 7 days",     │
│    "is_shared_with_parent": true         │
│  }                                       │
└──────────────┬───────────────────────────┘
               │
               ↓
┌──────────────────────────────────────────┐
│  FRONTEND: Render Results                │
│  ├─ Show summary_text (main message)     │
│  ├─ Show engagement_level badge          │
│  ├─ Show consistency (X/7 days)          │
│  ├─ Show emoji cloud (visual)            │
│  └─ NO raw data or clinical language     │
└──────────────────────────────────────────┘
```

---

## 5. Rate Limiting & Cooldown Timeline

```
Timeline: Child Saving Moods with Rate Limiting Active

Time        Action                          MoodStatus State
────        ──────                          ────────────────
00:00       Morning - New Day                today_count: 0
            
00:05       Child saves mood #1             today_count: 1
            Check passes:                   last_saved: 00:05
            ✓ 1 < 10 daily limit            streak: 1
            ✓ First of day (no cooldown)

00:30       Child tries to save mood #2     BLOCKED! 
            Check fails:                    Reason: Only 25 min
            ✗ 00:30 - 00:05 = 25 min       since last
            ✗ < 60 min cooldown             Error message:
                                            "Wait 35 minutes"

01:05       Child saves mood #2             today_count: 2
            Check passes:                   last_saved: 01:05
            ✓ 2 < 10 daily limit            streak: 1 (same day)
            ✓ 01:05 - 00:05 = 60 min ✓      

02:30       Child saves mood #3             today_count: 3
            Check passes                    last_saved: 02:30
            ✓ Cooldown OK                   

...repeat pattern...

18:30       Child saves mood #9             today_count: 9
            Check passes                    

19:00       Child saves mood #10            today_count: 10
            Check passes                    (at limit)
            ✓ Exactly 10                    

19:30       Child tries to save mood #11    BLOCKED!
            Check fails:                    Reason: Daily max
            ✗ 10 >= 10 limit                (10/10)
                                            Error: "Max 10/day"

MIDNIGHT    Day resets (00:00)              today_count: RESET to 0
            Streak logic:                   last_entry_date: updated
            ├─ Had entry yesterday? YES     current_streak: 2
            ├─ Had entry today?   YES       (consecutive days)
            └─ Increment streak             longest_streak: 2

00:05       Child saves mood #1 (Day 2)     today_count: 1
            Check passes                    last_saved: 00:05
            ✓ New day, counter reset        streak: 2 (ongoing)
```

---

## 6. Rate Limiting Algorithm (Pseudo-code)

```python
FUNCTION can_save_mood(child):
    status = MoodStatus.get(child)
    now = CURRENT_TIME
    
    # ─────────────────────────────────────
    # RULE 1: Daily Limit (Max 10/day)
    # ─────────────────────────────────────
    today = now.DATE()
    
    if not (status.last_entry_date == today):
        # It's a new day, reset counter
        status.today_count = 0
    
    if status.today_count >= 10:
        RETURN (FALSE, "Maximum 10 entries per day. Come back tomorrow!")
    
    # ─────────────────────────────────────
    # RULE 2: Cooldown (1 hour between)
    # ─────────────────────────────────────
    if status.last_mood_saved_at is NOT NULL:
        time_since_last = now - status.last_mood_saved_at
        
        if time_since_last < 60 MINUTES:
            remaining = 60 - time_since_last.MINUTES()
            RETURN (FALSE, "Please wait {remaining} more minutes")
    
    # ─────────────────────────────────────
    # PASSED ALL CHECKS
    # ─────────────────────────────────────
    RETURN (TRUE, NULL)


FUNCTION save_mood(child, emotion_data):
    can_save, error = can_save_mood(child)
    
    if NOT can_save:
        RAISE RateLimitError(error)
    
    # ─────────────────────────────────────
    # CREATE EMOTION ENTRY
    # ─────────────────────────────────────
    entry = EmotionEntry.CREATE(
        child_id: child.id,
        emotion: emotion_data['emotion'],
        intensity: emotion_data['intensity'],
        ...
    )
    
    # ─────────────────────────────────────
    # UPDATE MOODSTATUS
    # ─────────────────────────────────────
    status = MoodStatus.get(child)
    
    # Increment today's count
    today = CURRENT_TIME.DATE()
    today_count = EmotionEntry.COUNT(
        WHERE child_id = child.id
        AND created_at.DATE() = today
    )
    status.today_count = today_count
    
    # Update last saved time
    status.last_mood_saved_at = CURRENT_TIME
    
    # Update streak
    status.current_streak = CALCULATE_STREAK(child)
    status.last_entry_date = today
    
    # Update longest
    if status.current_streak > status.longest_streak:
        status.longest_streak = status.current_streak
    
    status.SAVE()
    
    RETURN entry
```

---

## 7. Streak Calculation Logic

```
Streak Calculation Example:

Date        Entry   Today_Entry   Streak Calc
────        ─────   ───────────   ───────────
Feb 1       ✓       1             Start: 1
Feb 2       ✓       1             1+1 = 2
Feb 3       ✓       1             2+1 = 3
Feb 4       ✗       0             RESET: 0
Feb 5       ✗       0             Still: 0
Feb 6       ✓       1             Fresh start: 1
Feb 7       ✓       1             1+1 = 2
Feb 8       ✓       1             2+1 = 3
Feb 9       ✓       1             3+1 = 4
(Today)

Result: Current Streak = 4 days
        Longest Streak = 3 days (from Feb 1-3)


ALGORITHM:
────────

today = CURRENT_DATE
streak = 0
check_date = today

WHILE TRUE:
    entries_count = EmotionEntry.COUNT(
        WHERE child_id = X
        AND created_at.DATE() = check_date
    )
    
    if entries_count >= 1:
        streak += 1
        check_date = check_date - 1 DAY
    else:
        BREAK  # Streak broken
        
RETURN streak
```

---

## 8. Permission Model Visualization

```
┌──────────────────────────────────────────────────────┐
│  PARENTCHILDACCESS TABLE                             │
│  ┌────────────────────────────────────────────────┐  │
│  │ parent_id | child_id | can_view_* | Allowed   │  │
│  ├────────────────────────────────────────────────┤  │
│  │ P1        | C1      | ALL TRUE  | ✓ ALL      │  │
│  │ P1        | C2      | FALSE...  | ✓ NONE     │  │
│  │ P2        | C3      | MIXED     | ✓ PARTIAL  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘

What Parents CAN View (if permission=true):
┌──────────────────────────────────────────┐
│ ✓ can_view_summaries                     │
│   └─ Weekly summary text (safe language) │
│ ✓ can_view_emoji_patterns                │
│   └─ Emoji cloud (no quantification)     │
│ ✓ can_view_consistency                   │
│   └─ "X out of 7 days" (no raw count)    │
│ ✓ can_view_child_notes                   │
│   └─ Child's written notes (if shared)   │
└──────────────────────────────────────────┘

What Parents CANNOT View (ever):
┌──────────────────────────────────────────┐
│ ✗ Individual emotion entries             │
│ ✗ Timestamps of entries                  │
│ ✗ Emotion intensity numbers              │
│ ✗ Mood frequency counts                  │
│ ✗ Risk scores or flags                   │
│ ✗ Clinical interpretation                │
│ ✗ Can never EDIT moods                   │
│ ✗ Can never DELETE entries               │
│ ✗ Can never FORCE check-ins              │
└──────────────────────────────────────────┘
```

---

## 9. Data Isolation by Role

```
┌─────────────────────────────────────────────────────────┐
│ WHAT EACH ROLE CAN ACCESS                              │
└─────────────────────────────────────────────────────────┘

CHILD (role='child'):
  READ:  Own EmotionEntry, own MoodStatus, own summaries
  WRITE: Own EmotionEntry (via /child/mood/ only)
  UPDATE: Own notes (optional)
  DELETE: Own notes
  ★ CANNOT: Edit/delete emotions, view parent data

PARENT (role='parent'):
  READ:  Children's WeeklyMoodSummary, emoji clouds,
         consistency metrics (based on ParentChildAccess)
  WRITE: --
  UPDATE: --
  DELETE: --
  ★ CANNOT: View raw entries, edit moods, force tracking

PROFESSIONAL (role='professional'):
  READ:  Full EmotionEntry (if assigned + consent)
  WRITE: --
  UPDATE: --
  DELETE: --
  ★ CANNOT: Create entries, edit, or force child tracking
  ★ REQUIRES: Explicit child/parent consent

EDUCATOR (role='educator'):
  READ:  Only aggregate class-level analytics
  WRITE: --
  UPDATE: --
  DELETE: --
  ★ CANNOT: View individual child data

ADMIN (role='admin'):
  READ:  All data (with audit logging)
  WRITE: User management only
  UPDATE: System configuration
  DELETE: With approval
  ★ AUDIT: All admin actions logged
```

---

## 10. Error Handling Flow

```
┌─────────────────────────────────────────────────┐
│ ERROR SCENARIOS & RESPONSES                     │
└─────────────────────────────────────────────────┘

SCENARIO 1: Child hits daily limit
┌────────────────────────────────────────┐
│ POST /api/child/mood/                  │
│ (11th attempt in one day)              │
├────────────────────────────────────────┤
│ MoodService.can_save_mood() → FALSE    │
│ Reason: today_count (10) >= 10         │
├────────────────────────────────────────┤
│ Response: 429 Too Many Requests        │
│ {                                      │
│   "error": "Maximum 10 entries per     │
│   day. Come back tomorrow! 🌙"         │
│ }                                      │
└────────────────────────────────────────┘

SCENARIO 2: Child violates cooldown
┌────────────────────────────────────────┐
│ POST /api/child/mood/                  │
│ (Within 1 hour of previous entry)      │
├────────────────────────────────────────┤
│ MoodService.can_save_mood() → FALSE    │
│ Reason: 25 min < 60 min cooldown       │
├────────────────────────────────────────┤
│ Response: 429 Too Many Requests        │
│ {                                      │
│   "error": "Please wait 35 more        │
│   minutes before saving again ⏰"      │
│ }                                      │
└────────────────────────────────────────┘

SCENARIO 3: Parent tries to edit mood
┌────────────────────────────────────────┐
│ PUT /api/child/mood/{id}/               │
│ (Parent's authentication token)        │
├────────────────────────────────────────┤
│ Permission check: IsChildOwner         │
│ Result: Parent ≠ Child owner           │
├────────────────────────────────────────┤
│ Response: 403 Forbidden                │
│ {                                      │
│   "error": "Only children can edit     │
│   their own emotions"                  │
│ }                                      │
└────────────────────────────────────────┘

SCENARIO 4: Parent denied view access
┌────────────────────────────────────────┐
│ GET /api/parent/child/{id}/summary/    │
│ (ParentChildAccess.can_view_summaries  │
│  = False)                              │
├────────────────────────────────────────┤
│ Permission check: ParentChildAccess    │
│ Result: Access denied                  │
├────────────────────────────────────────┤
│ Response: 403 Forbidden                │
│ {                                      │
│   "error": "Access denied for this     │
│   child's data"                        │
│ }                                      │
└────────────────────────────────────────┘

SCENARIO 5: Child not found
┌────────────────────────────────────────┐
│ POST /api/child/mood/                  │
│ (User is parent, not child)            │
├────────────────────────────────────────┤
│ MoodService lookup: Child              │
│ Result: DoesNotExist                   │
├────────────────────────────────────────┤
│ Response: 404 Not Found                │
│ {                                      │
│   "error": "Child profile not found"   │
│ }                                      │
└────────────────────────────────────────┘
```

---

**Status**: ✅ Complete Architecture Documentation
**Last Updated**: February 3, 2026
