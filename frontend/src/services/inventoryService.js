import api from './api';

export const inventoryService = {
  async getAll() {
    const { data } = await api.get('/inventory');
    return data;
  },

  async updateByProductId(productId, quantity) {
    const { data } = await api.patch(`/inventory/product/${productId}`, { quantity });
    return data;
  },
};
