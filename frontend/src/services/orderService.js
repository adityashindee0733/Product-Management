import api from './api';

export const orderService = {
  async getMyOrders() {
    const { data } = await api.get('/orders/my');
    return data;
  },

  async getAllOrders() {
    const { data } = await api.get('/orders');
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/orders/${id}`);
    return data;
  },

  async checkout(addressId) {
    const { data } = await api.post('/orders/checkout', { addressId });
    return data;
  },

  async cancel(id) {
    const { data } = await api.post(`/orders/${id}/cancel`);
    return data;
  },

  async updateStatus(id, status) {
    const { data } = await api.patch(`/orders/${id}/status`, { status });
    return data;
  },

  async remove(id) {
    await api.delete(`/orders/${id}`);
  },
};
