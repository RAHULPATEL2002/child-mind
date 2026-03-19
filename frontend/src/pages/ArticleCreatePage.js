/**
 * ArticleCreatePage Component
 * Allows professionals and verified parents to create articles
 * Professionals: Published immediately
 * Parents: Draft (pending admin review)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as articleApi from '../services/articleApi';
import '../styles/ArticleCreatePage.css';

const ArticleCreatePage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    tags: '',
  });

  // Get current user
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }

    const user = JSON.parse(userStr);

    // Only professionals and parents can create
    if (user.role !== 'professional' && user.role !== 'parent') {
      navigate('/articles');
      return;
    }

    setCurrentUser(user);
  }, [navigate]);

  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    setFormData({
      ...formData,
      title,
      slug: generateSlug(title),
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const validateContent = (content) => {
    const forbiddenTerms = [
      'diagnosis',
      'medical treatment',
      'medication',
      'prescription',
      'disorder diagnosis',
      'clinical disorder',
      'mental illness',
    ];

    const contentLower = content.toLowerCase();
    for (const term of forbiddenTerms) {
      if (contentLower.includes(term)) {
        return {
          valid: false,
          message: `Article content cannot contain "${term}". Use psychology-safe language only.`,
        };
      }
    }

    return { valid: true };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.summary.trim()) {
      setError('Summary is required');
      return;
    }

    if (!formData.content.trim()) {
      setError('Content is required');
      return;
    }

    // Validate content safety
    const validation = validateContent(formData.content);
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const articleData = {
        title: formData.title,
        slug: formData.slug,
        summary: formData.summary,
        content: formData.content,
        tags: formData.tags,
      };

      const response = await articleApi.createArticle(articleData);

      setSuccess(true);
      setFormData({
        title: '',
        slug: '',
        summary: '',
        content: '',
        tags: '',
      });

      // Redirect to article detail after 2 seconds
      setTimeout(() => {
        navigate(`/articles/${response.slug}`);
      }, 1500);
    } catch (err) {
      console.error('Error creating article:', err);
      setError(
        err.response?.data?.detail ||
        'Failed to create article. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return <div>Loading...</div>;
  }

  const isProfessional = currentUser.role === 'professional';

  return (
    <div className="article-create-page">
      {/* Header */}
      <div className="create-header">
        <button className="btn-back" onClick={() => navigate('/articles')}>
          ← Back to Articles
        </button>
        <h1>✍️ Write an Article</h1>
        <p className="create-subtitle">
          Share your psychology-safe insights with our community
        </p>
      </div>

      {/* Info Banner */}
      <div className="create-info-banner">
        <span className="user-role">
          {isProfessional ? '👨‍⚕️ Professional' : '👤 Parent Contributor'}
        </span>
        <p>
          {isProfessional
            ? 'Your article will be published immediately to the community.'
            : 'Your article will be submitted for admin review before publishing.'}
        </p>
      </div>

      {/* Success Message */}
      {success && (
        <div className="success-message">
          ✓ Article created successfully! Redirecting...
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="error-message">
          ✕ {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="create-form">
        {/* Title */}
        <div className="form-group">
          <label htmlFor="title">Article Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleTitleChange}
            placeholder="e.g., Helping Your Child Name Their Emotions"
            maxLength={255}
            required
            disabled={loading}
          />
          <span className="char-count">
            {formData.title.length}/255
          </span>
        </div>

        {/* Slug (auto-generated) */}
        <div className="form-group">
          <label htmlFor="slug">URL Slug (auto-generated)</label>
          <input
            type="text"
            id="slug"
            name="slug"
            value={formData.slug}
            onChange={handleChange}
            placeholder="helping-your-child-name-emotions"
            maxLength={255}
            disabled={loading}
          />
          <p className="field-hint">
            Auto-generated from title. Edit if needed.
          </p>
        </div>

        {/* Summary */}
        <div className="form-group">
          <label htmlFor="summary">Summary *</label>
          <textarea
            id="summary"
            name="summary"
            value={formData.summary}
            onChange={handleChange}
            placeholder="Brief overview of your article (shown in article lists)"
            rows={3}
            maxLength={500}
            required
            disabled={loading}
          />
          <span className="char-count">
            {formData.summary.length}/500
          </span>
        </div>

        {/* Content */}
        <div className="form-group">
          <label htmlFor="content">Article Content *</label>
          <textarea
            id="content"
            name="content"
            value={formData.content}
            onChange={handleChange}
            placeholder="Write your psychology-safe article here... (separate paragraphs with blank lines)"
            rows={12}
            required
            disabled={loading}
          />
          <p className="field-hint">
            ⚠️ Keep language psychology-safe. Avoid: diagnosis, treatment plans, medication advice.
          </p>
        </div>

        {/* Tags */}
        <div className="form-group">
          <label htmlFor="tags">Tags (comma-separated)</label>
          <input
            type="text"
            id="tags"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            placeholder="e.g., emotions, parenting, child-development"
            disabled={loading}
          />
          <p className="field-hint">
            Tags help users find your article. Use 3-5 relevant tags.
          </p>
        </div>

        {/* Clinical Disclaimer */}
        <div className="content-guidelines">
          <h3>📋 Content Guidelines</h3>
          <ul>
            <li>✓ Use psychology-safe, normalizing language</li>
            <li>✓ Include evidence-based information</li>
            <li>✓ Focus on practical, actionable advice</li>
            <li>✓ Include a disclaimer that content is educational</li>
            <li>✗ NO diagnosis or medical advice</li>
            <li>✗ NO treatment recommendations</li>
            <li>✗ NO medication guidance</li>
            <li>✗ NO diagnostic terminology</li>
          </ul>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn-submit"
            disabled={loading || !formData.title.trim() || !formData.summary.trim() || !formData.content.trim()}
          >
            {loading ? 'Publishing...' : `Publish Article`}
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate('/articles')}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default ArticleCreatePage;
