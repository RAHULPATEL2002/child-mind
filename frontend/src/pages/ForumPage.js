import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import './ForumPage.css';

const FORUM_CATEGORIES = [
  { value: 'parenting', label: 'Parenting' },
  { value: 'emotions', label: 'Emotions' },
  { value: 'school_stress', label: 'School & Stress' },
  { value: 'professional_advice', label: 'Professional Advice' },
];

const ForumPage = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const role = (user?.role || '').toLowerCase();
  const canPost = role === 'parent' || role === 'professional';
  const [canMarkGuidance, setCanMarkGuidance] = useState(false);

  const [form, setForm] = useState({
    title: '',
    body: '',
    category: 'parenting',
    is_guidance: false,
  });
  const [replyDrafts, setReplyDrafts] = useState({});

  const { data: postsResponse, isLoading } = useQuery(
    ['forum-posts'],
    () => api.get('/api/forum/posts/').then((res) => res.data)
  );

  const posts = useMemo(
    () => (Array.isArray(postsResponse) ? postsResponse : (postsResponse?.results || [])),
    [postsResponse]
  );

  useEffect(() => {
    let mounted = true;
    if (role !== 'professional') {
      setCanMarkGuidance(false);
      return () => {
        mounted = false;
      };
    }

    api
      .get('/api/verification/')
      .then((res) => {
        if (!mounted) return;
        const profiles = Array.isArray(res.data) ? res.data : (res.data?.results || []);
        const profile = profiles[0] || null;
        const status = (profile?.verification_status || '').toLowerCase();
        const approved = !!profile && (profile.is_approved === true || status === 'approved' || status === 'verified');
        setCanMarkGuidance(approved);
      })
      .catch(() => {
        if (mounted) setCanMarkGuidance(false);
      });

    return () => {
      mounted = false;
    };
  }, [role]);

  const createPostMutation = useMutation(
    (payload) => api.post('/api/forum/posts/', payload),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['forum-posts']);
        setForm({ title: '', body: '', category: 'parenting', is_guidance: false });
        toast.success('Discussion submitted.');
      },
      onError: (err) => {
        toast.error(err?.response?.data?.detail || 'Could not submit discussion.');
      },
    }
  );

  const createReplyMutation = useMutation(
    ({ postId, payload }) => api.post('/api/forum/comments/', { post: postId, ...payload }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['forum-posts']);
        toast.success('Reply submitted.');
      },
      onError: (err) => {
        toast.error(err?.response?.data?.detail || 'Could not submit reply.');
      },
    }
  );

  const reportPostMutation = useMutation(
    (postId) => api.post(`/api/forum/posts/${postId}/report/`),
    {
      onSuccess: () => {
        toast.success('Post reported for moderator review.');
      },
      onError: () => {
        toast.error('Could not report this post right now.');
      },
    }
  );

  const reportCommentMutation = useMutation(
    (commentId) => api.post(`/api/forum/comments/${commentId}/report/`),
    {
      onSuccess: () => {
        toast.success('Reply reported for moderator review.');
      },
      onError: () => {
        toast.error('Could not report this reply right now.');
      },
    }
  );

  const handlePostSubmit = (e) => {
    e.preventDefault();
    if (!canPost) return;
    if (form.title.trim().length < 5 || form.body.trim().length < 10) {
      toast.error('Please enter a title and a meaningful message.');
      return;
    }
    const payload = {
      ...form,
      is_guidance: role === 'professional' && canMarkGuidance ? !!form.is_guidance : false,
    };
    createPostMutation.mutate(payload);
  };

  const handleReplySubmit = (e, post) => {
    e.preventDefault();
    const draft = replyDrafts[post.id] || { body: '', is_guidance: false, parent: null };
    if (!canPost || post.status === 'locked') return;
    if ((draft.body || '').trim().length < 3) {
      toast.error('Reply must be at least 3 characters.');
      return;
    }
    createReplyMutation.mutate({
      postId: post.id,
      payload: {
        body: draft.body,
        parent: draft.parent || null,
        is_guidance: role === 'professional' && canMarkGuidance ? !!draft.is_guidance : false,
      },
    });
    setReplyDrafts((prev) => ({ ...prev, [post.id]: { body: '', is_guidance: false, parent: null } }));
  };

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="forum-page">
      <div className="container">
        <h1 className="page-title">Community Forum</h1>
        <p>Supportive conversations for parents and professionals. This space is moderated for safety.</p>

        <div className="clinical-disclaimer-banner" style={{ marginBottom: 16 }}>
          <strong>Safety Notice:</strong> This forum does not replace professional care.
        </div>

        {canPost ? (
          <form onSubmit={handlePostSubmit} className="post-card" style={{ marginBottom: 20 }}>
            <h3>Start a Discussion</h3>
            <input
              type="text"
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
            <textarea
              placeholder="Write a supportive message..."
              rows={4}
              value={form.body}
              onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              >
                {FORUM_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              {role === 'professional' && canMarkGuidance && (
                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={!!form.is_guidance}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_guidance: e.target.checked }))}
                  />
                  Mark as guidance
                </label>
              )}
              {role === 'professional' && !canMarkGuidance && (
                <span style={{ fontSize: 12, color: '#6b7280' }}>
                  Guidance badge becomes available after profile approval.
                </span>
              )}
              <button type="submit" disabled={createPostMutation.isLoading}>
                {createPostMutation.isLoading ? 'Submitting...' : 'Post'}
              </button>
            </div>
          </form>
        ) : (
          <div className="post-card" style={{ marginBottom: 20 }}>
            <p>Children can read forum discussions but cannot post or reply.</p>
          </div>
        )}

        <div className="posts-list">
          {posts.map((post) => {
            const replyDraft = replyDrafts[post.id] || { body: '', is_guidance: false, parent: null };
            return (
              <div key={post.id} className="post-card">
                <h3>{post.title}</h3>
                <p className="post-author">
                  By {post.author_name} | {post.category?.replace('_', ' ')}
                  {post.is_guidance ? ' | Professional Guidance' : ''}
                </p>
                <p className="post-content">{post.body || post.content}</p>
                <div className="post-meta">
                  <span>{post.comments_count || 0} comments</span>
                  <span>{post.likes_count || 0} likes</span>
                  <span>{post.views_count || 0} views</span>
                  <span>{post.status === 'locked' ? 'Locked' : 'Active'}</span>
                  <span>{post.is_moderated ? 'Moderated' : 'Pending moderation'}</span>
                  {(role === 'parent' || role === 'professional') && (
                    <button
                      type="button"
                      onClick={() => reportPostMutation.mutate(post.id)}
                      disabled={reportPostMutation.isLoading}
                    >
                      Report
                    </button>
                  )}
                </div>

                {(post.comments || []).length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    {(post.comments || []).map((comment) => (
                      <div key={comment.id} style={{ borderTop: '1px solid #eee', paddingTop: 8, marginTop: 8 }}>
                        <strong>{comment.author_name}</strong>: {comment.body || comment.content}
                        {comment.is_guidance ? ' (Guidance)' : ''}
                        {(role === 'parent' || role === 'professional') && (
                          <button
                            type="button"
                            onClick={() => reportCommentMutation.mutate(comment.id)}
                            disabled={reportCommentMutation.isLoading}
                            style={{ marginLeft: 8 }}
                          >
                            Report
                          </button>
                        )}
                        {(comment.replies || []).map((reply) => (
                          <div key={reply.id} style={{ marginLeft: 16, marginTop: 6 }}>
                            <strong>{reply.author_name}</strong>: {reply.body}
                            {reply.is_guidance ? ' (Guidance)' : ''}
                            {(role === 'parent' || role === 'professional') && (
                              <button
                                type="button"
                                onClick={() => reportCommentMutation.mutate(reply.id)}
                                disabled={reportCommentMutation.isLoading}
                                style={{ marginLeft: 8 }}
                              >
                                Report
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {canPost && post.status !== 'locked' && (
                  <form onSubmit={(e) => handleReplySubmit(e, post)} style={{ marginTop: 12 }}>
                    <textarea
                      rows={2}
                      placeholder="Write a reply..."
                      value={replyDraft.body}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [post.id]: { ...replyDraft, body: e.target.value },
                        }))
                      }
                    />
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {role === 'professional' && canMarkGuidance && (
                        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            type="checkbox"
                            checked={!!replyDraft.is_guidance}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [post.id]: { ...replyDraft, is_guidance: e.target.checked },
                              }))
                            }
                          />
                          Guidance
                        </label>
                      )}
                      <button type="submit" disabled={createReplyMutation.isLoading}>
                        Reply
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ForumPage;
