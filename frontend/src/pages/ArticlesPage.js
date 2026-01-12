import React from 'react';
import { useQuery } from 'react-query';
import api from '../services/api';
import './ArticlesPage.css';

const ArticlesPage = () => {
  const { data: articles, isLoading } = useQuery(
    'articles',
    () => api.get('/api/articles/').then(res => res.data)
  );

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="articles-page">
      <div className="container">
        <h1 className="page-title">Expert Articles 📚</h1>
        <p>Resources and insights from mental health professionals</p>
        
        {articles && articles.length > 0 ? (
          <div className="articles-list">
            {articles.map((article) => (
              <article key={article.id} className="article-card">
                <h3>{article.title}</h3>
                <p className="article-author">By {article.author_name}</p>
                {article.summary && <p className="article-summary">{article.summary}</p>}
                <div className="article-meta">
                  <span>👁️ {article.views_count} views</span>
                  {article.tags && article.tags.length > 0 && (
                    <div className="article-tags">
                      {article.tags.map((tag, idx) => (
                        <span key={idx} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="articles-list sample-list">
            <article className="article-card">
              <h3>Helping Your Child Name Their Emotions</h3>
              <p className="article-author">By Dr. Anita Rao</p>
              <p className="article-summary">Simple strategies to help kids identify and talk about feelings.</p>
            </article>
            <article className="article-card">
              <h3>5 Calming Exercises for Children</h3>
              <p className="article-author">By Sarah James, LMFT</p>
              <p className="article-summary">Practical breathing and grounding techniques to practice together.</p>
            </article>
            <article className="article-card">
              <h3>Building Emotional Resilience</h3>
              <p className="article-author">By Dr. K. Patel</p>
              <p className="article-summary">Guidance for parents supporting kids through big feelings.</p>
            </article>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArticlesPage;






