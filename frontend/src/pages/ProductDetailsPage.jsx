import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { StockBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { parseApiError } from '../services/api';
import { productService } from '../services/productService';
import { formatCurrency } from '../utils/formatters';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await productService.getById(id);
        if (active) setProduct(data);
      } catch (err) {
        if (active) setError(parseApiError(err, 'Product could not be loaded'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setError(null);
    setSuccessMsg('');
    setAdding(true);
    try {
      await addItem(product.id, Number(quantity));
      setSuccessMsg(`Added ${quantity} × ${product.name} to your cart.`);
    } catch (err) {
      setError(parseApiError(err, 'Failed to add product to cart'));
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading product details..." />;

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link to="/">Products</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {product?.name || `Product #${id}`}
          </li>
        </ol>
      </nav>

      <ErrorAlert error={error} onClose={() => setError(null)} />

      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show">
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMsg}{' '}
          <Link to="/cart" className="alert-link ms-2">
            Proceed to Cart
          </Link>
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessMsg('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {product ? (
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-4 p-md-5">
            <div className="row g-4 align-items-center">
              <div className="col-md-5">
                <div
                  className="bg-light border rounded-4 d-flex flex-column align-items-center justify-content-center p-5 text-center"
                  style={{ minHeight: 280 }}
                >
                  <i className="bi bi-box-seam display-1 text-primary mb-2"></i>
                  <span className="badge bg-primary-subtle text-primary px-3 py-2">
                    {product.categoryName || 'General'}
                  </span>
                </div>
              </div>

              <div className="col-md-7">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <StockBadge quantity={product.quantity ?? 0} />
                  {isAdmin && !product.enabled && (
                    <span className="badge bg-secondary">Disabled Product</span>
                  )}
                </div>

                <h1 className="fw-bold mb-2">{product.name}</h1>
                <p className="text-secondary mb-4">
                  {product.description || 'No description available for this product.'}
                </p>

                <div className="fs-2 fw-bold text-primary mb-4">
                  {formatCurrency(product.price)}
                </div>

                <form onSubmit={handleAddToCart} className="row g-2 align-items-end">
                  <div className="col-auto">
                    <label htmlFor="qtyInput" className="form-label fw-semibold small">
                      Quantity
                    </label>
                    <input
                      id="qtyInput"
                      type="number"
                      min={1}
                      max={Math.max(1, product.quantity ?? 1)}
                      className="form-control"
                      style={{ width: 100 }}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      disabled={(product.quantity ?? 0) <= 0 || !product.enabled}
                    />
                  </div>
                  <div className="col-auto">
                    <button
                      type="submit"
                      className="btn btn-primary px-4"
                      disabled={(product.quantity ?? 0) <= 0 || !product.enabled || adding}
                    >
                      {adding ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Adding...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-cart-plus me-2"></i>Add to Cart
                        </>
                      )}
                    </button>
                  </div>
                  <div className="col-auto">
                    <Link to="/" className="btn btn-outline-secondary">
                      Back to Store
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <Link to="/" className="btn btn-outline-primary">
          Return to Product Listing
        </Link>
      )}
    </div>
  );
}
