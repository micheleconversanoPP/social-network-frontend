import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Utenti
export const getUtenti = () => api.get('/utenti');
export const getUtente = (id) => api.get(`/utenti/${id}`);
export const createUtente = (data) => api.post('/utenti', data);
export const updateUtente = (id, data) => api.put(`/utenti/${id}`, data);
export const deleteUtente = (id) => api.delete(`/utenti/${id}`);

// Posts
export const getTimeline = () => api.get('/timeline');
export const getPosts = () => api.get('/posts');
export const getPost = (id) => api.get(`/posts/${id}`);
export const createPost = (data) => api.post('/posts', data);
export const updatePost = (id, data) => api.put(`/posts/${id}`, data);
export const deletePost = (id) => api.delete(`/posts/${id}`);
export const likePost = (id) => api.patch(`/posts/${id}/like`);

export default api;