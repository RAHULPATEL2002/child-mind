import React from 'react';
import { useQuery } from 'react-query';
import api from '../services/api';
import './ForumPage.css';

const ForumPage = () => {
  const { data: posts, isLoading } = useQuery(
    'forum-posts',
    () => api.get('/api/forum/posts/').then(res => res.data)
  );

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="forum-page">
      <div className="container">
        <h1 className="page-title">Community Forum 💬</h1>
        <p>Connect with other parents and educators</p>
        
        {posts && posts.length > 0 ? (
          <div className="posts-list">
            {posts.map((post) => (
              <div key={post.id} className="post-card">
                <h3>{post.title}</h3>
                <p className="post-author">By {post.author_name}</p>
                <p className="post-content">{post.content.substring(0, 200)}...</p>
                <div className="post-meta">
                  <span>💬 {post.comments_count} comments</span>
                  <span>👍 {post.likes_count} likes</span>
                  <span>👁️ {post.views_count} views</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="posts-list sample-threads">
            <div className="post-card">
              <h3>How to help my child sleep better?</h3>
              <p className="post-author">By Priya K.</p>
              <p className="post-content">My child has trouble settling at night — what routines have worked for you?</p>
              <div className="post-meta"><span>💬 12 comments</span><span>👍 34 likes</span></div>
            </div>

            <div className="post-card">
              <h3>Favorite calming games for kids</h3>
              <p className="post-author">By Marcus L.</p>
              <p className="post-content">Looking for quick games to help kids refocus at school or home.</p>
              <div className="post-meta"><span>💬 8 comments</span><span>👍 21 likes</span></div>
            </div>

            <div className="post-card">
              <h3>Resources for starting conversations about feelings</h3>
              <p className="post-author">By Aisha R.</p>
              <p className="post-content">Open-ended questions and activities that helped us talk more about emotions.</p>
              <div className="post-meta"><span>💬 5 comments</span><span>👍 14 likes</span></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForumPage;






