import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Optionally redirect to login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Menu API
export const menuAPI = {
  getCategories: () => api.get('/menu/categories'),
  getItems: (params) => api.get('/menu/items', { params }),
  getAllItems: () => api.get('/menu/items/all'),
  getItem: (id) => api.get(`/menu/items/${id}`),
  createItem: (data) => api.post('/menu/items', data),
  updateItem: (id, data) => api.put(`/menu/items/${id}`, data),
  deleteItem: (id) => api.delete(`/menu/items/${id}`),
  createCategory: (data) => api.post('/menu/categories', data),
  updateCategory: (id, data) => api.put(`/menu/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/menu/categories/${id}`),
};

// Orders API
export const ordersAPI = {
  create: (data) => api.post('/orders', data),
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  cancel: (id) => api.put(`/orders/${id}/cancel`),
};

// Payments API
export const paymentsAPI = {
  process: (data) => api.post('/payments', data),
  getByOrder: (orderId) => api.get(`/payments/${orderId}`),
};

// Analytics API
export const analyticsAPI = {
  getOverview: (period = 30) => api.get('/analytics/overview', { params: { period } }),
  getSales: (period = 30) => api.get('/analytics/sales', { params: { period } }),
  getPopularItems: (period = 30, limit = 10) => api.get('/analytics/popular-items', { params: { period, limit } }),
  getRevenueByCategory: (period = 30) => api.get('/analytics/revenue-by-category', { params: { period } }),
};

// Allergens API
export const allergensAPI = {
  // Get all recognized allergens
  getAllergens: () => api.get('/allergens'),
  // Get user's allergen preferences
  getUserAllergens: () => api.get('/allergens/user'),
  // Set/update user's allergen preferences
  setUserAllergens: (allergens) => api.post('/allergens/user', { allergens }),
  // Clear user's allergen preferences
  clearUserAllergens: () => api.delete('/allergens/user'),
  // Get menu filtered by user's allergens
  getFilteredMenu: () => api.get('/allergens/menu'),
  // Check if a specific item contains user's allergens
  checkItem: (itemId) => api.get(`/allergens/check/${itemId}`),
};

// Recommendations API
export const recommendationsAPI = {
  // Get personalized recommendations (requires auth)
  getRecommendations: (params) => api.get('/recommendations', { params }),
  // Get popular items (no auth required)
  getPopular: (params) => api.get('/recommendations/popular', { params }),
  // Get trending items
  getTrending: (params) => api.get('/recommendations/trending', { params }),
  // Submit feedback on a recommendation
  submitFeedback: (data) => api.post('/recommendations/feedback', data),
  // Rate a menu item
  rateItem: (data) => api.post('/recommendations/rate', data),
  // Get ratings for a specific item
  getItemRatings: (itemId, params) => api.get(`/recommendations/ratings/${itemId}`, { params }),
  // Get current user's ratings
  getUserRatings: () => api.get('/recommendations/user-ratings'),
};

export default api;
