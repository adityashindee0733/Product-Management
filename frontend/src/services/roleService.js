import api from './api';

export const roleService = {
  async getAll() {
    const { data } = await api.get('/roles');
    return data;
  },

  async create(name) {
    const { data } = await api.post('/roles', { name });
    return data;
  },

  async remove(id) {
    await api.delete(`/roles/${id}`);
  },
};
