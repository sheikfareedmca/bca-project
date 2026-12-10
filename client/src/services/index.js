import api from '../api/axios';

export const settingsService = {
  public: () => api.get('/settings/public'),
  meta: () => api.get('/settings/meta'),
  homeStats: () => api.get('/stats/home'),
};

export const authService = {
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.put('/auth/profile', payload),
  changePassword: (payload) => api.put('/auth/change-password', payload),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, payload) => api.post(`/auth/reset-password/${token}`, payload),
};

export const carService = {
  list: (params) => api.get('/cars', { params }),
  meta: () => api.get('/cars/meta'),
  get: (id) => api.get(`/cars/${id}`),
  create: (payload) => api.post('/cars', payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, payload) => api.put(`/cars/${id}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateAvailability: (id, payload) => api.patch(`/cars/${id}/availability`, payload),
  remove: (id) => api.delete(`/cars/${id}`),
};

export const brandService = {
  list: (params) => api.get('/brands', { params }),
  create: (payload) => api.post('/brands', payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, payload) => api.put(`/brands/${id}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  remove: (id) => api.delete(`/brands/${id}`),
};

export const variantService = {
  list: (params) => api.get('/variants', { params }),
  create: (payload) => api.post('/variants', payload),
  update: (id, payload) => api.put(`/variants/${id}`, payload),
  remove: (id) => api.delete(`/variants/${id}`),
};

export const upcomingService = {
  list: (params) => api.get('/upcoming-cars', { params }),
  get: (id) => api.get(`/upcoming-cars/${id}`),
  create: (payload) => api.post('/upcoming-cars', payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, payload) => api.put(`/upcoming-cars/${id}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } }),
  setPreBookingStatus: (id, payload) => api.patch(`/upcoming-cars/${id}/prebooking-status`, payload),
  remove: (id) => api.delete(`/upcoming-cars/${id}`),
};

export const bookingService = {
  checkAvailability: (payload) => api.post('/bookings/check-availability', payload),
  create: (payload) => api.post('/bookings', payload),
  myBookings: (params) => api.get('/bookings/my-bookings', { params }),
  get: (id) => api.get(`/bookings/${id}`),
  list: (params) => api.get('/bookings', { params }),
  updateStatus: (id, payload) => api.put(`/bookings/${id}/status`, payload),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason }),
  remove: (id) => api.delete(`/bookings/${id}`),
  receiptUrl: (id) => `/api/bookings/${id}/receipt`,
};

export const carOrderService = {
  meta: () => api.get('/car-orders/meta'),
  quote: (payload) => api.post('/car-orders/quote', payload),
  create: (payload) => api.post('/car-orders', payload),
  mine: (params) => api.get('/car-orders/my-orders', { params }),
  get: (id) => api.get(`/car-orders/${id}`),
  list: (params) => api.get('/car-orders', { params }),
  updateStatus: (id, payload) => api.put(`/car-orders/${id}/status`, payload),
  cancel: (id, reason) => api.put(`/car-orders/${id}/cancel`, { reason }),
};

export const showroomService = {
  list: (params) => api.get('/showrooms', { params }),
  meta: () => api.get('/showrooms/meta'),
  get: (idOrSlug) => api.get(`/showrooms/${idOrSlug}`),
  mine: () => api.get('/showrooms/mine'),
  updateMine: (payload) => api.put('/showrooms/mine', payload),
  adminList: () => api.get('/showrooms/admin/all'),
  create: (payload) => api.post('/showrooms', payload),
  update: (id, payload) => api.put(`/showrooms/${id}`, payload),
  remove: (id) => api.delete(`/showrooms/${id}`),
};

export const preBookingService = {
  create: (payload) => api.post('/pre-bookings', payload),
  mine: () => api.get('/pre-bookings/my-requests'),
  list: (params) => api.get('/pre-bookings', { params }),
  updateStatus: (id, payload) => api.put(`/pre-bookings/${id}/status`, payload),
  cancel: (id, reason) => api.put(`/pre-bookings/${id}/cancel`, { reason }),
  convert: (id, payload) => api.post(`/pre-bookings/${id}/convert`, payload),
  upcomingCustomers: (id) => api.get(`/pre-bookings/upcoming/${id}/customers`),
};

export const paymentService = {
  create: (payload) => api.post('/payments', payload),
  mine: () => api.get('/payments/my-payments'),
  list: (params) => api.get('/payments', { params }),
  updateStatus: (id, payload) => api.put(`/payments/${id}/status`, payload),
  razorpayOrder: (bookingId) => api.post('/payments/razorpay/order', { bookingId }),
  razorpayVerify: (payload) => api.post('/payments/razorpay/verify', payload),
};

export const notificationService = {
  mine: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export const adminService = {
  dashboard: () => api.get('/admin/dashboard'),
  badge: () => api.get('/admin/badge'),
  customers: (params) => api.get('/admin/customers', { params }),
  customer: (id) => api.get(`/admin/customers/${id}`),
  updateCustomerStatus: (id, payload) => api.put(`/admin/customers/${id}/status`, payload),
  reports: (params) => api.get('/admin/reports', { params }),
  brandSummary: () => api.get('/admin/brands-summary'),
};

export const superAdminService = {
  dashboard: () => api.get('/superadmin/dashboard'),
  overview: () => api.get('/superadmin/overview'),
  users: (params) => api.get('/superadmin/users', { params }),
  createUser: (payload) => api.post('/superadmin/users', payload),
  updateUser: (id, payload) => api.put(`/superadmin/users/${id}`, payload),
  updateUserStatus: (id, payload) => api.put(`/superadmin/users/${id}/status`, payload),
  deleteUser: (id) => api.delete(`/superadmin/users/${id}`),
  admins: () => api.get('/superadmin/admins'),
  createAdmin: (payload) => api.post('/superadmin/admins', payload),
  updateAdmin: (id, payload) => api.put(`/superadmin/admins/${id}`, payload),
  resetAdminPassword: (id, password) => api.put(`/superadmin/admins/${id}/reset-password`, { password }),
  deleteAdmin: (id) => api.delete(`/superadmin/admins/${id}`),
  reports: (params) => api.get('/superadmin/reports', { params }),
  activityLogs: (params) => api.get('/superadmin/activity-logs', { params }),
  settings: () => api.get('/superadmin/settings'),
  updateSettings: (payload) => api.put('/superadmin/settings', payload),
};
