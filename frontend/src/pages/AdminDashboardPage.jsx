import { useCallback, useEffect, useState } from 'react';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { OrderStatusBadge, StockBadge } from '../components/StatusBadge';
import { parseApiError } from '../services/api';
import { categoryService } from '../services/categoryService';
import { inventoryService } from '../services/inventoryService';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  categoryId: '',
  quantity: '0',
  enabled: true,
};

const EMPTY_CATEGORY = { name: '', description: '' };
const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProductId, setEditingProductId] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);

  const [stockDrafts, setStockDrafts] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prodData, catData, ordData] = await Promise.all([
        productService.getAll(),
        categoryService.getAll(),
        orderService.getAllOrders(),
      ]);
      setProducts(prodData);
      setCategories(catData);
      setOrders(ordData);

      const drafts = {};
      prodData.forEach((p) => {
        drafts[p.id] = String(p.quantity ?? 0);
      });
      setStockDrafts(drafts);
      setProductForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || (catData[0] ? String(catData[0].id) : ''),
      }));
    } catch (err) {
      setError(parseApiError(err, 'Failed to load admin dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess('');
    setSavingProduct(true);
    try {
      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        price: Number(productForm.price),
        categoryId: Number(productForm.categoryId),
        quantity: Number(productForm.quantity),
        enabled: Boolean(productForm.enabled),
      };
      if (editingProductId) {
        await productService.update(editingProductId, payload);
        setSuccess(`Product "${payload.name}" updated.`);
      } else {
        await productService.create(payload);
        setSuccess(`Product "${payload.name}" created.`);
      }
      setEditingProductId(null);
      setProductForm({
        ...EMPTY_PRODUCT,
        categoryId: categories[0] ? String(categories[0].id) : '',
      });
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to save product'));
    } finally {
      setSavingProduct(false);
    }
  };

  const startEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      categoryId: String(product.categoryId || (categories[0]?.id ?? '')),
      quantity: String(product.quantity ?? 0),
      enabled: Boolean(product.enabled),
    });
    setActiveTab('products');
  };

  const handleToggleProductStatus = async (product) => {
    setError(null);
    setSuccess('');
    try {
      await productService.updateStatus(product.id, !product.enabled);
      setSuccess(`Product "${product.name}" ${!product.enabled ? 'enabled' : 'disabled'}.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Could not update product status'));
    }
  };

  const handleUpdateStock = async (productId) => {
    setError(null);
    setSuccess('');
    try {
      const qty = Number(stockDrafts[productId]);
      await inventoryService.updateByProductId(productId, qty);
      setSuccess(`Updated inventory for product #${productId} to ${qty}.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update inventory'));
    }
  };

  const handleDeleteProduct = async (product) => {
    setError(null);
    setSuccess('');
    try {
      await productService.remove(product.id);
      setSuccess(`Deleted product "${product.name}".`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete product'));
    }
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess('');
    setSavingCategory(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim(),
      };
      if (editingCategoryId) {
        await categoryService.update(editingCategoryId, payload);
        setSuccess(`Category "${payload.name}" updated.`);
      } else {
        await categoryService.create(payload);
        setSuccess(`Category "${payload.name}" created.`);
      }
      setEditingCategoryId(null);
      setCategoryForm(EMPTY_CATEGORY);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to save category'));
    } finally {
      setSavingCategory(false);
    }
  };

  const startEditCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setCategoryForm({ name: cat.name, description: cat.description || '' });
  };

  const handleDeleteCategory = async (cat) => {
    setError(null);
    setSuccess('');
    try {
      await categoryService.remove(cat.id);
      setSuccess(`Deleted category "${cat.name}".`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete category'));
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    setError(null);
    setSuccess('');
    try {
      await orderService.updateStatus(orderId, newStatus);
      setSuccess(`Order #${orderId} status updated to ${newStatus}.`);
      await loadAll();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update order status'));
    }
  };

  if (loading) return <LoadingSpinner message="Loading Admin Dashboard..." />;

  const lowStockCount = products.filter((p) => (p.quantity ?? 0) <= 5).length;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Admin Dashboard</h2>
          <p className="text-secondary small mb-0">
            Manage products, inventory levels, categories, and customer order statuses.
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
              <div className="text-secondary small fw-semibold">Products</div>
              <div className="fs-3 fw-bold">{products.length}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Categories</div>
              <div className="fs-3 fw-bold">{categories.length}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Low / Out of Stock</div>
              <div className="fs-3 fw-bold text-warning-emphasis">{lowStockCount}</div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-lg-3">
          <div className="card stat-card bg-white shadow-sm">
            <div className="card-body">
              <div className="text-secondary small fw-semibold">Total Orders</div>
              <div className="fs-3 fw-bold text-primary">{orders.length}</div>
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
            className={`nav-link ${activeTab === 'products' ? 'active fw-semibold' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <i className="bi bi-box-seam me-1"></i>Products &amp; Inventory ({products.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'categories' ? 'active fw-semibold' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <i className="bi bi-tags me-1"></i>Categories ({categories.length})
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

      {activeTab === 'products' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white py-3">
                <h5 className="fw-bold mb-0">
                  {editingProductId ? `Edit Product #${editingProductId}` : 'Add New Product'}
                </h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleProductSubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, description: e.target.value })
                      }
                    />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="form-control"
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm({ ...productForm, price: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Stock Qty</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={productForm.quantity}
                        onChange={(e) =>
                          setProductForm({ ...productForm, quantity: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Category</label>
                    <select
                      className="form-select"
                      value={productForm.categoryId}
                      onChange={(e) =>
                        setProductForm({ ...productForm, categoryId: e.target.value })
                      }
                      required
                    >
                      <option value="" disabled>
                        Select category
                      </option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-check form-switch mb-3">
                    <input
                      id="prodEnabledSwitch"
                      className="form-check-input"
                      type="checkbox"
                      checked={productForm.enabled}
                      onChange={(e) =>
                        setProductForm({ ...productForm, enabled: e.target.checked })
                      }
                    />
                    <label className="form-check-label small" htmlFor="prodEnabledSwitch">
                      Enabled (visible in storefront)
                    </label>
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary flex-grow-1"
                      disabled={savingProduct}
                    >
                      {savingProduct
                        ? 'Saving...'
                        : editingProductId
                        ? 'Update Product'
                        : 'Create Product'}
                    </button>
                    {editingProductId && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setEditingProductId(null);
                          setProductForm({
                            ...EMPTY_PRODUCT,
                            categoryId: categories[0] ? String(categories[0].id) : '',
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
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th style={{ width: 170 }}>Stock</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="fw-semibold">{p.name}</div>
                          <div className="text-secondary small">ID #{p.id}</div>
                        </td>
                        <td>{p.categoryName}</td>
                        <td className="fw-semibold">{formatCurrency(p.price)}</td>
                        <td>
                          <div className="input-group input-group-sm">
                            <input
                              type="number"
                              min="0"
                              className="form-control"
                              value={stockDrafts[p.id] ?? '0'}
                              onChange={(e) =>
                                setStockDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={() => handleUpdateStock(p.id)}
                              title="Save stock"
                            >
                              Save
                            </button>
                          </div>
                          <div className="mt-1">
                            <StockBadge quantity={p.quantity ?? 0} />
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              p.enabled ? 'btn-success' : 'btn-outline-secondary'
                            }`}
                            onClick={() => handleToggleProductStatus(p)}
                          >
                            {p.enabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary"
                              onClick={() => startEditProduct(p)}
                              title="Edit"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteProduct(p)}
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

      {activeTab === 'categories' && (
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white py-3">
                <h5 className="fw-bold mb-0">
                  {editingCategoryId ? `Edit Category #${editingCategoryId}` : 'Add New Category'}
                </h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleCategorySubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Category Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, description: e.target.value })
                      }
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary flex-grow-1"
                      disabled={savingCategory}
                    >
                      {savingCategory
                        ? 'Saving...'
                        : editingCategoryId
                        ? 'Update Category'
                        : 'Create Category'}
                    </button>
                    {editingCategoryId && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setEditingCategoryId(null);
                          setCategoryForm(EMPTY_CATEGORY);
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
                      <th>Description</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td>#{cat.id}</td>
                        <td className="fw-semibold">{cat.name}</td>
                        <td className="text-secondary small">{cat.description || '—'}</td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary"
                              onClick={() => startEditCategory(cat)}
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteCategory(cat)}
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

      {activeTab === 'orders' && (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Order #</th>
                  <th>User ID</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="fw-bold">#{order.id}</td>
                    <td>User #{order.userId}</td>
                    <td className="small text-secondary">{formatDateTime(order.orderDate)}</td>
                    <td>{order.items?.length || 0}</td>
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
