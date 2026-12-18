import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { StockBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { parseApiError } from '../services/api';
import { categoryService } from '../services/categoryService';
import { productService } from '../services/productService';
import { formatCurrency } from '../utils/formatters';

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodData, catData] = await Promise.all([
          selectedCategoryId === 'ALL'
            ? productService.getAll()
            : productService.getByCategory(selectedCategoryId),
          categoryService.getAll(),
        ]);
        if (active) {
          setProducts(prodData);
          setCategories(catData);
        }
      } catch (err) {
        if (active) setError(parseApiError(err, 'Failed to load catalog'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, [selectedCategoryId, isAuthenticated]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!query) return true;
      return (
        p.name?.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.categoryName?.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery]);

  const handleQuickAdd = async (product) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setError(null);
    setToast('');
    setAddingId(product.id);
    try {
      await addItem(product.id, 1);
      setToast(`Added "${product.name}" to your cart.`);
    } catch (err) {
      setError(parseApiError(err, 'Could not add product to cart'));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="container py-4">
      <div className="hero-banner p-4 p-md-5 mb-4 shadow-sm">
        <div className="row align-items-center g-3">
          <div className="col-lg-8">
            <span className="badge bg-light text-primary mb-2 px-3 py-2">
              Spring Boot + React Storefront
            </span>
            <h1 className="display-6 fw-bold mb-2">Discover Quality Products</h1>
            <p className="mb-0 text-white-50">
              Browse verified inventory by category, add items to your cart, and place orders with
              real-time stock protection.
            </p>
          </div>
          <div className="col-lg-4 text-lg-end">
            {isAuthenticated ? (
              <Link to="/cart" className="btn btn-light btn-lg fw-semibold text-primary">
                <i className="bi bi-cart3 me-2"></i>View My Cart
              </Link>
            ) : (
              <Link to="/login" className="btn btn-light btn-lg fw-semibold text-primary">
                <i className="bi bi-box-arrow-in-right me-2"></i>Sign In to Shop
              </Link>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="alert alert-success alert-dismissible fade show shadow-sm" role="alert">
          <i className="bi bi-check-circle-fill me-2"></i>
          {toast}{' '}
          <Link to="/cart" className="alert-link ms-2">
            Go to Cart
          </Link>
          <button
            type="button"
            className="btn-close"
            onClick={() => setToast('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      <ErrorAlert error={error} onClose={() => setError(null)} />

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-secondary"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search products by name, description, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="col-md-7">
              <div className="d-flex flex-wrap gap-2 justify-content-md-end">
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${
                    selectedCategoryId === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setSelectedCategoryId('ALL')}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 ${
                      String(selectedCategoryId) === String(cat.id)
                        ? 'btn-primary'
                        : 'btn-outline-secondary'
                    }`}
                    onClick={() => setSelectedCategoryId(cat.id)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading products..." />
      ) : filteredProducts.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5">
          <div className="card-body">
            <i className="bi bi-inbox display-4 text-secondary d-block mb-2"></i>
            <h5 className="fw-semibold">No products match your filter</h5>
            <p className="text-secondary small mb-3">
              Try clearing your search term or selecting a different category.
            </p>
            <button
              className="btn btn-outline-primary btn-sm"
              onClick={() => {
                setSelectedCategoryId('ALL');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {filteredProducts.map((product) => {
            const outOfStock = (product.quantity ?? 0) <= 0;
            const disabledProduct = !product.enabled;
            return (
              <div key={product.id} className="col-sm-6 col-lg-4">
                <div className="card h-100 product-card rounded-3 bg-white">
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="badge bg-primary-subtle text-primary">
                        {product.categoryName || 'Uncategorized'}
                      </span>
                      <div className="d-flex gap-1">
                        {isAdmin && disabledProduct && (
                          <span className="badge bg-secondary">Disabled</span>
                        )}
                        <StockBadge quantity={product.quantity ?? 0} />
                      </div>
                    </div>

                    <h5 className="card-title fw-bold mb-2">
                      <Link
                        to={`/products/${product.id}`}
                        className="text-decoration-none text-dark"
                      >
                        {product.name}
                      </Link>
                    </h5>

                    <p className="card-text text-secondary small flex-grow-1">
                      {product.description || 'No description provided.'}
                    </p>

                    <div className="d-flex justify-content-between align-items-center pt-3 border-top mt-2">
                      <span className="fs-5 fw-bold text-dark">
                        {formatCurrency(product.price)}
                      </span>

                      <div className="d-flex gap-2">
                        <Link
                          to={`/products/${product.id}`}
                          className="btn btn-outline-secondary btn-sm"
                        >
                          Details
                        </Link>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={outOfStock || disabledProduct || addingId === product.id}
                          onClick={() => handleQuickAdd(product)}
                        >
                          {addingId === product.id ? (
                            <span className="spinner-border spinner-border-sm"></span>
                          ) : (
                            <>
                              <i className="bi bi-cart-plus me-1"></i>Add
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
