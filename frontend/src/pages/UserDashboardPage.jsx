import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { OrderStatusBadge, RoleBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { addressService } from '../services/addressService';
import { parseApiError } from '../services/api';
import { orderService } from '../services/orderService';
import { userService } from '../services/userService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function UserDashboardPage() {
  const { user, isAdmin, isSuperAdmin, updateStoredUser } = useAuth();
  const { cart, itemCount } = useCart();

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
      password: '',
    });
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [ordersData, addrData] = await Promise.all([
          orderService.getMyOrders(),
          addressService.getAll(),
        ]);
        if (active) {
          setOrders(ordersData);
          setAddresses(addrData);
        }
      } catch (err) {
        if (active) setError(parseApiError(err, 'Failed to load dashboard summary'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setError(null);
    setProfileSuccess('');
    setSavingProfile(true);
    try {
      const payload = {
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      };
      if (profileForm.password.trim()) {
        payload.password = profileForm.password;
      }
      const updated = await userService.updateMyProfile(payload);
      updateStoredUser(updated);
      setProfileForm((prev) => ({ ...prev, password: '' }));
      setProfileSuccess('Profile updated successfully.');
    } catch (err) {
      setError(parseApiError(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Welcome, {user?.name}</h2>
          <div className="text-secondary small d-flex align-items-center gap-2">
            <span>{user?.email}</span>
            <RoleBadge role={user?.roleName} />
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/" className="btn btn-outline-primary">
            <i className="bi bi-shop me-1"></i> Browse Products
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn btn-primary">
              <i className="bi bi-sliders me-1"></i> Admin Dashboard
            </Link>
          )}
          {isSuperAdmin && (
            <Link to="/super-admin" className="btn btn-dark">
              <i className="bi bi-shield-check me-1"></i> Super Admin
            </Link>
          )}
        </div>
      </div>

      <ErrorAlert error={error} onClose={() => setError(null)} />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card stat-card bg-white shadow-sm h-100">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Shopping Cart</div>
              <div className="fs-3 fw-bold mt-1">{itemCount} Items</div>
              <div className="text-primary small mb-3">
                Total: {formatCurrency(cart?.totalAmount)}
              </div>
              <Link to="/cart" className="btn btn-sm btn-outline-primary">
                Manage Cart
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card stat-card bg-white shadow-sm h-100">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Saved Addresses</div>
              <div className="fs-3 fw-bold mt-1">{addresses.length}</div>
              <div className="text-secondary small mb-3">Shipping destinations</div>
              <Link to="/addresses" className="btn btn-sm btn-outline-primary">
                Manage Addresses
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card stat-card bg-white shadow-sm h-100">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Orders Placed</div>
              <div className="fs-3 fw-bold mt-1">{orders.length}</div>
              <div className="text-secondary small mb-3">Personal order history</div>
              <Link to="/orders" className="btn btn-sm btn-outline-primary">
                View Orders
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0">Recent Orders</h5>
              <Link to="/orders" className="small text-decoration-none">
                View All
              </Link>
            </div>
            <div className="card-body p-0">
              {orders.length === 0 ? (
                <div className="p-4 text-center text-secondary">
                  You have not placed any orders yet.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Order #</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>
                          <td className="fw-semibold">#{order.id}</td>
                          <td className="small text-secondary">
                            {formatDateTime(order.orderDate)}
                          </td>
                          <td className="fw-semibold">{formatCurrency(order.totalAmount)}</td>
                          <td>
                            <OrderStatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white py-3">
              <h5 className="fw-bold mb-0">My Profile</h5>
            </div>
            <div className="card-body">
              {profileSuccess && (
                <div className="alert alert-success py-2 small">{profileSuccess}</div>
              )}
              <form onSubmit={handleProfileUpdate}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    New Password <span className="text-secondary fw-normal">(optional)</span>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Leave blank to keep current password"
                    value={profileForm.password}
                    onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
