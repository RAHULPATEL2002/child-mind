import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as articleApi from '../services/articleApi';
import '../styles/ArticlesPage.css';

const ArticlesPage = () => {
  const navigate = useNavigate();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setCurrentUser(JSON.parse(userStr));
  }, []);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = {};
        if (searchTerm) params.search = searchTerm;
        if (filterRole !== 'all') params.author_role = filterRole;
        const response = await articleApi.getArticles(params);
        const rows = response?.results || response;
        setArticles(Array.isArray(rows) ? rows : []);
      } catch (err) {
        setError('Failed to load articles. Please try again later.');
        setArticles([]);
      } finally {
        setLoading(false);
      }
    };
    fetchArticles();
  }, [searchTerm, filterRole]);

  const canCreateArticle =
    currentUser && (currentUser.role === 'professional' || currentUser.role === 'parent');

  return (
    <div className="articles-page">
      <div className="articles-header">
        <h1>Expert Articles & Resources</h1>
        <p className="articles-subtitle">
          Psychology-safe educational content for children and families.
        </p>
        <div className="clinical-disclaimer-banner">
          <strong>Educational Content Only:</strong> These articles are for learning and support.
          This platform does not replace licensed medical care.
        </div>
      </div>

      {canCreateArticle && (
        <div className="create-article-section">
          <button className="btn-create-article" onClick={() => navigate('/articles/create')}>
            ✍️ Write an Article
          </button>
          <p className="creation-note">
            {currentUser.role === 'professional'
              ? 'Approved professionals can publish guidance directly.'
              : 'Parent articles are submitted for review.'}
          </p>
        </div>
      )}

      <div className="articles-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 Search articles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-box">
          <label htmlFor="role-filter">Filter by Author:</label>
          <select
            id="role-filter"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Authors</option>
            <option value="professional">Professional</option>
            <option value="parent">Parent</option>
          </select>
        </div>
      </div>

      {loading && (
        <div className="articles-loading">
          <p>Loading articles...</p>
        </div>
      )}

      {error && (
        <div className="articles-error">
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && articles.length > 0 && (
        <div className="articles-grid">
          {articles.map((article) => (
            <div
              key={article.id}
              className="article-card"
              onClick={() => navigate(`/articles/${article.slug}`)}
            >
              <div className="article-header">
                <h3 className="article-title">{article.title}</h3>
                <span className="article-role-badge">
                  {article.author_role === 'professional' ? '👨‍⚕️' : '👤'} {article.author_role}
                </span>
              </div>

              <p className="article-author">By {article.author_name || article.author_full_name}</p>
              <p className="article-summary">{article.summary}</p>

              <div className="article-footer">
                <div className="article-tags">
                  {(article.tags_list || []).slice(0, 3).map((tag, idx) => (
                    <span key={idx} className="tag">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="article-meta">
                  <span className="view-count">👁️ {article.read_count ?? article.views_count ?? 0}</span>
                  <span className="read-more">Read more →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && articles.length === 0 && (
        <div className="articles-empty">
          <p>No articles found.</p>
          {searchTerm && <p>Try adjusting your search terms.</p>}
        </div>
      )}
    </div>
  );
};

export default ArticlesPage;
