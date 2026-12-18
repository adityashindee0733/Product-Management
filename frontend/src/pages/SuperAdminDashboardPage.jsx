import { useCallback, useEffect, useState } from 'react';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { OrderStatusBadge, RoleBadge } from '../components/StatusBadge';
import { parseApiError } from '../services/api';
import { orderService } from '../services/orderService';
import { roleService } from '../services/roleService';
import { userService } from '../services/userService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const EMPTY_USER_FORM = { name: '', email: '', password: '', roleId: '' };
const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const ALLOWED_ROLE_NAMES = ['USER', 'ADMIN', 'SUPER_ADMIN'];

export default function SuperAdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [editingUserId, setEditingUserId] = useState(null);
  const [savingUser, setSavingUser] = useState(false);

  const [newRoleName, setNewRoleName] = useState('USER');
  const [savingRole, setSavingRole] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, rolesData, ordersData] = await Promise.all([
        userService.getAll(),
        roleService.getAll(),
        orderService.getAllOrders(),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
      setOrders(ordersData);
      setUserForm((prev) => ({
        ...prev,
        roleId: prev.roleId || (rolesData[0] ? String(rolesData[0].id) : ''),
      }));
    } catch (err) {
      setError(parseApiError(err, 'Failed to load Super Admin dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess('');
    setSavingUser(true);
    try {
      const payload = {
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        password: userForm.password,
        roleId: Number(userForm.roleId),
      };
      if (editingUserId) {
        await userService.update(editingUserId, payload);
        setSuccess(`User "${payload.email}" updated.`);
      } else {
        await userService.create(payload);
        setSuccess(`User "${payload.email}" created.`);
      }
      setEditingUserId(null);
      setUserForm({
        ...EMPTY_USER_FORM,
        roleId: roles[0] ? String(roles[0].id) : '',
      });
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to save user'));
    } finally {
      setSavingUser(false);
    }
  };

  const startEditUser = (u) => {
    const matchedRole = roles.find((r) => r.name === u.roleName);
    setEditingUserId(u.id);
    setUserForm({
      name: u.name,
      email: u.email,
      password: '',
      roleId: matchedRole ? String(matchedRole.id) : roles[0] ? String(roles[0].id) : '',
    });
  };

  const handleDeleteUser = async (u) => {
    setError(null);
    setSuccess('');
    try {
      await userService.remove(u.id);
      setSuccess(`Deleted user "${u.email}".`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete user'));
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess('');
    setSavingRole(true);
    try {
      await roleService.create(newRoleName);
      setSuccess(`Role "${newRoleName}" created.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to create role'));
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (role) => {
    setError(null);
    setSuccess('');
    try {
      await roleService.remove(role.id);
      setSuccess(`Role "${role.name}" deleted.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete role'));
    }
  };

  const handleOrderStatusChange = async (orderId, status) => {
    setError(null);
    setSuccess('');
    try {
      await orderService.updateStatus(orderId, status);
      setSuccess(`Order #${orderId} updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update order status'));
    }
  };

  const handleDeleteOrder = async (orderId) => {
    setError(null);
    setSuccess('');
    try {
      await orderService.remove(orderId);
      setSuccess(`Order #${orderId} deleted.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete order'));
    }
  };

  if (loading) return <LoadingSpinner message="Loading Super Admin Dashboard..." />;

  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Super Admin Dashboard</h2>
          <p className="text-secondary small mb-0">
            Full control over users, role assignments, and system-wide orders.
          </p>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={loadAll}>
          <i className="bi bi-arrow-clockwise me-1"></i>Refresh
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Users</div>
              <div className="fs-3 fw-bold">{users.length}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Roles</div>
              <div className="fs-3 fw-bold">{roles.length}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Orders</div>
              <div className="fs-3 fw-bold text-primary">{orders.length}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Active Revenue</div>
              <div className="fs-3 fw-bold text-success">{formatCurrency(totalRevenue)}</div>
            </div>
          </div>
        </div>
      </div>

      <ErrorAlert error={error} onClose={() => setError(null)} />
      {success && (
        <div className="alert alert-success alert-dismissible fade show">
          {success}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'users' ? 'active fw-semibold' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <i className="bi bi-people me-1"></i>Users ({users.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'roles' ? 'active fw-semibold' : ''}`}
            onClick={() => setActiveTab('roles')}
          >
            <i className="bi bi-shield-lock me-1"></i>Roles ({roles.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'orders' ? 'active fw-semibold' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <i className="bi bi-receipt me-1"></i>Orders ({orders.length})
          </button>
        </li>
      </ul>

      {activeTab === 'users' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white py-3">
                <h5 className="fw-bold mb-0">
                  {editingUserId ? `Edit User #${editingUserId}` : 'Create New User'}
                </h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleUserSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Password <span className="text-secondary fw-normal">(min 8 chars)</span>
                    </label>
                    <input
                      type="password"
                      minLength={8}
                      className="form-control"
                      placeholder={editingUserId ? 'Enter new password (required)' : 'Min 8 characters'}
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Role</label>
                    <select
                      className="form-select"
                      value={userForm.roleId}
                      onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })}
                      required
                    >
                      <option value="" disabled>
                        Select role
                      </option>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary flex-grow-1"
                      disabled={savingUser}
                    >
                      {savingUser ? 'Saving...' : editingUserId ? 'Update User' : 'Create User'}
                    </button>
                    {editingUserId && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setEditingUserId(null);
                          setUserForm({
                            ...EMPTY_USER_FORM,
                            roleId: roles[0] ? String(roles[0].id) : '',
                          });
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td className="fw-semibold">{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <RoleBadge role={u.roleName} />
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary"
                              onClick={() => startEditUser(u)}
                              title="Edit"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteUser(u)}
                              title="Delete"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white py-3">
                <h5 className="fw-bold mb-0">Create Role</h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleCreateRole}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Role Name</label>
                    <select
                      className="form-select"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                    >
                      {ALLOWED_ROLE_NAMES.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary w-100" disabled={savingRole}>
                    {savingRole ? 'Creating...' : 'Create Role'}
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>ID</th>
                      <th>Role Name</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map((r) => (
                      <tr key={r.id}>
                        <td>#{r.id}</td>
                        <td>
                          <RoleBadge role={r.name} />
                        </td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteRole(r)}
                          >
                            <i className="bi bi-trash me-1"></i>Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Order #</th>
                  <th>User ID</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Change Status</th>
                  <th className="text-end">Delete</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="fw-bold">#{order.id}</td>
                    <td>User #{order.userId}</td>
                    <td className="small text-secondary">{formatDateTime(order.orderDate)}</td>
                    <td className="fw-semibold">{formatCurrency(order.totalAmount)}</td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ width: 150 }}
                        value={order.status}
                        disabled={order.status === 'CANCELLED'}
                        onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDeleteOrder(order.id)}
                        title="Delete order"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-secondary py-4">
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
