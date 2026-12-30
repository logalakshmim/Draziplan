import api from './api.js';

export const customerService = {
  getAll: (search = '') =>
    api.get('/customers', { params: search ? { search } : {} }).then((r) => r.data),
  getById: (id) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (payload) => api.post('/customers', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/customers/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/customers/${id}`).then((r) => r.data),
};

export const measurementService = {
  getAll: (params = {}) => api.get('/measurements', { params }).then((r) => r.data),
  saveMine: (payload) => api.post('/measurements/mine', payload).then((r) => r.data),
  getById: (id) => api.get(`/measurements/${id}`).then((r) => r.data),
  create: (payload) => api.post('/measurements', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/measurements/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/measurements/${id}`).then((r) => r.data),
};

export const workerService = {
  getAll: () => api.get('/workers').then((r) => r.data),
  getRecords: (params = {}) => api.get('/workers/records', { params }).then((r) => r.data),
  create: (payload) => api.post('/workers', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/workers/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/workers/${id}`).then((r) => r.data),
};

export const orderService = {
  getAll: (params = {}) => api.get('/orders', { params }).then((r) => r.data),
  getById: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  create: (payload) => api.post('/orders', payload).then((r) => r.data),
  createOnlineBooking: (formData) =>
    api
      .post('/orders/online-bookings', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  acceptBooking: (id, payload) =>
    api.patch(`/orders/${id}/accept`, payload).then((r) => r.data),
  rejectBooking: (id, reason = '') =>
    api.patch(`/orders/${id}/reject`, { reason }).then((r) => r.data),
  update: (id, payload) => api.put(`/orders/${id}`, payload).then((r) => r.data),
  updateStatus: (id, status, note = '') =>
    api.patch(`/orders/${id}/status`, { status, note }).then((r) => r.data),
  getWhatsApp: (id) => api.get(`/orders/${id}/whatsapp`).then((r) => r.data),
  remove: (id) => api.delete(`/orders/${id}`).then((r) => r.data),
};

export const paymentService = {
  getAll: (params = {}) => api.get('/payments', { params }).then((r) => r.data),
  create: (payload) => api.post('/payments', payload).then((r) => r.data),
  remove: (id) => api.delete(`/payments/${id}`).then((r) => r.data),
};

export const schedulingService = {
  preview: (payload) => api.post('/scheduling/preview', payload).then((r) => r.data),
  getOverview: () => api.get('/scheduling/overview').then((r) => r.data),
  recalculate: () => api.post('/scheduling/recalculate').then((r) => r.data),
};

export const settingsService = {
  get: () => api.get('/settings').then((r) => r.data),
  update: (payload) => api.put('/settings', payload).then((r) => r.data),
};

export const dashboardService = {
  getAdmin: () => api.get('/dashboard/admin').then((r) => r.data),
  getWorker: () => api.get('/dashboard/worker').then((r) => r.data),
  getCustomer: () => api.get('/dashboard/customer').then((r) => r.data),
};
