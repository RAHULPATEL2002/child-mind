# Integration Guide: Adding Comments, Bookmarks & Verification to ArticleDetailPage

## Overview

This guide shows how to integrate the three new features into your existing ArticleDetailPage component.

---

## Step 1: Import Components and Services

Update your ArticleDetailPage.jsx to import the new components:

```jsx
// At the top of ArticleDetailPage.jsx
import ArticleCommentList from '../components/ArticleCommentList';
import ArticleCommentForm from '../components/ArticleCommentForm';
import BookmarkButton from '../components/BookmarkButton';
import { incrementArticleViews } from '../services/articleApi';
```

---

## Step 2: Add State Management

Add state for managing comments reload:

```jsx
const [commentsUpdated, setCommentsUpdated] = useState(0);

// Callback when comment is posted or deleted
const handleCommentAction = () => {
  setCommentsUpdated(prev => prev + 1);
};
```

---

## Step 3: Update Page Layout

In your render section, add the new components. Example structure:

```jsx
<div className="article-detail-page">
  {/* Existing article header */}
  <div className="article-header">
    <h1>{article.title}</h1>
    <p className="article-summary">{article.summary}</p>
    
    {/* NEW: Article actions (bookmark) */}
    <div className="article-actions">
      <BookmarkButton 
        articleId={article.id} 
        currentUserRole={userRole}
        size="medium"
      />
    </div>
  </div>

  {/* Existing article content */}
  <div className="article-content">
    {article.content}
  </div>

  {/* NEW: Comments section */}
  <section className="article-comments-section">
    {/* Comment form (only for authenticated parents/professionals) */}
    <ArticleCommentForm
      articleId={article.id}
      currentUserRole={userRole}
      onCommentPosted={handleCommentAction}
    />

    {/* Comment list (public) */}
    <ArticleCommentList
      articleId={article.id}
      currentUserRole={userRole}
      onCommentDeleted={handleCommentAction}
    />
  </section>

  {/* Existing footer or related articles */}
</div>
```

---

## Step 4: Add CSS Classes

Add these CSS classes to your ArticleDetailPage.css:

```css
.article-detail-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

.article-header {
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 2px solid #e1e8ed;
}

.article-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.article-content {
  background: #f8f9fa;
  padding: 24px;
  border-radius: 8px;
  margin-bottom: 40px;
  line-height: 1.8;
  font-size: 1.05rem;
  color: #333;
}

.article-comments-section {
  margin-top: 48px;
  padding-top: 32px;
  border-top: 2px solid #e1e8ed;
}

/* Responsive */
@media (max-width: 768px) {
  .article-detail-page {
    padding: 16px;
  }

  .article-actions {
    flex-direction: column;
  }

  .article-content {
    padding: 16px;
    font-size: 1rem;
  }
}
```

---

## Step 5: Update Router

Add routes for the new pages in your main App.js or router file:

```jsx
import SavedArticlesPage from './pages/SavedArticlesPage';
import ProfessionalVerificationForm from './pages/ProfessionalVerificationForm';

// In your routes:
<Routes>
  {/* ... existing routes ... */}
  
  {/* Bookmark feature */}
  <Route 
    path="/articles/saved" 
    element={
      <PrivateRoute requiredRole="parent">
        <SavedArticlesPage currentUserRole={userRole} />
      </PrivateRoute>
    } 
  />
  
  {/* Professional verification */}
  <Route 
    path="/professional/verify" 
    element={
      <PrivateRoute requiredRole="professional">
        <ProfessionalVerificationForm currentUserRole={userRole} />
      </PrivateRoute>
    } 
  />
  
  {/* ... other routes ... */}
</Routes>
```

---

## Step 6: Update Navbar Navigation

Add links in your Navbar.js:

```jsx
import { Link } from 'react-router-dom';

// In your navbar render:
<nav className="navbar">
  {/* ... existing nav items ... */}
  
  {/* For parents */}
  {userRole === 'parent' && (
    <Link to="/articles/saved" className="nav-link">
      📚 Saved Articles
    </Link>
  )}
  
  {/* For professionals */}
  {userRole === 'professional' && (
    <Link to="/professional/verify" className="nav-link">
      🎓 Verify Credentials
    </Link>
  )}
  
  {/* ... other nav items ... */}
</nav>
```

---

## Step 7: User Experience Enhancements

### Add Loading State

```jsx
const [article, setArticle] = useState(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  const loadArticle = async () => {
    try {
      setLoading(true);
      const data = await getArticleBySlug(slug);
      setArticle(data);
      // Increment views
      await incrementArticleViews(slug);
    } finally {
      setLoading(false);
    }
  };
  
  loadArticle();
}, [slug]);

if (loading) {
  return <div className="loading">Loading article...</div>;
}
```

### Add Error Handling

```jsx
const [error, setError] = useState(null);

useEffect(() => {
  const loadArticle = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getArticleBySlug(slug);
      setArticle(data);
    } catch (err) {
      setError('Could not load article. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  loadArticle();
}, [slug]);

return (
  <div className="article-detail-page">
    {error && <div className="error-banner">{error}</div>}
    {/* ... rest of component ... */}
  </div>
);
```

---

## Step 8: Role-Based Component Visibility

Different components should show based on user role:

```jsx
<div className="article-detail-page">
  {/* ... article content ... */}
  
  {/* Comments always visible but form hidden from children */}
  <section className="article-comments-section">
    {/* Form shows for authenticated parents/professionals */}
    {['parent', 'professional', 'educator'].includes(userRole) && (
      <ArticleCommentForm
        articleId={article.id}
        currentUserRole={userRole}
        onCommentPosted={handleCommentAction}
      />
    )}

    {/* Comments visible to all */}
    <ArticleCommentList
      articleId={article.id}
      currentUserRole={userRole}
      onCommentDeleted={handleCommentAction}
    />
  </section>
  
  {/* Bookmark button only for parents */}
  {userRole === 'parent' && (
    <div className="article-bookmark-section">
      <BookmarkButton 
        articleId={article.id} 
        currentUserRole={userRole}
      />
    </div>
  )}
</div>
```

---

## Step 9: Testing the Integration

### Test Comments

1. **As Child:** Try posting comment → Should be blocked
2. **As Parent:** Post comment → Should show "pending moderation" message
3. **As Professional:** Post comment → Should appear immediately
4. **Content Validation:** Try posting with medical terms → Should be rejected

### Test Bookmarks

1. **As Parent:** Click bookmark button → Should toggle on/off
2. **As Non-parent:** Bookmark button should not appear
3. **Visit `/articles/saved`** → Should see all bookmarked articles

### Test Verification

1. **As Professional:** Go to `/professional/verify`
2. **Submit credentials** → Should show "pending review" status
3. **Admin approves** → Status should change to "verified"
4. **Try publishing article** → Should succeed if verified

---

## Step 10: Complete Example ArticleDetailPage

```jsx
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import ArticleCommentList from '../components/ArticleCommentList';
import ArticleCommentForm from '../components/ArticleCommentForm';
import BookmarkButton from '../components/BookmarkButton';
import { getArticleBySlug, incrementArticleViews } from '../services/articleApi';
import '../styles/ArticleDetailPage.css';

const ArticleDetailPage = ({ userRole }) => {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentsUpdated, setCommentsUpdated] = useState(0);

  useEffect(() => {
    const loadArticle = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getArticleBySlug(slug);
        setArticle(data);
        
        // Increment views
        try {
          await incrementArticleViews(slug);
        } catch (err) {
          console.error('Could not increment views:', err);
        }
      } catch (err) {
        console.error('Error loading article:', err);
        setError('Could not load article. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadArticle();
  }, [slug]);

  const handleCommentAction = () => {
    setCommentsUpdated(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="article-detail-page">
        <div className="loading">Loading article...</div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="article-detail-page">
        <div className="error-message">
          {error || 'Article not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="article-detail-page">
      {/* Article Header */}
      <div className="article-header">
        <h1>{article.title}</h1>
        <p className="article-summary">{article.summary}</p>
        
        {/* Article Metadata */}
        <div className="article-meta">
          <span className="author">By {article.author_name}</span>
          <span className="date">
            {new Date(article.published_at).toLocaleDateString()}
          </span>
          <span className="views">{article.views_count} views</span>
        </div>

        {/* Bookmark Button (Parents Only) */}
        <div className="article-actions">
          <BookmarkButton 
            articleId={article.id} 
            currentUserRole={userRole}
            size="medium"
          />
        </div>
      </div>

      {/* Article Content */}
      <div className="article-content">
        {article.content}
      </div>

      {/* Tags */}
      {article.tags && (
        <div className="article-tags">
          {article.tags.split(',').map((tag, idx) => (
            <span key={idx} className="tag">
              #{tag.trim()}
            </span>
          ))}
        </div>
      )}

      {/* Comments Section */}
      <section className="article-comments-section">
        {/* Comment Form (Authenticated Users Only) */}
        {userRole && ['parent', 'professional', 'educator'].includes(userRole) && (
          <ArticleCommentForm
            articleId={article.id}
            currentUserRole={userRole}
            onCommentPosted={handleCommentAction}
          />
        )}

        {/* Comment List (Public) */}
        <ArticleCommentList
          articleId={article.id}
          currentUserRole={userRole}
          onCommentDeleted={handleCommentAction}
        />
      </section>
    </div>
  );
};

export default ArticleDetailPage;
```

---

## Troubleshooting

### Comments not showing
- Check browser console for API errors
- Verify user is authenticated
- Check Django admin for comment approval status

### Bookmark button not appearing
- Verify user role is 'parent'
- Check browser console for errors
- Verify API token is set

### Verification form not loading
- Verify user role is 'professional'
- Check if ProfessionalProfile exists
- Review Django admin for status

### CSS not applying
- Clear browser cache
- Rebuild frontend: `npm run build`
- Check CSS file imports

---

## Performance Optimization

### Lazy Load Comments
```jsx
const [showComments, setShowComments] = useState(false);

<button onClick={() => setShowComments(!showComments)}>
  Toggle Comments ({commentsCount})
</button>

{showComments && (
  <ArticleCommentList
    articleId={article.id}
    currentUserRole={userRole}
    onCommentDeleted={handleCommentAction}
  />
)}
```

### Cache Bookmarks
```jsx
const [bookmarkStatus, setBookmarkStatus] = useState(null);

useEffect(() => {
  checkBookmarkStatus();
}, [article.id]);

// Pass cached status to avoid repeated API calls
<BookmarkButton 
  articleId={article.id}
  currentUserRole={userRole}
  initialBookmarked={bookmarkStatus}
/>
```

---

## Accessibility

Ensure all components are accessible:

```jsx
{/* Add ARIA labels */}
<ArticleCommentForm
  articleId={article.id}
  currentUserRole={userRole}
  aria-label="Comment form for article"
  onCommentPosted={handleCommentAction}
/>

{/* Add semantic HTML */}
<article className="article-detail-page">
  <section className="article-header" role="banner">
    {/* ... */}
  </section>
  
  <section className="article-comments-section" role="complementary">
    {/* ... */}
  </section>
</article>
```

---

## Next Steps

After integration:

1. Test all features thoroughly
2. Verify moderation workflow
3. Monitor performance metrics
4. Gather user feedback
5. Consider enhancement features:
   - Comment threading/replies
   - Emoji reactions
   - Comment editing
   - Article ratings
   - Social sharing

---

**Integration Guide Complete** ✅
