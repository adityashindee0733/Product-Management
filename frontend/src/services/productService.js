import api from './api';

export const productService = {
  async getAll() {
    const { data } = await api.get('/products');
    return data;
  },

  async getByCategory(categoryId) {
    const { data } = await api.get(`/products/category/${categoryId}`);
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/products/${id}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/products', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/products/${id}`, payload);
    return data;
  },

  async updateStatus(id, enabled) {
    const { data } = await api.patch(`/products/${id}/status`, { enabled });
    return data;
  },

  async remove(id) {
    await api.delete(`/products/${id}`);
  },
};
