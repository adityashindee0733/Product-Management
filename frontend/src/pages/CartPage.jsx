import { useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { useCart } from '../context/CartContext';
import { parseApiError } from '../services/api';
import { formatCurrency } from '../utils/formatters';

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clearCart } = useCart();
  const [busyId, setBusyId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState(null);

  const items = cart?.items || [];

  const handleQtyChange = async (item, newQty) => {
    if (newQty < 1) return;
    setError(null);
    setBusyId(item.id);
    try {
      await updateQuantity(item.id, newQty);
    } catch (err) {
      setError(parseApiError(err, 'Unable to update item quantity'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setError(null);
    setBusyId(itemId);
    try {
      await removeItem(itemId);
    } catch (err) {
      setError(parseApiError(err, 'Unable to remove item from cart'));
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    setError(null);
    setClearing(true);
    try {
      await clearCart();
    } catch (err) {
      setError(parseApiError(err, 'Unable to clear cart'));
    } finally {
      setClearing(false);
    }
  };

  if (loading && items.length === 0) {
    return <LoadingSpinner message="Loading your shopping cart..." />;
  }

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Shopping Cart</h2>
          <p className="text-secondary small mb-0">
            Review items and adjust quantities before proceeding to checkout.
          </p>
        </div>
        {items.length > 0 && (
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={handleClear}
            disabled={clearing}
          >
            <i className="bi bi-trash me-1"></i>
            {clearing ? 'Clearing...' : 'Clear Cart'}
          </button>
        )}
      </div>

      <ErrorAlert error={error} onClose={() => setError(null)} />

      {items.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5">
          <div className="card-body">
            <i className="bi bi-cart-x display-3 text-secondary d-block mb-3"></i>
            <h4 className="fw-semibold mb-2">Your cart is empty</h4>
            <p className="text-secondary mb-4">
              Browse the catalog to add products to your shopping cart.
            </p>
            <Link to="/" className="btn btn-primary px-4">
              Browse Products
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th>Unit Price</th>
                      <th style={{ width: 160 }}>Quantity</th>
                      <th>Subtotal</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link
                            to={`/products/${item.productId}`}
                            className="fw-semibold text-decoration-none text-dark"
                          >
                            {item.productName}
                          </Link>
                        </td>
                        <td>{formatCurrency(item.price)}</td>
                        <td>
                          <div className="input-group input-group-sm" style={{ maxWidth: 135 }}>
                            <button
                              className="btn btn-outline-secondary"
                              type="button"
                              disabled={busyId === item.id || item.quantity <= 1}
                              onClick={() => handleQtyChange(item, item.quantity - 1)}
                            >
                              -
                            </button>
                            <span className="form-control text-center fw-semibold bg-white">
                              {item.quantity}
                            </span>
                            <button
                              className="btn btn-outline-secondary"
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleQtyChange(item, item.quantity + 1)}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="fw-semibold">{formatCurrency(item.subtotal)}</td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            disabled={busyId === item.id}
                            onClick={() => handleRemove(item.id)}
                            title="Remove item"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Order Summary</h5>
                <div className="d-flex justify-content-between text-secondary mb-2">
                  <span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span>
                  <span>{formatCurrency(cart?.totalAmount)}</span>
                </div>
                <div className="d-flex justify-content-between text-secondary mb-3">
                  <span>Shipping</span>
                  <span className="text-success fw-semibold">Free</span>
                </div>
                <hr />
                <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(cart?.totalAmount)}</span>
                </div>

                <Link to="/checkout" className="btn btn-primary btn-lg w-100 mb-2">
                  Proceed to Checkout
                </Link>
                <Link to="/" className="btn btn-outline-secondary w-100">
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
