/**
 * ArticleDetailPage Component
 * Displays full article content with author info and clinical disclaimer
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as articleApi from '../services/articleApi';
import BookmarkButton from '../components/BookmarkButton';
import ArticleCommentForm from '../components/ArticleCommentForm';
import ArticleCommentList from '../components/ArticleCommentList';
import '../styles/ArticleDetailPage.css';

const ArticleDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentRefreshKey, setCommentRefreshKey] = useState(0);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const data = await articleApi.getArticleBySlug(slug);
        setArticle(data);
        
        // Increment views asynchronously (don't wait for response)
        articleApi.incrementArticleViews(slug).catch(err => {
          console.error('Error incrementing views:', err);
        });
      } catch (err) {
        console.error('Error fetching article:', err);
        setError('Failed to load article. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchArticle();
    }
  }, [slug]);

  if (loading) {
    return (
      <div className="article-detail-page loading">
        <p>Loading article...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="article-detail-page error">
        <p>{error}</p>
        <button onClick={() => navigate('/articles')} className="btn-back">
          ← Back to Articles
        </button>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="article-detail-page not-found">
        <p>Article not found.</p>
        <button onClick={() => navigate('/articles')} className="btn-back">
          ← Back to Articles
        </button>
      </div>
    );
  }

  return (
    <div className="article-detail-page">
      {/* Back Button */}
      <button onClick={() => navigate('/articles')} className="btn-back-top">
        ← Back to Articles
      </button>

      {/* Article Header */}
      <div className="article-detail-header">
        <div className="article-meta-top">
          <span className="author-role-badge">
            {article.author_role === 'professional' ? '👨‍⚕️ Professional' : '👤 Parent'}
          </span>
          <span className="article-date">
            Published {new Date(article.published_at || article.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </span>
        </div>
        <BookmarkButton articleId={article.id} currentUserRole={(user?.role || '').toLowerCase()} />

        <h1 className="article-detail-title">{article.title}</h1>

        <div className="article-author-section">
          <div className="author-info">
            <h3 className="author-name">By {article.author_name || article.author_full_name}</h3>
            <p className="author-role-text">
              {article.author_role === 'professional'
                ? 'Expert Contributor' 
                : 'Community Contributor'}
            </p>
          </div>
        </div>

        {article.tags_list && article.tags_list.length > 0 && (
          <div className="article-tags-section">
            {article.tags_list.map((tag, idx) => (
              <span key={idx} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Clinical Disclaimer */}
      <div className="clinical-disclaimer">
        <div className="disclaimer-icon">ⓘ</div>
        <div className="disclaimer-content">
          <strong>Educational Content Notice:</strong>
          <p>
            This article is for educational purposes only and does not replace professional 
            medical or psychological advice. If you have concerns about a child's mental health, 
            please consult with a qualified healthcare professional.
          </p>
        </div>
      </div>

      {/* Article Content */}
      <div className="article-detail-content">
        {article.summary && (
          <div className="article-summary-box">
            {article.summary}
          </div>
        )}

        <div className="article-body">
          {/* Render content with basic formatting */}
          {article.content.split('\n\n').map((paragraph, idx) => (
            <p key={idx} className="content-paragraph">
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      {/* End Disclaimer */}
      <div className="article-end-disclaimer">
        <p>
          <strong>Educational content only.</strong> Not a substitute for professional care.
        </p>
        <p>
          If you or someone you know is in crisis, please reach out to a mental health professional 
          or contact the Crisis Text Line at 741741.
        </p>
      </div>

      <div style={{ marginTop: 28 }}>
        <ArticleCommentForm
          articleId={article.id}
          currentUserRole={(user?.role || '').toLowerCase()}
          onCommentPosted={() => setCommentRefreshKey((v) => v + 1)}
        />
      </div>

      <div style={{ marginTop: 20 }}>
        <ArticleCommentList
          key={commentRefreshKey}
          articleId={article.id}
          currentUserRole={(user?.role || '').toLowerCase()}
        />
      </div>

      {/* Article Stats */}
      <div className="article-stats">
        <span>👁️ {article.views_count} views</span>
        <span>📅 Updated {new Date(article.updated_at).toLocaleDateString()}</span>
      </div>

      {/* Back Button - Bottom */}
      <div className="article-footer-nav">
        <button onClick={() => navigate('/articles')} className="btn-back">
          ← Back to Articles
        </button>
      </div>
    </div>
  );
};

export default ArticleDetailPage;
