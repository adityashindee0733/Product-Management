import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { useCart } from '../context/CartContext';
import { addressService } from '../services/addressService';
import { parseApiError } from '../services/api';
import { orderService } from '../services/orderService';
import { formatCurrency } from '../utils/formatters';

export default function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState(null);

  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    street: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [savingAddress, setSavingAddress] = useState(false);

  const items = cart?.items || [];

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [addrList] = await Promise.all([addressService.getAll(), refreshCart()]);
        if (active) {
          setAddresses(addrList);
          if (addrList.length > 0) {
            setSelectedAddressId(String(addrList[0].id));
          } else {
            setShowNewAddress(true);
          }
        }
      } catch (err) {
        if (active) setError(parseApiError(err, 'Failed to load checkout details'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
  }, [refreshCart]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setError(null);
    setSavingAddress(true);
    try {
      const created = await addressService.create({
        street: newAddress.street.trim(),
        city: newAddress.city.trim(),
        state: newAddress.state.trim(),
        pincode: newAddress.pincode.trim(),
      });
      setAddresses((prev) => [...prev, created]);
      setSelectedAddressId(String(created.id));
      setNewAddress({ street: '', city: '', state: '', pincode: '' });
      setShowNewAddress(false);
    } catch (err) {
      setError(parseApiError(err, 'Could not add shipping address'));
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError({ message: 'Please select or add a shipping address before placing your order.' });
      return;
    }
    setError(null);
    setPlacingOrder(true);
    try {
      const order = await orderService.checkout(Number(selectedAddressId));
      await refreshCart();
      navigate('/orders', {
        replace: true,
        state: { placedOrderId: order.id },
      });
    } catch (err) {
      setError(parseApiError(err, 'Checkout failed'));
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) return <LoadingSpinner message="Preparing checkout..." />;

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Checkout</h2>
        <p className="text-secondary small mb-0">
          Confirm your delivery address and review items before placing your order.
        </p>
      </div>

      <ErrorAlert error={error} onClose={() => setError(null)} />

      {items.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5">
          <div className="card-body">
            <h5 className="fw-semibold mb-2">Your cart is empty</h5>
            <p className="text-secondary small mb-3">
              Add at least one product to your cart before checking out.
            </p>
            <Link to="/" className="btn btn-primary">
              Browse Products
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                <h5 className="fw-bold mb-0">1. Shipping Address</h5>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => setShowNewAddress((prev) => !prev)}
                >
                  {showNewAddress ? 'Hide Form' : '+ Add New Address'}
                </button>
              </div>
              <div className="card-body">
                {addresses.length > 0 && (
                  <div className="d-flex flex-column gap-2 mb-3">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`border rounded-3 p-3 cursor-pointer d-flex align-items-start gap-3 ${
                          selectedAddressId === String(addr.id)
                            ? 'border-primary bg-primary-subtle bg-opacity-10'
                            : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          className="form-check-input mt-1"
                          checked={selectedAddressId === String(addr.id)}
                          onChange={() => setSelectedAddressId(String(addr.id))}
                        />
                        <div>
                          <div className="fw-semibold">{addr.street}</div>
                          <div className="text-secondary small">
                            {addr.city}, {addr.state} — {addr.pincode}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {showNewAddress && (
                  <form onSubmit={handleSaveAddress} className="border rounded-3 p-3 bg-light">
                    <h6 className="fw-bold mb-3">New Shipping Address</h6>
                    <div className="mb-2">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Street Address"
                        value={newAddress.street}
                        onChange={(e) =>
                          setNewAddress({ ...newAddress, street: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="row g-2 mb-2">
                      <div className="col-sm-4">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="City"
                          value={newAddress.city}
                          onChange={(e) =>
                            setNewAddress({ ...newAddress, city: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="col-sm-4">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="State"
                          value={newAddress.state}
                          onChange={(e) =>
                            setNewAddress({ ...newAddress, state: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="col-sm-4">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Pincode (6 digits)"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          value={newAddress.pincode}
                          onChange={(e) =>
                            setNewAddress({ ...newAddress, pincode: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-sm btn-primary"
                      disabled={savingAddress}
                    >
                      {savingAddress ? 'Saving...' : 'Save Address'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white py-3">
                <h5 className="fw-bold mb-0">2. Items in Order</h5>
              </div>
              <div className="list-group list-group-flush">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="list-group-item d-flex justify-content-between align-items-center py-3"
                  >
                    <div>
                      <div className="fw-semibold">{item.productName}</div>
                      <div className="text-secondary small">
                        {item.quantity} × {formatCurrency(item.price)}
                      </div>
                    </div>
                    <div className="fw-bold">{formatCurrency(item.subtotal)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Payment &amp; Confirmation</h5>
                <p className="text-secondary small">
                  Stock is validated atomically on the server and inventory is deducted only upon
                  successful order placement.
                </p>
                <hr />
                <div className="d-flex justify-content-between fs-5 fw-bold mb-4">
                  <span>Order Total</span>
                  <span className="text-primary">{formatCurrency(cart?.totalAmount)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-success btn-lg w-100 fw-semibold mb-2"
                  disabled={placingOrder || !selectedAddressId}
                  onClick={handlePlaceOrder}
                >
                  {placingOrder ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle me-2"></i>Place Order
                    </>
                  )}
                </button>
                <Link to="/cart" className="btn btn-outline-secondary w-100">
                  Back to Cart
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
