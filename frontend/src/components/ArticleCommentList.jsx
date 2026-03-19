/**
 * ArticleCommentList Component
 * Display approved comments on an article with moderation notice
 */

import React, { useState, useEffect, useCallback } from 'react';
import { getArticleComments } from '../services/articleApi';
import '../styles/ArticleCommentList.css';

const ArticleCommentList = ({ articleId, currentUserRole }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getArticleComments(articleId);
      setComments(data.results || data || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load comments:', err);
      setError('Could not load comments. Please try again.');
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRoleLabel = (role) => {
    const labels = {
      parent: 'Parent',
      professional: 'Professional',
      educator: 'Educator',
    };
    return labels[role] || role;
  };

  if (loading) {
    return <div className="comments-loading">Loading comments...</div>;
  }

  return (
    <div className="article-comments-section">
      <div className="comments-header">
        <h3>Community Comments</h3>
        <p className="comments-count">{comments.length} comment{comments.length !== 1 ? 's' : ''}</p>
      </div>

      {error && <div className="comments-error">{error}</div>}

      {comments.length === 0 ? (
        <div className="no-comments">
          <p>No comments yet. Be the first to share your thoughts!</p>
        </div>
      ) : (
        <div className="comments-list">
          {comments.map((comment) => (
            <div key={comment.id} className="comment-item">
              <div className="comment-meta">
                <div className="comment-author">
                  <strong>{comment.user_display_name}</strong>
                  <span className="comment-role">
                    {getRoleLabel(comment.user_role)}
                  </span>
                </div>
                <div className="comment-time">
                  {formatDate(comment.created_at)}
                </div>
              </div>

              <div className="comment-content">
                {comment.content}
              </div>

              {comment.approval_status === 'pending' && currentUserRole === 'admin' && (
                <div className="comment-status pending">
                  Pending moderation
                </div>
              )}

              {comment.approval_status === 'approved' && (
                <div className="comment-status approved">
                  Approved
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ArticleCommentList;
