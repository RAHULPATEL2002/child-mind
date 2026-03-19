/**
 * Article + Forum API service
 */
import api from './api';

const ARTICLES_ENDPOINT = '/api/articles';

const normalizeTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.filter(Boolean).map((v) => String(v).trim()).filter(Boolean);
  return String(tags)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

export const getArticles = async (params = {}) => {
  const response = await api.get(`${ARTICLES_ENDPOINT}/`, { params });
  return response.data;
};

export const getArticleBySlug = async (lookup) => {
  const response = await api.get(`${ARTICLES_ENDPOINT}/${lookup}/`);
  return response.data;
};

export const createArticle = async (articleData) => {
  const payload = {
    ...articleData,
    tags: normalizeTags(articleData.tags),
  };
  const response = await api.post(`${ARTICLES_ENDPOINT}/`, payload);
  return response.data;
};

export const updateArticle = async (articleIdOrSlug, updateData) => {
  const payload = {
    ...updateData,
  };
  if (updateData.tags !== undefined) {
    payload.tags = normalizeTags(updateData.tags);
  }
  const response = await api.patch(`${ARTICLES_ENDPOINT}/${articleIdOrSlug}/`, payload);
  return response.data;
};

export const deleteArticle = async (articleIdOrSlug) => {
  await api.delete(`${ARTICLES_ENDPOINT}/${articleIdOrSlug}/`);
};

export const publishArticle = async (articleIdOrSlug) => {
  const response = await api.post(`${ARTICLES_ENDPOINT}/${articleIdOrSlug}/publish/`, {});
  return response.data;
};

export const unpublishArticle = async (articleIdOrSlug) => {
  const response = await api.post(`${ARTICLES_ENDPOINT}/${articleIdOrSlug}/unpublish/`, {});
  return response.data;
};

export const incrementArticleViews = async (articleIdOrSlug) => {
  const response = await api.post(`${ARTICLES_ENDPOINT}/${articleIdOrSlug}/increment_views/`, {});
  return response.data;
};

export const getArticleComments = async (articleId) => {
  const response = await api.get(`${ARTICLES_ENDPOINT}/${articleId}/comments/`);
  return response.data;
};

export const createComment = async (articleId, commentData) => {
  const response = await api.post(`${ARTICLES_ENDPOINT}/${articleId}/comments/`, commentData);
  return response.data;
};

export const deleteComment = async (articleId, commentId) => {
  await api.delete(`${ARTICLES_ENDPOINT}/${articleId}/comments/${commentId}/`);
};

export const getMyBookmarks = async () => {
  const response = await api.get('/api/bookmarks/');
  return response.data;
};

export const toggleBookmark = async (articleId) => {
  const response = await api.post('/api/bookmarks/toggle/', { article_id: articleId });
  return response.data;
};

export const isArticleBookmarked = async (articleId) => {
  try {
    const bookmarks = await getMyBookmarks();
    const rows = Array.isArray(bookmarks) ? bookmarks : (bookmarks.results || []);
    return rows.some((row) => row.article?.id === articleId || row.article_id === articleId);
  } catch (error) {
    return false;
  }
};

export const getProfessionalStatus = async () => {
  const response = await api.get('/api/verification/');
  return response.data;
};

export const submitProfessionalVerification = async (credentials) => {
  const response = await api.post('/api/verification/', credentials);
  return response.data;
};

export const updateProfessionalProfile = async (profileId, updateData) => {
  const response = await api.patch(`/api/verification/${profileId}/`, updateData);
  return response.data;
};

const articleApi = {
  getArticles,
  getArticleBySlug,
  createArticle,
  updateArticle,
  deleteArticle,
  publishArticle,
  unpublishArticle,
  incrementArticleViews,
  getArticleComments,
  createComment,
  deleteComment,
  getMyBookmarks,
  toggleBookmark,
  isArticleBookmarked,
  getProfessionalStatus,
  submitProfessionalVerification,
  updateProfessionalProfile,
};

export default articleApi;
