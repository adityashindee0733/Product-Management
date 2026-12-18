import api from './api';

export const userService = {
  async getMyProfile() {
    const { data } = await api.get('/users/me');
    return data;
  },

  async updateMyProfile(payload) {
    const { data } = await api.put('/users/me', payload);
    return data;
  },

  async getAll() {
    const { data } = await api.get('/users');
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/users/${id}`);
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/users', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data;
  },

  async remove(id) {
    await api.delete(`/users/${id}`);
  },
};
