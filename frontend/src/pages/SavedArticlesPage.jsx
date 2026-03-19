/**
 * SavedArticlesPage Component
 * Display all bookmarked articles for parent
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyBookmarks, toggleBookmark } from '../services/articleApi';
import { useAuth } from '../contexts/AuthContext';
import '../styles/SavedArticlesPage.css';

const SavedArticlesPage = ({ currentUserRole }) => {
  const { user } = useAuth();
  const effectiveRole = (currentUserRole || user?.role || '').toLowerCase();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (effectiveRole === 'parent') {
      fetchBookmarks();
    }
  }, [effectiveRole]);

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      const data = await getMyBookmarks();
      setBookmarks(data.results || data || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load bookmarks:', err);
      setError('Could not load your saved articles. Please try again.');
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveBookmark = async (bookmarkId, articleId) => {
    try {
      await toggleBookmark(articleId);
      setBookmarks(bookmarks.filter(b => b.id !== bookmarkId));
    } catch (err) {
      console.error('Failed to remove bookmark:', err);
      alert('Could not remove bookmark. Please try again.');
    }
  };

  const filteredBookmarks = bookmarks.filter(
    (bookmark) => {
      const title = bookmark.article?.title || bookmark.article_title || '';
      const summary = bookmark.article?.summary || bookmark.article_summary || '';
      return title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        summary.toLowerCase().includes(searchTerm.toLowerCase());
    }
  );

  if (effectiveRole !== 'parent') {
    return (
      <div className="saved-articles-page">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>Only parents can view saved articles.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="saved-articles-page">
        <div className="loading">Loading your saved articles...</div>
      </div>
    );
  }

  return (
    <div className="saved-articles-page">
      <div className="page-header">
        <h1>📚 Saved Articles</h1>
        <p className="page-subtitle">
          Articles you've saved for later reading and reference
        </p>
      </div>

      {error && <div className="page-error">{error}</div>}

      {bookmarks.length > 0 && (
        <div className="search-section">
          <input
            type="text"
            placeholder="Search your saved articles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <div className="search-hint">
            Found {filteredBookmarks.length} article{filteredBookmarks.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {bookmarks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📄</div>
          <h2>No Saved Articles Yet</h2>
          <p>
            When you find articles helpful or want to read them later, click the bookmark
            button to save them here.
          </p>
          <Link to="/articles" className="browse-button">
            Browse Articles
          </Link>
        </div>
      ) : (
        <div className="bookmarks-grid">
          {filteredBookmarks.map((bookmark) => (
            <div key={bookmark.id} className="bookmark-card">
              <div className="card-header">
                <h3 className="article-title">
                  <Link to={`/articles/${bookmark.article?.slug || bookmark.article_slug}`}>
                    {bookmark.article?.title || bookmark.article_title}
                  </Link>
                </h3>
                <button
                  onClick={() => handleRemoveBookmark(bookmark.id, bookmark.article?.id || bookmark.article_id)}
                  className="remove-button"
                  title="Remove bookmark"
                  aria-label="Remove bookmark"
                >
                  ✕
                </button>
              </div>

              <p className="article-summary">
                {bookmark.article?.summary || bookmark.article_summary}
              </p>

              <div className="card-footer">
                <div className="article-meta">
                  {(bookmark.article?.tags || []).length > 0 && (
                    <div className="tags">
                      {bookmark.article.tags.map((tag, idx) => (
                        <span key={idx} className="tag">
                          #{String(tag).trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="saved-date">
                  Saved {new Date(bookmark.created_at).toLocaleDateString()}
                </div>
              </div>

              <Link
                to={`/articles/${bookmark.article?.slug || bookmark.article_slug}`}
                className="read-button"
              >
                Read Article →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedArticlesPage;
