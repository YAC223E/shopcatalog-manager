import { api } from './client'

function toQuery(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      query.set(key, String(value))
    }
  })
  return query.toString()
}

export const productsApi = {
  list: (params) => api.get(`/products?${toQuery(params)}`),
  get: (id) => api.get(`/products/${id}`),
  categories: () => api.get('/products/categories'),
  create: (formData) => api.post('/products', formData),
  update: (id, formData) => api.patch(`/products/${id}`, formData),
  remove: (id) => api.delete(`/products/${id}`),
  adjustStock: (id, payload) => api.patch(`/products/${id}/stock`, payload),
  setAvailability: (id, isAvailable) =>
    api.patch(`/products/${id}/availability`, { is_available: isAvailable }),
}
