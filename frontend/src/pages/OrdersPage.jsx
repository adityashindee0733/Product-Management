import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { OrderStatusBadge } from '../components/StatusBadge';
import { parseApiError } from '../services/api';
import { orderService } from '../services/orderService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function OrdersPage() {
  const location = useLocation();
  const placedOrderId = location.state?.placedOrderId;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(
    placedOrderId ? `Order #${placedOrderId} placed successfully!` : ''
  );

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await orderService.getMyOrders();
      setOrders(data);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load order history'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancel = async (orderId) => {
    setError(null);
    setSuccessMsg('');
    setCancellingId(orderId);
    try {
      await orderService.cancel(orderId);
      setSuccessMsg(`Order #${orderId} cancelled and inventory restored.`);
      await loadOrders();
    } catch (err) {
      setError(parseApiError(err, 'Unable to cancel order'));
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your order history..." />;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Orders &amp; Order History</h2>
          <p className="text-secondary small mb-0">
            Track order status, inspect purchased items, or cancel eligible orders.
          </p>
        </div>
        <Link to="/" className="btn btn-outline-primary">
          <i className="bi bi-shop me-1"></i> Shop More
        </Link>
      </div>

      <ErrorAlert error={error} onClose={() => setError(null)} />
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show">
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMsg}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessMsg('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5">
          <div className="card-body">
            <i className="bi bi-receipt display-4 text-secondary d-block mb-2"></i>
            <h5 className="fw-semibold">No orders placed yet</h5>
            <p className="text-secondary small mb-3">
              Your placed orders and itemized receipts will appear here.
            </p>
            <Link to="/" className="btn btn-primary">
              Browse Products
            </Link>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => {
            const canCancel = order.status === 'PLACED' || order.status === 'CONFIRMED';
            return (
              <div key={order.id} className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <span className="fw-bold fs-5 me-3">Order #{order.id}</span>
                    <span className="text-secondary small">
                      <i className="bi bi-calendar3 me-1"></i>
                      {formatDateTime(order.orderDate)}
                    </span>
                    <span className="text-secondary small ms-3">
                      <i className="bi bi-geo-alt me-1"></i>Address #{order.addressId}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <OrderStatusBadge status={order.status} />
                    <span className="fw-bold fs-5 text-primary">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="card-body p-0">
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th className="ps-3">Product</th>
                          <th>Unit Price</th>
                          <th>Qty</th>
                          <th className="text-end pe-3">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(order.items || []).map((item) => (
                          <tr key={item.id}>
                            <td className="ps-3 fw-semibold">{item.productName}</td>
                            <td>{formatCurrency(item.price)}</td>
                            <td>{item.quantity}</td>
                            <td className="text-end pe-3 fw-semibold">
                              {formatCurrency(item.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {canCancel && (
                  <div className="card-footer bg-white py-2 text-end">
                    <button
                      className="btn btn-sm btn-outline-danger"
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancel(order.id)}
                    >
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
