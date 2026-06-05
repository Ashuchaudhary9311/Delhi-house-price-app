/**
 * api.js  –  Centralised Axios instance and API call helpers.
 *
 * All REST calls go through this module so the base URL is defined once.
 * The proxy field in package.json forwards /api/* to Django during development.
 */

import axios from 'axios';

// Base URL – in production, point to your deployed Django hostname
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 120000,   // 2 minutes (training can take time)
});

// ─── API helpers ─────────────────────────────────────────────────────────────

/** Trigger model training on the backend */
export const trainModel = () => api.post('/api/train/');

/**
 * Send feature values and receive a price prediction.
 * @param {Object} features  validated form data
 */
export const predictPrice = (features) => api.post('/api/predict/', features);

/** Fetch model metadata (name, scores, feature importance) */
export const getModelInfo = () => api.get('/api/model-info/');

export default api;
