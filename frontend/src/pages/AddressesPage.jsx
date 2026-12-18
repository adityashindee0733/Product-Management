import { useEffect, useState } from 'react';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { addressService } from '../services/addressService';
import { parseApiError } from '../services/api';

const EMPTY_FORM = { street: '', city: '', state: '', pincode: '' };

export default function AddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  const loadAddresses = async () => {
    setLoading(true);
    try {
      const data = await addressService.getAll();
      setAddresses(data);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load addresses'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      };
      if (editingId) {
        await addressService.update(editingId, payload);
        setSuccess('Address updated successfully.');
      } else {
        await addressService.create(payload);
        setSuccess('Address added successfully.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadAddresses();
    } catch (err) {
      setError(parseApiError(err, 'Could not save address'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    });
    setError(null);
    setSuccess('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (id) => {
    setError(null);
    setSuccess('');
    try {
      await addressService.remove(id);
      setSuccess('Address deleted.');
      await loadAddresses();
    } catch (err) {
      setError(parseApiError(err, 'Could not delete address'));
    }
  };

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Address Management</h2>
        <p className="text-secondary small mb-0">
          Add, update, or remove your saved shipping addresses.
        </p>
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

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white py-3">
              <h5 className="fw-bold mb-0">
                {editingId ? 'Edit Address' : 'Add New Address'}
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Street Address</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="123 MG Road"
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                    required
                  />
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label fw-semibold small">City</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Bengaluru"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label fw-semibold small">State</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Karnataka"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label fw-semibold small">Pincode (6 digits)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="560001"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    required
                  />
                </div>

                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary flex-grow-1" disabled={saving}>
                    {saving
                      ? 'Saving...'
                      : editingId
                      ? 'Update Address'
                      : 'Add Address'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={cancelEdit}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          {loading ? (
            <LoadingSpinner message="Loading saved addresses..." />
          ) : addresses.length === 0 ? (
            <div className="card border-0 shadow-sm text-center py-5">
              <div className="card-body">
                <i className="bi bi-geo-alt display-4 text-secondary d-block mb-2"></i>
                <h5 className="fw-semibold">No saved addresses yet</h5>
                <p className="text-secondary small mb-0">
                  Use the form on the left to add your first shipping address.
                </p>
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {addresses.map((addr) => (
                <div key={addr.id} className="col-md-6">
                  <div className="card border-0 shadow-sm h-100">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <span className="badge bg-primary-subtle text-primary">
                          Address #{addr.id}
                        </span>
                      </div>
                      <p className="fw-semibold mb-1">{addr.street}</p>
                      <p className="text-secondary small mb-3 flex-grow-1">
                        {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-outline-primary flex-grow-1"
                          onClick={() => startEdit(addr)}
                        >
                          <i className="bi bi-pencil me-1"></i>Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(addr.id)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
