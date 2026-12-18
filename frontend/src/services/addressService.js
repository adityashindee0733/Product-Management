import api from './api';

export const addressService = {
  async getAll() {
    const { data } = await api.get('/addresses');
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/addresses/${id}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/addresses', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/addresses/${id}`, payload);
    return data;
  },

  async remove(id) {
    await api.delete(`/addresses/${id}`);
  },
};
