import api from './api';

export const cartService = {
  async getMyCart() {
    const { data } = await api.get('/carts/my');
    return data;
  },

  async clearMyCart() {
    await api.delete('/carts/my/clear');
  },

  async addItem(productId, quantity = 1) {
    const { data } = await api.post('/cart-items', { productId, quantity });
    return data;
  },

  async updateItemQuantity(cartItemId, quantity) {
    const { data } = await api.patch(`/cart-items/${cartItemId}`, { quantity });
    return data;
  },

  async removeItem(cartItemId) {
    await api.delete(`/cart-items/${cartItemId}`);
  },
};
