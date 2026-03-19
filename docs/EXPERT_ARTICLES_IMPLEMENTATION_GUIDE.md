# Expert Articles System - Implementation Guide

## Overview

The Expert Articles System enables professionals and verified parents to create psychology-safe, educational content for children and families. This system prioritizes clinical ethics, trauma-informed language, and COPPA compliance.

**Status:** Production-ready

## Database Schema

### ExpertArticle Model

```python
class ExpertArticle(models.Model):
    # Unique identifiers
    id = UUIDField (primary key)
    slug = SlugField (unique=True, auto-generated from title)
    
    # Content
    title = CharField (max_length=255)
    summary = TextField (educational summary)
    content = TextField (full article body)
    tags = CharField (comma-separated tags)
    
    # Author metadata
    author = ForeignKey(User) (allows PROFESSIONAL and PARENT roles)
    author_role = CharField (snapshot of role at creation time)
    author_name = CharField (display name for safety)
    
    # Publication
    is_published = BooleanField (default=False)
    published_at = DateTimeField (null, set when published)
    views_count = IntegerField (incremented by frontend)
    
    # Timestamps
    created_at = DateTimeField (auto_now_add=True)
    updated_at = DateTimeField (auto_now=True)
```

### Key Features

- **Role-Based Creation:** Professionals can create articles; parents can submit drafts for review
- **Content Safety:** Validates against forbidden medical terminology
- **View Tracking:** Non-intrusive view counter for analytics
- **Author Snapshot:** Preserves author info even if user account is deleted
- **Unique Slug:** Auto-generated URL-friendly identifier from title

## API Endpoints

### Public Endpoints (No Auth Required)

```
GET /api/articles/
- List all published articles
- Filters: author_role, is_published
- Search: title, summary, tags
- Ordering: -published_at, -created_at

GET /api/articles/{slug}/
- Retrieve single published article by slug
- Increments views counter
```

### Authenticated Endpoints

```
POST /api/articles/
- Create new article
- Authors: PROFESSIONAL, PARENT
- Professionals: Published immediately
- Parents: Draft (pending admin review)
- Response: Created article object with ID

PATCH /api/articles/{id}/
- Edit own articles
- Only author or admin can edit
- Returns: Updated article object

DELETE /api/articles/{id}/
- Delete own articles
- Only author or admin can delete

POST /api/articles/{slug}/publish/
- Admin endpoint: Publish draft article
- Only accessible to admin users

POST /api/articles/{slug}/unpublish/
- Admin endpoint: Unpublish article
- Only accessible to admin users

POST /api/articles/{slug}/increment_views/
- Increment views counter
- Non-intrusive analytics endpoint
```

## Frontend Components

### 1. ArticlesPage.js (List View)

**Purpose:** Display all published articles in searchable, filterable grid

**Features:**
- Grid layout with responsive cards
- Search by title, summary, tags
- Filter by author role (Professional/Parent)
- Psychology-safe disclaimer banner
- "Write an Article" button for authorized users
- View count and read more CTA on each card

**User Experience:**
```
┌─────────────────────────────────────────────┐
│ Expert Articles & Resources                 │
│ Psychology-safe educational content         │
│ ⓘ Educational Content Only disclaimer       │
├─────────────────────────────────────────────┤
│ [✍️ Write an Article]                       │
│ "Your articles will be published immediately"
├─────────────────────────────────────────────┤
│ 🔍 Search articles  | Filter: [All Authors] │
├─────────────────────────────────────────────┤
│ ┌─────────┐  ┌─────────┐  ┌─────────┐     │
│ │ Article │  │ Article │  │ Article │     │
│ │ Title   │  │ Title   │  │ Title   │     │
│ │ By Auth │  │ By Auth │  │ By Auth │     │
│ │ Summary │  │ Summary │  │ Summary │     │
│ │ Read more→ │ Read more→ │ Read more→   │
│ └─────────┘  └─────────┘  └─────────┘     │
└─────────────────────────────────────────────┘
```

### 2. ArticleDetailPage.js (Detail View)

**Purpose:** Display full article content with author info and disclaimers

**Features:**
- Full article rendering with proper formatting
- Author name, role, and publication date
- Clinical disclaimer (top and bottom)
- Tags for categorization
- View count and update date
- Back navigation to article list
- Increments view counter on page load

**Layout:**
```
[← Back to Articles]

👨‍⚕️ Professional | Published January 15, 2024

# Article Title

By Author Name | Expert Contributor
[Tag] [Tag] [Tag]

┌─────────────────────────────────────────┐
│ ⓘ Educational Content Notice:           │
│ This article is for educational          │
│ purposes only...                         │
└─────────────────────────────────────────┘

Article summary box...

Full article content...

┌─────────────────────────────────────────┐
│ Educational content only.               │
│ Not a substitute for professional care. │
│ Crisis text: 741741                     │
└─────────────────────────────────────────┘

👁️ 143 views | 📅 Updated January 15, 2024
```

### 3. ArticleCreatePage.js (Creation Form)

**Purpose:** Allow professionals and parents to create articles

**Features:**
- Intuitive form with validation
- Auto-generating slug from title
- Character count for fields
- Real-time content safety validation
- Content guidelines panel
- Role-specific submission behavior

**Roles:**
- **Professional:** Article published immediately
- **Parent:** Article submitted as draft for admin review

**Form Fields:**
1. Title (max 255 chars) - required
2. Slug (auto-generated, editable)
3. Summary (max 500 chars) - required
4. Content (full text) - required
5. Tags (comma-separated)

**Content Guidelines Panel:**
```
✓ Use psychology-safe, normalizing language
✓ Include evidence-based information
✓ Focus on practical, actionable advice
✗ NO diagnosis or medical advice
✗ NO treatment recommendations
✗ NO medication guidance
✗ NO diagnostic terminology
```

## API Service Layer (Frontend)

### articleApi.js

```javascript
// Core Functions:
getArticles(params)              // GET /api/articles/
getArticleBySlug(slug)           // GET /api/articles/{slug}/
createArticle(articleData)       // POST /api/articles/
updateArticle(articleId, data)   // PATCH /api/articles/{id}/
deleteArticle(articleId)         // DELETE /api/articles/{id}/
publishArticle(slug)             // POST /api/articles/{slug}/publish/
unpublishArticle(slug)           // POST /api/articles/{slug}/unpublish/
incrementArticleViews(slug)      // POST /api/articles/{slug}/increment_views/
```

## Django Admin Configuration

### ExpertArticleAdmin

**List Display:**
- Title, Author Name, Author Role, Published Status, Views, Published Date, Created Date

**List Filters:**
- Author Role (Professional/Parent)
- Is Published (Yes/No)
- Created Date (by day)
- Published Date (by day)

**Search Fields:**
- Title, Author Name, Tags, Content

**Features:**
- Prepopulated slug field (auto-generated from title)
- Readonly: ID, Created, Updated, Views, Author Name
- Organized fieldsets for readability

## Seed Data Command

### seed_articles.py

Run command:
```bash
python manage.py seed_articles
```

**Initial Articles:**

1. **"Helping Your Child Name Their Emotions"**
   - Author: Dr. Anita Rao (Professional)
   - Topics: Emotion vocabulary, communication strategies
   - Psychology-safe language: "feelings," "shared," "learning"

2. **"5 Calming Exercises for Children"**
   - Author: Sarah James, LMFT (Professional)
   - Topics: Evidence-based anxiety coping techniques
   - Includes: Belly breathing, grounding, imagery, movement

3. **"Building Emotional Resilience in Children"**
   - Author: Dr. K. Patel (Professional)
   - Topics: Resilience development, growth mindset, adaptive coping
   - Focuses on strength-based parenting approaches

**Safety Notes:**
- All articles avoid medical/diagnostic terminology
- All articles include educational disclaimers
- All include crisis resources when appropriate
- Authors are auto-created if not exist (for demo purposes)

## Content Safety Validation

### Backend Validation (Serializer)

```python
# Forbidden terms in ExpertArticleSerializer:
- "diagnosis"
- "medical treatment"
- "medication"
- "prescription"
- "disorder diagnosis"
- "clinical disorder"
- "mental illness"
```

### Frontend Validation (ArticleCreatePage)

Same forbidden terms validated before submission. User receives specific error message if content contains restricted language.

### Psychology-Safe Language Guidelines

**Instead of:**
- "Disorder," "Condition" → "Feeling," "Experience"
- "At risk," "Abnormal" → "Experiencing," "Shared feeling"
- "Symptoms" → "What we notice," "Signs"
- "Treatment plan" → "Ideas to try," "Strategies"
- "Psychotherapy" → "Talking with a professional"

## Role-Based Permissions

### Article Creation

| Role       | Can Create | Default Status | Admin Can Modify |
|-----------|-----------|----------------|-----------------|
| CHILD     | ✗        | N/A            | N/A             |
| PARENT    | ✓        | Draft          | ✓               |
| EDUCATOR  | ✗        | N/A            | N/A             |
| PROFESSIONAL | ✓     | Published      | ✓               |
| ADMIN     | ✓        | Published      | ✓               |

### Article Reading

| Role       | Can Read Published | Can See Own Drafts |
|-----------|-------------------|-------------------|
| CHILD     | ✓                 | N/A               |
| PARENT    | ✓                 | ✓ (own articles)  |
| EDUCATOR  | ✓                 | N/A               |
| PROFESSIONAL | ✓              | ✓ (own articles)  |
| ADMIN     | ✓                 | ✓ (all articles)  |

## Security Considerations

### COPPA Compliance

- Content validates against diagnostic/medical terminology
- Authors must be verified professionals or approved parents
- All articles include educational disclaimers
- View tracking is non-intrusive (no personal data)

### Content Moderation

- Parent-submitted articles go to draft status
- Admin can review before publishing
- Professionals publish immediately (but admins can unpublish)
- Content validation prevents most problematic language

### Author Privacy

- Author name captured at creation time (snapshot)
- Prevents account deletion from breaking article attribution
- Email not displayed (only display name)

## Implementation Checklist

### Backend
- [x] Enhanced ExpertArticle model with slug, author_role, author_name
- [x] Created migration 0014_enhance_expert_article.py
- [x] Created ExpertArticleSerializer with content validation
- [x] Created ExpertArticleViewSet with role-based permissions
- [x] Registered ExpertArticleViewSet in urls.py (already done)
- [x] Registered ExpertArticleAdmin in admin.py
- [x] Created seed_articles.py management command
- [x] Verified 0 errors in models.py, serializers.py, admin.py, views.py

### Frontend
- [x] Created articleApi.js service with all endpoints
- [x] Created ArticlesPage.js (list view with search/filter)
- [x] Created ArticleDetailPage.js (detail view)
- [x] Created ArticleCreatePage.js (creation form)
- [x] Created all CSS files (ArticlesPage.css, ArticleDetailPage.css, ArticleCreatePage.css)

### Data
- [x] Created seed data with 3 professional articles
- [x] All articles include education disclaimers
- [x] All articles avoid diagnostic terminology

### Documentation
- [x] Created this comprehensive guide
- [x] Documented all endpoints
- [x] Documented all components
- [x] Provided usage examples

## Deployment Steps

### 1. Database Migration

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

### 2. Seed Initial Articles

```bash
python manage.py seed_articles
```

### 3. Verify Admin Registration

Visit Django admin and confirm "Expert Articles" appears under Core models.

### 4. Test API Endpoints

```bash
# List articles
curl http://localhost:8000/api/articles/

# Create article (requires auth)
curl -X POST http://localhost:8000/api/articles/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Article",
    "slug": "test-article",
    "summary": "Test summary",
    "content": "Test content"
  }'
```

### 5. Test Frontend Routes

```
/articles → ArticlesPage (list)
/articles/:slug → ArticleDetailPage (detail)
/articles/create → ArticleCreatePage (creation)
```

## Future Enhancements

1. **Article Comments:** Allow psychologists to leave feedback
2. **Author Ratings:** Community feedback on article quality
3. **Favoriting:** Let users save favorite articles
4. **Reading Time:** Estimate and display reading time
5. **Audio Articles:** Convert text to audio for accessibility
6. **Related Articles:** ML-based article recommendations
7. **Article Versions:** Track article history and changes
8. **Translation:** Multi-language article support

## Support

For questions or issues:
1. Check this documentation
2. Review Django admin for article data
3. Check browser console for frontend errors
4. Review Django logs for backend errors

---

**Last Updated:** January 2024
**Status:** Production-Ready
**Version:** 1.0
