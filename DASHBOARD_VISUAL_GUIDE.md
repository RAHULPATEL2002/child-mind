# ChildMind Enhanced Dashboard – Visual Layout Guide

## 📱 DASHBOARD STRUCTURE

### Mobile & Desktop View (Single Column)

```
┌─────────────────────────────────────────┐
│           Hi 👋 Welcome back!           │
│         [App Logo/Header]               │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│      📬 Weekly Mood Summary Popup       │
│    (Only shows on Fridays/Sundays)      │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│      🔔 Daily Streak Reminder           │
│  "Come log your mood to keep your       │
│   streak going!" [Log Mood]             │
└─────────────────────────────────────────┘
                    ↓

████████████████████████████████████████████
▌ SECTION 1: PRIMARY MOOD TRACKING        ▌
████████████████████████████████████████████

┌─────────────────────────────────────────┐
│    💙 Save Your Mood                    │
├─────────────────────────────────────────┤
│ Share how you're feeling today.         │
│ This helps build your weekly and        │
│ monthly well-being reports.             │
│                                         │
│ [How I Feel Today] or                   │
│ [Mood saved for now ✅] (if deferred)   │
│                                         │
│ ℹ️ Great job! Come back in ~1 hour      │
│    for your next mood check-in.         │
└─────────────────────────────────────────┘
                    ↓

████████████████████████████████████████████
▌ SECTION 2: LIGHTWEIGHT CHECK-IN         ▌
████████████████████████████████████████████

┌─────────────────────────────────────────┐
│    💙 Just checking in...               │
├─────────────────────────────────────────┤
│ How does today feel so far?             │
│                                         │
│  ┌──────┐  ┌──────┐  ┌──────┐          │
│  │  🙂  │  │  😐  │  │  🙁  │          │
│  │ Okay │  │ Not  │  │ Not  │          │
│  │      │  │ sure │  │great │          │
│  └──────┘  └──────┘  └──────┘          │
│                                         │
│         [Got it 👍]  (if selected)      │
│                                         │
│ ✅ Thanks for checking in!              │
│    (After submission)                   │
└─────────────────────────────────────────┘
                    ↓

████████████████████████████████████████████
▌ SECTION 3: EMOTIONAL AWARENESS          ▌
████████████████████████████████████████████

┌─────────────────────────────────────────┐
│    💡 Today's Helper Tip                │
├─────────────────────────────────────────┤
│  🫁 Breathing Break                     │
│  Take 3 slow breaths before reacting.   │
│  It helps your brain think clearly.     │
│                                         │
│  [Changes daily, no action needed]      │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│ 🌈 Feelings You've Been Feeling Lately  │
├─────────────────────────────────────────┤
│ These are feelings you've shared        │
│ recently.                               │
│                                         │
│ 😊😊😢😰😢😌😊😰😢😊                        │
│ 😐😢😊😰😔😊🤔😰😊😢                        │
│                                         │
│ 💭 No right or wrong feelings —         │
│    all are welcome here.                │
│                                         │
│ [Hidden if <3 entries]                  │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  🌱 You're Learning Skills              │
├─────────────────────────────────────────┤
│         Getting started                 │
│                                         │
│ You're noticing your feelings! 3 days   │
│ of awareness.                           │
│                                         │
│ ████████░░░░░░░░░░░░░░░░░ 30%          │
│                                         │
│ 💚 Every check-in is progress.          │
│    You're doing great!                  │
│                                         │
│ ✅ You checked in today. Amazing!       │
└─────────────────────────────────────────┘
                    ↓

████████████████████████████████████████████
▌ SECTION 4: ACTIVITIES & ENGAGEMENT      ▌
████████████████████████████████████████████

┌─────────────────────────────────────────┐
│    🎯 Daily Challenge                   │
├─────────────────────────────────────────┤
│ [DailyChallenge component content]      │
│ (Original functionality preserved)      │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│    🌳 My Progress                       │
├─────────────────────────────────────────┤
│ [ProgressTracker component content]     │
│ (Original functionality preserved)      │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│    🎮 Play Therapy                      │
├─────────────────────────────────────────┤
│ Explore games and activities to help    │
│ you feel better.                        │
│                                         │
│                    [Explore Games]      │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│    🏆 My Rewards                        │
├─────────────────────────────────────────┤
│ [Avatar] Your badges: 5 earned          │
│ 🎨                                      │
│                                         │
│                    [View Badges]        │
│                                         │
│ [Optional: Badge wall if shown]         │
└─────────────────────────────────────────┘
                    ↓

████████████████████████████████████████████
▌ SECTION 5: EMOTIONAL SAFETY              ▌
████████████████████████████████████████████

┌─────────────────────────────────────────┐
│                                         │
│              💙                         │
│  This is a safe space.                  │
│  There are no right or wrong            │
│  feelings here.                         │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🎨 COLOR PALETTE

### By Section

| Section | Color | Hex | Use |
|---------|-------|-----|-----|
| Save Your Mood | Light Blue | #dbeafe | Primary action |
| Micro Check-In | Light Gray | #f8fafc | Optional/subtle |
| Helper Tip | Warm Yellow | #fef3c7 | Educational/gentle |
| Feelings Summary | Light Purple | #f3e8ff | Reflective |
| Growth Progress | Light Green | #f0fdf4 | Positive/achievement |
| Safe Space | Calm Blue | #dbeafe | Trust/safety |

---

## 📏 SPACING REFERENCE

```
┌───────────────────────────────────┐
│  Header (margin: 18px bottom)     │
├─────────────────────────────────── Margin: 18px
│  Card 1                           │ Padding: 16px
├─────────────────────────────────── Margin: 18px
│  Card 2                           │ Padding: 16px
├─────────────────────────────────── Margin: 18px
│  Card 3                           │ Padding: 16px
├─────────────────────────────────── Margin: 18px
│  Card 4                           │ Padding: 16px
├───────────────────────────────────
│                                   │ Margin: 32px top
│  Safe Space Reminder              │ Margin: 24px bottom
└───────────────────────────────────┘
```

---

## 🔤 TYPOGRAPHY

### Font Sizes & Weights

```
Hi 👋 Welcome back!
└─ 28px, font-weight 700, #0f172a

💙 Save Your Mood
└─ 16px, font-weight 600 (card title)

Share how you're feeling today...
└─ 15px, color: #111827 (body text)

[How I Feel Today]
└─ 16px, font-weight 500 (button)

Great job! Come back in ~1 hour...
└─ 12px, color: #64748b, italic (helper text)
```

---

## 📱 RESPONSIVE BREAKPOINTS

### Mobile First (< 768px)
```
Single column
Font: 14–16px body
Touch targets: 44px minimum
Padding: 12–16px
No horizontal scroll
```

### Tablet (768px – 1024px)
```
Single column
Font: 15–16px body
Touch targets: 48px
Padding: 16–18px
Responsive spacing
```

### Desktop (> 1024px)
```
Single column (full width)
Font: 15–16px body
Touch targets: 44–48px
Padding: 16–18px
Optimal reading width
```

---

## 🎯 USER FLOWS

### 1️⃣ Complete Micro Check-In

```
Dashboard Loads
    ↓
User sees "Just checking in... 💙"
    ↓
Clicks one emoji (🙂 / 😐 / 🙁)
    ↓
Button becomes highlighted (#eff6ff bg)
    ↓
[Got it 👍] button appears
    ↓
User clicks button
    ↓
Loading: "⏳ Saving..."
    ↓
API POST to /api/emotion-entries/
    ↓
Success response
    ↓
Card shows "✅ Thanks for checking in!"
    ↓
2 seconds later: card resets
```

### 2️⃣ View Daily Helper Tip

```
Dashboard Loads
    ↓
Today's date: Feb 3, 2026
    ↓
Day of year calculated: 34
    ↓
Tip index: 34 % 10 = 4 (5th tip)
    ↓
Displays: 💬 "Talk It Out"
    ↓
Next day (Feb 4): Day of year = 35
    ↓
Tip index: 35 % 10 = 5 (6th tip)
    ↓
Shows different tip automatically
```

### 3️⃣ View Feelings Summary

```
Dashboard Loads
    ↓
Fetches last 14 mood entries
    ↓
If count < 3:
    → Component hidden
    → No emoji cloud shown
    ↓
If count ≥ 3:
    → Emoji cloud displayed
    → Emotions vary in size by intensity
    → No numbers shown
    → Footer: "No right or wrong feelings"
```

### 4️⃣ Check Growth Progress

```
Dashboard Loads
    ↓
Fetches mood summary
    ↓
Reads streak_count value
    ↓
0 days → 🌱 "Getting started" (10% bar)
    ↓
5 days → 🌿 "Building habits" (50% bar)
    ↓
25 days → 🌳 "Growing strong" (100% bar)
    ↓
If today_logged:
    → Shows "✅ You checked in today. Amazing!"
```

---

## 🎨 EMOJI REFERENCE

### New Features
- 💙 Micro check-in (safety, care)
- 💡 Helper tip (lightbulb, ideas)
- 🌈 Feelings summary (spectrum, diversity)
- 🌱 Growth progress (seedling, growth)
- 🙂 Check-in good (okay)
- 😐 Check-in neutral (uncertain)
- 🙁 Check-in concerned (struggling)

### Stages
- 🌱 Getting started
- 🌿 Building habits
- 🌳 Growing strong

### Activities (Original, Preserved)
- 🎯 Daily challenge
- 🌳 Progress
- 🎮 Play therapy
- 🏆 Rewards
- 🎨 Avatar

---

## ⚙️ COMPONENT PROPS

### MicroCheckIn
```javascript
<MicroCheckIn 
  onCheckIn={(value) => console.log(value)} 
  // value: 'okay' | 'not_sure' | 'not_great'
/>
```

### HelperTip
```javascript
<HelperTip />
// No props needed
// Deterministic daily rotation
```

### FeelingsSummary
```javascript
<FeelingsSummary />
// Fetches recent moods automatically
// Hidden if < 3 entries
```

### GrowthProgress
```javascript
<GrowthProgress />
// Fetches streak summary automatically
// Updates on load
```

### SafeSpaceReminder
```javascript
<SafeSpaceReminder />
// No props needed
// Static footer content
```

---

## 📊 STATE MANAGEMENT

### MicroCheckIn State
```javascript
const [selected, setSelected] = useState(null)
// Selected emoji: 'okay' | 'not_sure' | 'not_great' | null

const [submitted, setSubmitted] = useState(false)
// After submit, shows success message

const [loading, setLoading] = useState(false)
// During API call
```

### FeelingsSummary State
```javascript
const [emotions, setEmotions] = useState([])
// Last 14 emotion entries

const [loading, setLoading] = useState(true)
// Initial fetch state
```

### GrowthProgress State
```javascript
const [data, setData] = useState({
  streak_count: 0,
  total_entries: 0,
  today_logged: false,
})

const [loading, setLoading] = useState(true)
// Initial fetch state
```

---

## ✨ DESIGN PRINCIPLES APPLIED

### 1. Child Psychology
✅ Growth language (not shame)  
✅ Emotional safety messaging  
✅ Optional, not required  
✅ Positive reinforcement  

### 2. UX Clarity
✅ Single column layout  
✅ Clear hierarchy  
✅ Ample whitespace  
✅ Readable fonts (14–16px)  

### 3. Visual Consistency
✅ Soft rounded corners (12–16px)  
✅ Consistent padding (12–18px)  
✅ Calming color palette  
✅ Emoji-based design  

### 4. Accessibility
✅ Touch targets ≥44px  
✅ Color contrast WCAG AA  
✅ Semantic HTML  
✅ ARIA labels where needed  

---

## 🎭 BEFORE & AFTER

### BEFORE (Original)
```
Header
  ↓
Popup + Banner
  ↓
Save Your Mood
  ↓
Daily Challenge (Card)
  ↓
My Progress
  ↓
Play Therapy
  ↓
My Rewards
  ↓
Grid: [Challenge] [Progress Tree] [Games]
  ↓
(No emotional safety)
```

### AFTER (Enhanced)
```
Header
  ↓
Popup + Banner
  ↓
SECTION 1: Save Your Mood ✓
SECTION 2: Micro Check-In ✨ NEW
SECTION 3: Helper Tip ✨ NEW
SECTION 3: Feelings Summary ✨ NEW
SECTION 3: Growth Progress ✨ NEW
SECTION 4: Daily Challenge (single) ✓
SECTION 4: My Progress ✓
SECTION 4: Play Therapy ✓
SECTION 4: My Rewards ✓
SECTION 5: Safe Space Reminder ✨ NEW
```

---

**Design Ready for Production** ✅  
**Last Updated:** February 3, 2026
