/**
 * ArticleCommentForm Component
 * Form for posting comments on articles
 * - Parents: Comments require moderation
 * - Professionals: Comments auto-approved
 * - Children: Cannot post (blocked)
 */

import React, { useState } from 'react';
import { createComment } from '../services/articleApi';
import '../styles/ArticleCommentForm.css';

const FORBIDDEN_TERMS = [
  'medication',
  'diagnosis',
  'disorder',
  'treatment',
  'therapy advice',
  'prescribe',
  'clinical advice',
  'medical',
];

const MIN_COMMENT_LENGTH = 5;
const MAX_COMMENT_LENGTH = 1000;

const ArticleCommentForm = ({ articleId, currentUserRole, onCommentPosted, isLoading }) => {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [charCount, setCharCount] = useState(0);

  // Children cannot comment
  if (currentUserRole === 'child') {
    return (
      <div className="comment-form-blocked">
        <div className="comment-form-notice">
          <h4>Comments Not Available</h4>
          <p>
            Comments are designed for parents and professionals to share insights and support.
            Thank you for visiting!
          </p>
        </div>
      </div>
    );
  }

  // Only parents and professionals can comment
  if (!['parent', 'professional', 'educator'].includes(currentUserRole)) {
    return (
      <div className="comment-form-blocked">
        <div className="comment-form-notice">
          <p>Sign in as a parent or professional to post comments.</p>
        </div>
      </div>
    );
  }

  const validateContent = (text) => {
    if (text.length < MIN_COMMENT_LENGTH) {
      return 'Comment must be at least 5 characters long.';
    }
    if (text.length > MAX_COMMENT_LENGTH) {
      return `Comment must be no more than ${MAX_COMMENT_LENGTH} characters.`;
    }

    // Check for forbidden terms
    const lowerText = text.toLowerCase();
    for (const term of FORBIDDEN_TERMS) {
      if (lowerText.includes(term)) {
        return `Comments should not include "${term}". Please share general insights instead of medical advice.`;
      }
    }

    return null;
  };

  const handleContentChange = (e) => {
    const text = e.target.value;
    setContent(text);
    setCharCount(text.length);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    const validationError = validateContent(content);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const commentData = { content: content.trim() };
      await createComment(articleId, commentData);

      // Success
      setSuccess(true);
      setContent('');
      setCharCount(0);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);

      // Notify parent component
      if (onCommentPosted) {
        onCommentPosted();
      }
    } catch (err) {
      console.error('Failed to post comment:', err);
      if (err.response?.data?.content) {
        setError(err.response.data.content[0] || 'Failed to post comment.');
      } else {
        setError('Failed to post comment. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="article-comment-form" onSubmit={handleSubmit}>
      <div className="form-title">
        <h4>Share Your Thoughts</h4>
        <p className="form-subtitle">
          {currentUserRole === 'professional'
            ? 'Your comment will be published immediately.'
            : 'Your comment will be reviewed before appearing.'}
        </p>
      </div>

      {error && <div className="form-error">{error}</div>}
      {success && (
        <div className="form-success">
          Thank you! Your comment has been posted.
          {currentUserRole !== 'professional' && ' It will appear after moderation.'}
        </div>
      )}

      <div className="form-group">
        <textarea
          value={content}
          onChange={handleContentChange}
          placeholder="Share your insights, experiences, or support for other parents and professionals..."
          maxLength={MAX_COMMENT_LENGTH}
          rows={5}
          disabled={submitting}
          className="comment-textarea"
        />
        <div className="textarea-footer">
          <span className={`char-count ${charCount > MAX_COMMENT_LENGTH * 0.9 ? 'warning' : ''}`}>
            {charCount} / {MAX_COMMENT_LENGTH}
          </span>
          <span className="min-chars">
            Minimum {MIN_COMMENT_LENGTH} characters
          </span>
        </div>
      </div>

      <div className="form-guidelines">
        <p className="guidelines-title">Keep it safe and supportive:</p>
        <ul>
          <li>Share personal experiences and insights</li>
          <li>Be respectful and kind to other users</li>
          <li>Avoid medical advice or diagnostic suggestions</li>
          <li>Focus on support and community</li>
        </ul>
      </div>

      <button
        type="submit"
        disabled={submitting || charCount < MIN_COMMENT_LENGTH}
        className="submit-button"
      >
        {submitting ? 'Posting...' : 'Post Comment'}
      </button>
    </form>
  );
};

export default ArticleCommentForm;
