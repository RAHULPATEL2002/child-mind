# Quick Reference: Psychology-Safe Language Standards

## For Frontend Developers

### ✅ DO USE These Words

**Emotional Experience:**
- feeling, felt, emotion, experience
- moment, time, occasion
- shared, expressed, noticed

**Learning & Development:**
- learning, skill, habit, practice
- growing, developing, building
- discovering, exploring, noticing

**Support & Relationship:**
- support, help, care, listen
- understand, notice, validate
- safe, gentle, calm, peaceful

**Progress & Change:**
- progress, growth, change, development
- working on, practicing, learning
- trying, exploring, discovering

### ❌ DO NOT USE These Words

| Forbidden | Why | Alternative |
|-----------|-----|-------------|
| disorder | Diagnostic term | difference, pattern |
| condition | Clinical language | pattern, experience |
| diagnosis | Pathology language | understanding, insight |
| risk level | Alarm language | observation, note |
| abnormal | Judgmental | unique, different |
| negative behavior | Labels feelings | challenging moment |
| warning | Alarmist | note, observation |
| concerning | Clinical eval | interesting, notable |
| alarming | Dramatic | significant, important |
| crisis | Acute/emergency | difficult time, challenge |
| severe | Severity scale | significant, intense |
| problem | Pathology framing | opportunity to learn |
| deficit | Deficit thinking | area for growth |
| weakness | Fixed trait | strength to develop |
| psychiatric | Clinical domain | emotional wellness |
| symptom | Disease model | sign, signal |
| syndrome | Disease model | pattern, combination |

## Quick Audit Checklist

Before shipping a new component:

- [ ] No mood counts or percentages displayed to parents
- [ ] No individual mood entries visible in parent view
- [ ] No "risk level" or "alert" language
- [ ] All feelings presented as normal and okay
- [ ] Growth language used instead of pressure language
- [ ] No shame-based messaging ("no streak yet")
- [ ] Mood tracking framed as optional
- [ ] Parent tips avoid clinical terminology
- [ ] Clinical ethics disclaimer visible on page
- [ ] No quantification/comparison language

## Usage: Language Safety Utility

```javascript
// Import the validation utility
import { 
  validateLanguageSafety, 
  suggestSafeReplacement,
  auditComponentLanguage 
} from '../utils/languageSafety';

// Check a single string
const check = validateLanguageSafety("Your child has a disorder");
if (!check.isSafe) {
  console.warn("Forbidden words:", check.foundWords);
  // foundWords: ['disorder']
}

// Get alternative
const safe = suggestSafeReplacement('disorder');
// Returns: 'difference'

// Audit entire component
const violations = auditComponentLanguage('MyComponent', {
  title: "Your child has a disorder",
  message: "This is concerning",
  tip: "Let them practice their coping skills"
});

// violations returns:
[
  {
    component: 'MyComponent',
    forbiddenWord: 'disorder',
    suggestion: 'difference'
  },
  {
    component: 'MyComponent',
    forbiddenWord: 'concerning',
    suggestion: 'interesting'
  }
]
```

## Example Rewrites

### ❌ Bad (Problematic Language)
```jsx
<Alert>
  WARNING: Your child shows concerning symptoms of anxiety disorder.
  Risk level: HIGH. Immediate intervention recommended.
</Alert>
```

### ✅ Good (Psychology-Safe)
```jsx
<SupportMessage>
  Your child is learning to notice and express their feelings.
  This helps them develop emotional awareness. 
  If you have concerns, consider speaking with a qualified professional.
</SupportMessage>
```

---

### ❌ Bad (Pressure Language)
```jsx
<Card>
  Current Streak: 0 days
  <p>You missed today's mood check-in. Don't break your streak!</p>
</Card>
```

### ✅ Good (Growth Language)
```jsx
<Card>
  You've checked in 0 times this week
  <p>Would you like to share how you're feeling? 
     There's no pressure—you decide when to check in.</p>
</Card>
```

---

### ❌ Bad (Raw Data Display)
```jsx
<ParentDashboard>
  <MoodCounts>
    Happy: 2 | Sad: 1 | Angry: 3
  </MoodCounts>
  <Alert level="high">Risk flag: More sad/angry entries than expected</Alert>
</ParentDashboard>
```

### ✅ Good (Pattern-Based, Safe)
```jsx
<ParentDashboard>
  <WeeklyConsistency>
    Your child shared their feelings on 3 out of 7 days this week.
    This helps build emotional awareness.
  </WeeklyConsistency>
  <ParentTip>
    Asking "How did that feel?" helps them explore emotions.
  </ParentTip>
</ParentDashboard>
```

## Component Checklist

### When Creating a Parent-Facing Component:
- [ ] Show patterns, not raw data
- [ ] Use weekly/monthly views, not daily entries
- [ ] Normalize all engagement levels (0-7 all okay)
- [ ] Provide support tips for parents
- [ ] No quantification of moods
- [ ] No mood names or labels
- [ ] Support evidence-based, not clinical

### When Creating a Child-Facing Component:
- [ ] Frame mood tracking as optional
- [ ] Use growth language
- [ ] Normalize all feelings equally
- [ ] No streak pressure
- [ ] No shame for missed days
- [ ] Emphasize learning/habit building
- [ ] Validate all emotional experiences

## Common Mistakes to Avoid

### ❌ Mistake 1: Displaying Raw Mood Counts
```jsx
// WRONG
<div>Last 7 entries: Happy: 5, Sad: 2</div>

// RIGHT
<div>Your child shared feelings on 7 days this week</div>
```

### ❌ Mistake 2: Clinical Language
```jsx
// WRONG
<Alert>Risk of anxiety disorder detected</Alert>

// RIGHT
<Message>Your child is learning emotional awareness</Message>
```

### ❌ Mistake 3: Pressure Messaging
```jsx
// WRONG
<Button>Keep Your 5-Day Streak!</Button>

// RIGHT
<Button>Share How You're Feeling</Button>
```

### ❌ Mistake 4: Hierarchy of Feelings
```jsx
// WRONG
<div>
  <Positive>Happy: 5 entries</Positive>
  <Negative>Sad: 2 entries</Negative>
</div>

// RIGHT
<EmojiCloud>😊 😐 😢 😊 😄 😐 😊</EmojiCloud>
```

---

**Last Updated**: [Current Date]
**For Questions**: Review `PSYCHOLOGY_SAFE_IMPLEMENTATION.md` or contact ethics team
