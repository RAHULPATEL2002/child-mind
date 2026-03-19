# Expert Articles System - React Routing Configuration

## Overview

This guide shows how to add Expert Articles routes to your React Router configuration. The articles system requires 3 main routes plus nested components.

## Required Routes

```
/articles                 → ArticlesPage (list view)
/articles/:slug          → ArticleDetailPage (detail view)
/articles/create         → ArticleCreatePage (creation form)
```

## App.js Router Configuration

Add these routes to your main App.js file:

```javascript
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Existing imports...
import ChildDashboard from './pages/ChildDashboard';
import ParentDashboard from './pages/ParentDashboard';

// NEW: Article imports
import ArticlesPage from './pages/ArticlesPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ArticleCreatePage from './pages/ArticleCreatePage';

function App() {
  return (
    <Router>
      <Routes>
        {/* Existing routes... */}
        <Route path="/dashboard/child" element={<ChildDashboard />} />
        <Route path="/dashboard/parent" element={<ParentDashboard />} />
        
        {/* NEW: Article routes */}
        <Route path="/articles" element={<ArticlesPage />} />
        <Route path="/articles/:slug" element={<ArticleDetailPage />} />
        <Route path="/articles/create" element={<ArticleCreatePage />} />
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/articles" />} />
      </Routes>
    </Router>
  );
}

export default App;
```

## Navigation Menu Configuration

Update your navigation to include the articles link:

```javascript
// In Navbar.js or Navigation component

const navigationItems = [
  { label: 'Home', path: '/' },
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Games', path: '/games' },
  { label: 'Articles', path: '/articles' },  // NEW
  { label: 'Profile', path: '/profile' },
];

// Or with conditional rendering by role:
const getNavigationItems = (userRole) => {
  const items = [
    { label: 'Home', path: '/' },
    { label: 'Articles', path: '/articles' },  // All users
  ];
  
  if (userRole === 'PROFESSIONAL' || userRole === 'PARENT') {
    items.push({
      label: 'Write Article',
      path: '/articles/create',
      icon: '✍️'
    });
  }
  
  return items;
};
```

## Route Protection (Optional)

If you want to protect the article creation route:

```javascript
// ProtectedRoute.js
import { Navigate } from 'react-router-dom';

export const ProtectedRoute = ({ element, userRole, requiredRoles }) => {
  if (!requiredRoles.includes(userRole)) {
    return <Navigate to="/articles" replace />;
  }
  return element;
};

// In App.js
<Route 
  path="/articles/create" 
  element={
    <ProtectedRoute 
      element={<ArticleCreatePage />}
      userRole={currentUser.role}
      requiredRoles={['PROFESSIONAL', 'PARENT']}
    />
  } 
/>
```

## Link Configuration

Create navigation links to articles:

```javascript
// In any component
import { Link } from 'react-router-dom';

// List of articles
<Link to="/articles">View All Articles</Link>

// To specific article
<Link to={`/articles/${article.slug}`}>
  Read Article
</Link>

// Create article
<Link to="/articles/create">Write an Article</Link>
```

## Programmatic Navigation

Navigate from components using useNavigate:

```javascript
import { useNavigate } from 'react-router-dom';

function SomeComponent() {
  const navigate = useNavigate();
  
  const handleArticleClick = (slug) => {
    navigate(`/articles/${slug}`);
  };
  
  const handleCreateClick = () => {
    navigate('/articles/create');
  };
  
  return (
    // Your component JSX
  );
}
```

## Route Aliases (Optional)

Create alternative routes for better UX:

```javascript
// In App.js
<Route path="/blog" element={<ArticlesPage />} />
<Route path="/blog/:slug" element={<ArticleDetailPage />} />
<Route path="/write" element={<ArticleCreatePage />} />

// These URLs also work:
// /blog → /articles equivalent
// /write → /articles/create equivalent
```

## Sidebar Menu Integration

Add articles to sidebar navigation:

```javascript
// In Sidebar.js or MainMenu.js
const menuItems = [
  {
    section: 'Explore',
    items: [
      { label: 'Dashboard', icon: '📊', path: '/dashboard' },
      { label: 'Games', icon: '🎮', path: '/games' },
      { label: 'Articles', icon: '📚', path: '/articles' },  // NEW
    ]
  },
  {
    section: 'For Professionals',
    items: [
      { label: 'Write Article', icon: '✍️', path: '/articles/create' },
      { label: 'Manage Profile', icon: '👤', path: '/profile' },
    ]
  }
];
```

## Breadcrumb Navigation

Implement breadcrumb trail for articles:

```javascript
// ArticleDetailPage.js with breadcrumbs
import { useParams } from 'react-router-dom';

function ArticleDetailPage() {
  const { slug } = useParams();
  
  return (
    <>
      <nav className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/articles">Articles</Link>
        <span>/</span>
        <span>{article?.title}</span>
      </nav>
      
      {/* Rest of component */}
    </>
  );
}
```

## Deep Link Support

Enable deep linking to articles via email/social:

```
Direct URL: https://app.childmind.org/articles/helping-your-child-name-their-emotions

User can share this link directly, and React Router will:
1. Load /articles/{slug} route
2. Fetch article data by slug
3. Display full article

No additional configuration needed - ArticleDetailPage handles the slug from URL params
```

## Mobile Navigation

For mobile menus, include articles:

```javascript
// MobileMenu.js
const MobileMenuItems = () => {
  return (
    <ul className="mobile-menu">
      <li><Link to="/">Home</Link></li>
      <li><Link to="/articles">Articles</Link></li>
      <li><Link to="/games">Games</Link></li>
      <li><Link to="/dashboard">Dashboard</Link></li>
    </ul>
  );
};
```

## Complete Example: App.js

```javascript
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Layout
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Auth pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Dashboard pages
import ChildDashboard from './pages/ChildDashboard';
import ParentDashboard from './pages/ParentDashboard';

// Game pages
import GamesPage from './pages/GamesPage';
import GameDetailPage from './pages/GameDetailPage';

// Article pages (NEW)
import ArticlesPage from './pages/ArticlesPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ArticleCreatePage from './pages/ArticleCreatePage';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');
    if (token && user) {
      setIsAuthenticated(true);
      setUserRole(JSON.parse(user).role);
    }
  }, []);

  return (
    <Router>
      <div className="app">
        <Navbar isAuthenticated={isAuthenticated} userRole={userRole} />
        
        <main className="main-content">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Dashboard routes */}
            {isAuthenticated && (
              <>
                <Route path="/dashboard/child" element={<ChildDashboard />} />
                <Route path="/dashboard/parent" element={<ParentDashboard />} />
              </>
            )}
            
            {/* Games routes */}
            <Route path="/games" element={<GamesPage />} />
            <Route path="/games/:id" element={<GameDetailPage />} />
            
            {/* Articles routes (NEW) */}
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:slug" element={<ArticleDetailPage />} />
            <Route 
              path="/articles/create" 
              element={
                isAuthenticated && ['PROFESSIONAL', 'PARENT'].includes(userRole)
                  ? <ArticleCreatePage />
                  : <Navigate to="/articles" replace />
              } 
            />
            
            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/articles" replace />} />
            <Route path="*" element={<Navigate to="/articles" replace />} />
          </Routes>
        </main>
        
        <Footer />
      </div>
    </Router>
  );
}

export default App;
```

## Testing Routes

After configuration, test these URLs:

```
✓ http://localhost:3000/articles
  → Should load ArticlesPage with article list

✓ http://localhost:3000/articles/helping-your-child-name-their-emotions
  → Should load article detail page

✓ http://localhost:3000/articles/create
  → Should load creation form (if authenticated as professional/parent)

✓ http://localhost:3000/articles/invalid-slug
  → Should show "Article not found" message

✓ http://localhost:3000/articles/create (not authenticated)
  → Should redirect to /articles
```

## URL Structure Notes

- **List:** `/articles` - Clean, semantic
- **Detail:** `/articles/:slug` - SEO-friendly (not ID-based)
- **Create:** `/articles/create` - Clear intent
- **Edit:** `/articles/:slug/edit` (future feature)

## Performance Optimization

```javascript
// Lazy load article components
import { lazy, Suspense } from 'react';

const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const ArticleDetailPage = lazy(() => import('./pages/ArticleDetailPage'));
const ArticleCreatePage = lazy(() => import('./pages/ArticleCreatePage'));

// In routes
<Route 
  path="/articles" 
  element={
    <Suspense fallback={<div>Loading...</div>}>
      <ArticlesPage />
    </Suspense>
  } 
/>
```

---

**Last Updated:** January 2024
**React Router Version:** v6.x
**Status:** Ready for Integration
