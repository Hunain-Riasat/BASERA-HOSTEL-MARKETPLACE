import api from './api';

const unwrap = (p) => p.then((r) => r.data);

export const authApi = {
  register: (d) => unwrap(api.post('/auth/register', d)),
  login: (d) => unwrap(api.post('/auth/login', d)),
  me: () => unwrap(api.get('/auth/me')),
  logout: () => unwrap(api.post('/auth/logout')),
  updateProfile: (d) => unwrap(api.put('/auth/profile', d)),
  changePassword: (d) => unwrap(api.put('/auth/password', d)),
  forgot: (d) => unwrap(api.post('/auth/forgot-password', d)),
  reset: (token, d) => unwrap(api.post(`/auth/reset-password/${token}`, d)),
};
export const studentApi = {
  list: (params) => unwrap(api.get('/students', { params })),
  get: (id) => unwrap(api.get(`/students/${id}`)),
  create: (d) => unwrap(api.post('/students', d)),
  update: (id, d) => unwrap(api.put(`/students/${id}`, d)),
  remove: (id) => unwrap(api.delete(`/students/${id}`)),
};
export const postApi = {
  list: (params) => unwrap(api.get('/posts', { params })),
  create: (d) => unwrap(api.post('/posts', d)),
  update: (id, d) => unwrap(api.put(`/posts/${id}`, d)),
  remove: (id) => unwrap(api.delete(`/posts/${id}`)),
};
export const hostelApi = {
  list: (params) => unwrap(api.get('/hostels', { params })),
  get: (id) => unwrap(api.get(`/hostels/${id}`)),
  create: (d) => unwrap(api.post('/hostels', d)),
  update: (id, d) => unwrap(api.put(`/hostels/${id}`, d)),
  remove: (id) => unwrap(api.delete(`/hostels/${id}`)),
};
export const bookingApi = {
  create: (d) => unwrap(api.post('/bookings', d)),
  mine: () => unwrap(api.get('/bookings/mine')),
  cancel: (id) => unwrap(api.put(`/bookings/${id}/cancel`)),
  list: (params) => unwrap(api.get('/bookings', { params })),
  decide: (id, status) => unwrap(api.put(`/bookings/${id}/status`, { status })),
  remove: (id) => unwrap(api.delete(`/bookings/${id}`)),
};
export const favoriteApi = {
  list: () => unwrap(api.get('/favorites')),
  toggle: (hostelId) => unwrap(api.post(`/favorites/${hostelId}`)),
};
export const adminApi = {
  dashboard: () => unwrap(api.get('/admin/dashboard')),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  setRole: (id, role) => unwrap(api.put(`/admin/users/${id}/role`, { role })),
  setStatus: (id, status) => unwrap(api.put(`/admin/users/${id}/status`, { status })),
  removeUser: (id) => unwrap(api.delete(`/admin/users/${id}`)),
};
