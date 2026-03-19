/**
 * BookmarkButton Component
 * Toggle bookmark for articles (Parents only)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { toggleBookmark, isArticleBookmarked } from '../services/articleApi';
import '../styles/BookmarkButton.css';

const BookmarkButton = ({ articleId, currentUserRole, size = 'medium' }) => {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const checkBookmarkStatus = useCallback(async () => {
    try {
      const bookmarked = await isArticleBookmarked(articleId);
      setIsBookmarked(bookmarked);
    } catch (err) {
      console.error('Error checking bookmark:', err);
    }
  }, [articleId]);

  useEffect(() => {
    checkBookmarkStatus();
  }, [checkBookmarkStatus]);

  const handleToggleBookmark = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await toggleBookmark(articleId);
      setIsBookmarked(result.bookmarked);
    } catch (err) {
      console.error('Error toggling bookmark:', err);
      setError('Could not save bookmark. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Only parents can bookmark
  if (currentUserRole !== 'parent') {
    return null;
  }

  return (
    <div className={`bookmark-container size-${size}`}>
      <button
        onClick={handleToggleBookmark}
        disabled={loading}
        className={`bookmark-button ${isBookmarked ? 'bookmarked' : 'not-bookmarked'}`}
        title={isBookmarked ? 'Remove bookmark' : 'Save article for later'}
        aria-label={isBookmarked ? 'Remove bookmark' : 'Save article'}
      >
        <span className="bookmark-icon">
          {isBookmarked ? '🔖' : '📌'}
        </span>
        <span className="bookmark-text">
          {isBookmarked ? 'Saved' : 'Save Article'}
        </span>
      </button>
      {error && <div className="bookmark-error">{error}</div>}
    </div>
  );
};

export default BookmarkButton;
