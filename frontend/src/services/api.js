import axios from 'axios';

// Base URL for Node.js/Express backend
const BASE_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:4000'}/api`;

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30 seconds timeout for file uploads
});

// Request interceptor to add auth token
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

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
  changePassword: (passwordData) => api.post('/auth/change-password', passwordData),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

// Resume API
export const resumeAPI = {
  uploadResume: (formData) => {
    const config = { headers: { 'Content-Type': 'multipart/form-data' } };
    return api.post('/resumes', formData, config);
  },

  getResumes: async (params = {}) => {
    const res = await api.get('/resumes', { params });
    return res.data.resumes; // Updated for new backend structure
  },

  getResume: (id) => api.get(`/resumes/${id}`),

  updateResume: (id, resumeData) => api.put(`/resumes/${id}`, resumeData),

  deleteResume: (id) => api.delete(`/resumes/${id}`),

  searchResumes: async (query, filters = {}, limit = 10) => {
    const res = await api.post('/resumes/search', { query, filters, limit });
    return res.data.results;
  },
};

// Job API
export const jobAPI = {
  createJob: (jobData) => api.post('/jobs', jobData),

  getJobs: (params = {}) => api.get('/jobs', { params }),
  
  getJob: (id) => api.get(`/jobs/${id}`),
  
  updateJob: (id, jobData) => api.put(`/jobs/${id}`, jobData),
  
  deleteJob: (id) => api.delete(`/jobs/${id}`),
  
  matchJob: (jobId, limit = 10, minScore = 0.1) => 
    api.post(`/jobs/${jobId}/match`, { limit, minScore }),
    
  getJobMatches: (jobId, params = {}) => api.get(`/jobs/${jobId}/matches`, { params }),
};

export default api;
