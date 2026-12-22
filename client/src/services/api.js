import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 45000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('marketsignal_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

export const authAPI = {
  getConfig: () => api.get('/auth/config'),
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  guestLogin: () => api.post('/auth/guest-login'),
  me: () => api.get('/auth/me'),
  listUsers: () => api.get('/auth/users'),
  updateUserRole: (id, role) => api.patch(`/auth/users/${id}/role`, { role })
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getCharts: () => api.get('/dashboard/charts'),
  getRecentSignals: (limit = 8) => api.get(`/dashboard/recent-signals?limit=${limit}`)
};

export const discoveryAPI = {
  startScan: (payload) => api.post('/discovery/start-scan', payload),
  quickScan: (keyword) => api.post('/discovery/quick-scan', { keyword }),
  getScanStatus: (scanId) => api.get(`/discovery/status/${scanId}`),
  getHistory: (limit = 15) => api.get(`/discovery/history?limit=${limit}`),
  streamUrl: (scanId) => `/api/discovery/stream/${scanId}`
};

export const trendsAPI = {
  getAll: (params = {}) => api.get('/trends', { params }),
  getById: (id) => api.get(`/trends/${id}`),
  compare: (ids = []) => api.get(`/trends/compare?ids=${encodeURIComponent(ids.join(','))}`),
  update: (id, data) => api.put(`/trends/${id}`, data),
  addNote: (id, data) => api.post(`/trends/${id}/notes`, data),
  deleteNote: (id, noteId) => api.delete(`/trends/${id}/notes/${noteId}`),
  delete: (id) => api.delete(`/trends/${id}`),
  exportCsvUrl: () => '/api/trends/export/csv'
};

export const competitorsAPI = {
  getAll: () => api.get('/competitors'),
  add: (data) => api.post('/competitors', data),
  scan: (id) => api.post(`/competitors/${id}/scan`),
  delete: (id) => api.delete(`/competitors/${id}`)
};

export const reportsAPI = {
  getInsights: () => api.get('/reports/insights'),
  generate: () => api.post('/reports/generate'),
  getAll: () => api.get('/reports'),
  getById: (id) => api.get(`/reports/${id}`),
  exportUrl: (id, format = 'md') => `/api/reports/${id}/export?format=${format}`,
  delete: (id) => api.delete(`/reports/${id}`)
};

export const sourcesAPI = {
  getAll: () => api.get('/sources'),
  add: (data) => api.post('/sources', data),
  toggle: (id) => api.patch(`/sources/${id}/toggle`),
  scan: (id) => api.post(`/sources/${id}/scan`),
  delete: (id) => api.delete(`/sources/${id}`)
};

export const signalsAPI = {
  getAll: (params = {}) => api.get('/signals', { params }),
  getById: (id) => api.get(`/signals/${id}`),
  exportCsvUrl: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'ALL')
    ).toString();
    return `/api/signals/export/csv${qs ? `?${qs}` : ''}`;
  }
};

export const agentAPI = {
  listSessions: () => api.get('/agent/sessions'),
  getSession: (id) => api.get(`/agent/sessions/${id}`),
  runAutonomous: (payload) => api.post('/agent/autonomous', payload),
  sendChat: (payload) => api.post('/agent/chat', payload),
  deleteSession: (id) => api.delete(`/agent/sessions/${id}`),
  streamUrl: (sessionId) => `/api/agent/stream/${sessionId}`
};

export const alertsAPI = {
  getRules: () => api.get('/alerts/rules'),
  createRule: (data) => api.post('/alerts/rules', data),
  toggleRule: (id) => api.patch(`/alerts/rules/${id}/toggle`),
  deleteRule: (id) => api.delete(`/alerts/rules/${id}`),
  getEvents: (limit = 40) => api.get(`/alerts/events?limit=${limit}`),
  markRead: (id) => api.patch(`/alerts/events/${id}/read`),
  markAllRead: () => api.post('/alerts/events/read-all'),
  testWebhook: (webhookUrl) => api.post('/alerts/test-webhook', { webhookUrl })
};

export const schedulerAPI = {
  getStatus: () => api.get('/scheduler/status'),
  updateConfig: (data) => api.put('/scheduler/config', data),
  runNow: () => api.post('/scheduler/run-now')
};

export const systemAPI = {
  getStatus: () => api.get('/system/status'),
  updateKeys: (keys) => api.post('/system/keys', keys),
  liveSync: () => api.post('/system/live-sync'),
  resetSeed: () => api.post('/system/reset-seed')
};

export default api;
