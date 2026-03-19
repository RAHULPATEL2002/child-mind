# Safe Article Comments, Bookmarks & Professional Verification - Implementation Guide

## 🎯 Overview

This document outlines the complete implementation of three interconnected features for the ChildMind platform:

1. **Safe Article Comments** - Moderated comments system with role-based permissions
2. **Article Bookmarks** - Parents can save articles for later reading
3. **Professional Verification** - Credential verification workflow for publishing articles

## 🏗️ Architecture

### Database Models

#### 1. ArticleComment Model
```python
class ArticleComment(models.Model):
    id = UUIDField(primary_key=True)
    article = ForeignKey(ExpertArticle)
    user = ForeignKey(User)
    content = TextField(max_length=1000)
    user_role = CharField(choices: child, parent, educator, professional, admin)
    user_display_name = CharField(max_length=255)
    approval_status = CharField(choices: pending, approved, rejected)
    is_approved = BooleanField(default=False)  # Backwards compatibility
    created_at = DateTimeField(auto_now_add=True)
    approved_at = DateTimeField(null=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            Index(fields=['article', '-created_at']),
            Index(fields=['approval_status', 'article']),
        ]
```

**Safety Features:**
- Comments blocked at API permission level (not model level)
- Children cannot post comments
- Parent comments require admin moderation
- Professional comments auto-approved
- Display names never show child names
- Content validation prevents medical/diagnostic terminology

#### 2. ArticleBookmark Model
```python
class ArticleBookmark(models.Model):
    id = UUIDField(primary_key=True)
    user = ForeignKey(User, PARENT only)
    article = ForeignKey(ExpertArticle)
    created_at = DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('user', 'article')
        indexes = [
            Index(fields=['user', '-created_at']),
            Index(fields=['article']),
        ]
```

**Features:**
- Parents only
- One bookmark per parent per article (enforced by unique constraint)
- Ordered by creation date (newest first)

#### 3. ProfessionalProfile Model
```python
class ProfessionalProfile(models.Model):
    id = UUIDField(primary_key=True)
    user = OneToOneField(User, PROFESSIONAL only)
    qualification = CharField(max_length=255)
    license_number = CharField(max_length=100)
    organization = CharField(max_length=255)
    years_of_experience = IntegerField()
    verification_status = CharField(choices: pending, verified, rejected, needs_update)
    rejection_reason = TextField(blank=True)
    submitted_at = DateTimeField(auto_now_add=True)
    verified_at = DateTimeField(null=True)
```

**Workflow:**
1. Professional submits credentials (creates ProfessionalProfile)
2. Admin reviews in Django admin
3. Admin approves or rejects
4. Professional notified of status
5. Only verified professionals can publish articles

### API Endpoints

#### Comments API

**GET /api/articles/{article_id}/comments/**
- List approved comments only
- Admin can see all comments
- Response includes comment author, role, content, approval status

**POST /api/articles/{article_id}/comments/**
- Create comment
- Permissions: Parent (moderated), Professional (auto-approved), Educator
- Children: Blocked
- Validation: Min 5 chars, max 1000 chars, forbidden medical terms
- Response: Comment with approval_status

**DELETE /api/articles/{article_id}/comments/{comment_id}/**
- Delete comment (author or admin only)
- Permissions: IsAuthenticated

#### Bookmarks API

**GET /api/bookmarks/**
- List all bookmarks for current parent
- Response: Array of bookmarks with article details

**POST /api/bookmarks/toggle/**
- Toggle bookmark on/off
- Body: `{ "article_id": "uuid" }`
- Response: `{ "bookmarked": boolean }`
- Permissions: Parent only

**GET /api/bookmarks/{id}/**
- Get single bookmark
- Permissions: Owner or admin

**DELETE /api/bookmarks/{id}/**
- Remove bookmark
- Permissions: Owner or admin

#### Verification API

**GET /api/verification/**
- Get professional verification status
- Response: ProfessionalProfile data

**POST /api/verification/**
- Submit credentials for verification
- Body: `{ qualification, license_number, organization, years_of_experience }`
- Response: Created ProfessionalProfile

**PATCH /api/verification/{id}/**
- Update own professional profile
- Permissions: Owner only (professionals can't change status)

**POST /api/verification/{id}/verify/**
- Admin action: Verify professional
- Permissions: Admin only
- Updates: verification_status=verified, verified_at=now()

**POST /api/verification/{id}/reject/**
- Admin action: Reject verification
- Permissions: Admin only
- Body: `{ "reason": "string" }`
- Updates: verification_status=rejected, rejection_reason=reason

### Serializers

#### ArticleCommentSerializer
```python
class ArticleCommentSerializer(ModelSerializer):
    read_only: id, user_role, user_display_name, approval_status, created_at, approved_at
    write: content (validated for min/max length and forbidden terms)
```

#### ArticleBookmarkSerializer
```python
class ArticleBookmarkSerializer(ModelSerializer):
    article: Nested ExpertArticleSerializer (title, slug, summary)
    read_only: id, created_at
```

#### ProfessionalProfileSerializer
```python
class ProfessionalProfileSerializer(ModelSerializer):
    user_name, user_email: read_only
    editable: qualification, license_number, organization, years_of_experience
    admin_only: verification_status, rejection_reason (read-only for professionals)
```

## 🔐 Security & Permissions

### Role-Based Access Control

| Feature | Child | Parent | Professional | Educator | Admin |
|---------|-------|--------|--------------|----------|-------|
| Read Comments | No | Yes | Yes | Yes | Yes |
| Post Comment | ❌ Blocked | ⏳ Moderated | ✅ Auto-approved | ✅ Moderated | N/A |
| Bookmark Article | ❌ No | ✅ Yes | ❌ No | ❌ No | N/A |
| Submit Verification | ❌ No | ❌ No | ✅ Yes | ❌ No | N/A |
| Approve Comments | ❌ No | ❌ No | ❌ No | ❌ No | ✅ Yes |
| Verify Professionals | ❌ No | ❌ No | ❌ No | ❌ No | ✅ Yes |

### Content Validation

**Forbidden Terms** (case-insensitive):
- medication
- diagnosis
- disorder
- treatment
- therapy advice
- prescribe
- clinical advice
- medical

**Validation Rules:**
- Comment length: 5-1000 characters
- License number: Required, alphanumeric
- Years of experience: >= 0

## 🎨 Frontend Components

### ArticleCommentList.jsx
Displays approved comments on articles.

**Props:**
- `articleId` (required): UUID of article
- `currentUserRole` (required): User's role
- `onCommentDeleted` (optional): Callback when comment deleted

**Features:**
- Loads approved comments
- Shows author name, role, and timestamp
- Delete button for own comments
- Displays moderation status for admins

### ArticleCommentForm.jsx
Form for posting comments (parents & professionals only).

**Props:**
- `articleId` (required): UUID of article
- `currentUserRole` (required): User's role
- `onCommentPosted` (optional): Callback when posted

**Features:**
- Content validation (length, forbidden terms)
- Shows moderation notice for parents
- Character counter
- Guidelines section
- Different messaging for parents vs professionals

### BookmarkButton.jsx
Toggle button to bookmark/unbookmark articles.

**Props:**
- `articleId` (required): UUID of article
- `currentUserRole` (required): User's role
- `size` (optional): 'small', 'medium', 'large' (default: 'medium')

**Features:**
- Parents only
- Visual state (bookmarked/not bookmarked)
- Error handling

### SavedArticlesPage.jsx
Full page showing all bookmarked articles.

**Features:**
- List all bookmarks with article details
- Search functionality
- Remove bookmark button
- Link to full article
- Empty state messaging
- Responsive grid layout

### ProfessionalVerificationForm.jsx
Form for professionals to submit/update credentials.

**Features:**
- Display current verification status
- Editable form for updating credentials
- Admin moderation actions
- Status badges
- Benefits messaging for verified professionals
- Rejection reason display

## 🚀 Frontend Integration

### 1. Add to ArticleDetailPage

```jsx
import ArticleCommentList from '../components/ArticleCommentList';
import ArticleCommentForm from '../components/ArticleCommentForm';
import BookmarkButton from '../components/BookmarkButton';

// In the render:
<div className="article-actions">
  <BookmarkButton 
    articleId={article.id} 
    currentUserRole={userRole} 
  />
</div>

<ArticleCommentForm
  articleId={article.id}
  currentUserRole={userRole}
  onCommentPosted={reloadComments}
/>

<ArticleCommentList
  articleId={article.id}
  currentUserRole={userRole}
  onCommentDeleted={reloadComments}
/>
```

### 2. Add SavedArticlesPage to Router

```jsx
import SavedArticlesPage from '../pages/SavedArticlesPage';

// In routes:
<Route path="/articles/saved" element={<SavedArticlesPage currentUserRole={userRole} />} />
```

### 3. Add ProfessionalVerificationForm to Router

```jsx
import ProfessionalVerificationForm from '../pages/ProfessionalVerificationForm';

// In routes:
<Route path="/professional/verify" element={<ProfessionalVerificationForm currentUserRole={userRole} />} />
```

### 4. Update Navbar Links

```jsx
{userRole === 'parent' && (
  <Link to="/articles/saved">📚 Saved Articles</Link>
)}

{userRole === 'professional' && (
  <Link to="/professional/verify">🎓 Verification</Link>
)}
```

## 📊 Database Migrations

Applied in `0015_safe_comments_bookmarks_verification.py`:

```python
- CreateModel ArticleComment
- CreateModel ArticleBookmark
- CreateModel ProfessionalProfile
- AddIndex for comment performance
- AddConstraint for unique bookmarks
```

To apply:
```bash
python manage.py migrate
```

## 🧪 Testing

### Unit Tests

**Comments:**
- Child cannot post comment (PermissionDenied)
- Parent comment status = pending
- Professional comment status = approved
- Content validation catches forbidden terms
- Get comments only shows approved

**Bookmarks:**
- Non-parent cannot bookmark (PermissionDenied)
- One bookmark per parent per article (IntegrityError on duplicate)
- Toggle bookmark creates/deletes

**Verification:**
- Non-professional cannot submit (PermissionDenied)
- Status transitions: pending → verified/rejected
- Admin can verify and reject

### API Tests

**GET /api/articles/{id}/comments/**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/articles/abc-123/comments/
```

**POST /api/articles/{id}/comments/**
```bash
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content": "This is a helpful article!"}' \
  http://localhost:8000/api/articles/abc-123/comments/
```

**POST /api/bookmarks/toggle/**
```bash
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"article_id": "abc-123"}' \
  http://localhost:8000/api/bookmarks/toggle/
```

## 📋 Admin Interface

### Comment Moderation
Dashboard: `/admin/core/articlecomment/`

**Actions:**
- View pending comments
- Approve multiple comments
- Reject multiple comments
- Search by content or author
- Filter by status and role
- Bulk moderation

### Professional Verification
Dashboard: `/admin/core/professionalprofile/`

**Actions:**
- View pending verifications
- Verify professionals (set status=verified, verified_at=now())
- Reject with reason
- Reset to pending
- Search by email or organization
- View submission timestamps

## 🔄 Production Deployment

### Pre-Deployment Checklist

1. ✅ Database migration created and tested
2. ✅ All models and serializers in place
3. ✅ API endpoints registered in router
4. ✅ Admin classes registered
5. ✅ Frontend components created
6. ✅ API service methods added
7. ✅ Error handling tested
8. ✅ Permission classes verified
9. ✅ Content validation working
10. ✅ Admin moderation tested

### Deployment Steps

```bash
# 1. Apply migration
python manage.py migrate

# 2. Test API endpoints
python manage.py test api.tests

# 3. Verify admin interface
python manage.py runserver
# Visit http://localhost:8000/admin/

# 4. Build frontend
npm run build

# 5. Deploy to production
# (depends on your deployment process)
```

## 📈 Monitoring & Metrics

### Key Metrics to Track

1. **Comments:**
   - Total comments posted
   - Moderation approval rate
   - Time to moderation
   - Forbidden term violations

2. **Bookmarks:**
   - Total bookmarks created
   - Avg bookmarks per parent
   - Most bookmarked articles

3. **Verification:**
   - Pending verifications
   - Verification approval rate
   - Time to verification
   - Rejection reasons

### Logging

All operations are logged in ActivityLog:
- Comment creation/deletion
- Bookmark creation/deletion
- Verification submissions/status changes
- Admin moderation actions

## 🆘 Troubleshooting

### Comments not appearing
- Check approval_status in database
- Verify user authentication
- Check content validation for forbidden terms

### Bookmarks returning 404
- Verify article exists
- Check user role is 'parent'
- Confirm article ID format (UUID)

### Verification failing
- Check user role is 'professional'
- Verify profile doesn't already exist
- Ensure all required fields provided

## 📚 API Response Examples

### Get Comments
```json
{
  "count": 3,
  "results": [
    {
      "id": "uuid",
      "user_display_name": "Sarah Johnson",
      "user_role": "parent",
      "content": "This article helped me understand my child better.",
      "approval_status": "approved",
      "created_at": "2024-01-15T10:30:00Z",
      "approved_at": "2024-01-15T11:00:00Z"
    }
  ]
}
```

### Get Bookmarks
```json
{
  "count": 5,
  "results": [
    {
      "id": "uuid",
      "article": {
        "id": "article-uuid",
        "title": "Understanding Anxiety in Children",
        "slug": "understanding-anxiety-children",
        "summary": "A comprehensive guide..."
      },
      "created_at": "2024-01-10T14:20:00Z"
    }
  ]
}
```

### Professional Status
```json
{
  "id": "uuid",
  "user_name": "Dr. Jane Smith",
  "user_email": "jane@example.com",
  "qualification": "PhD",
  "license_number": "PSY123456",
  "organization": "Child Development Center",
  "years_of_experience": 10,
  "verification_status": "verified",
  "submitted_at": "2024-01-01T08:00:00Z",
  "verified_at": "2024-01-02T16:30:00Z"
}
```

## 📞 Support

For issues or questions:
1. Check the Django admin interface
2. Review API logs
3. Check browser console for frontend errors
4. Verify user permissions
5. Confirm database migrations applied

---

**Last Updated:** January 2024
**Version:** 1.0.0
**Status:** Production Ready ✅
