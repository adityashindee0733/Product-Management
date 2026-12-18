import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import { parseApiError } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError({ message: 'Password must contain at least 8 characters.' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError({ message: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(parseApiError(err, 'Unable to register account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-4 p-md-5">
              <div className="text-center mb-4">
                <h2 className="fw-bold mb-1">Create Account</h2>
                <p className="text-secondary small mb-0">
                  Register as a customer to shop, manage addresses, and place orders.
                </p>
              </div>

              <ErrorAlert error={error} onClose={() => setError(null)} />

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="regName" className="form-label fw-semibold">
                    Full Name
                  </label>
                  <input
                    id="regName"
                    name="name"
                    type="text"
                    className="form-control"
                    placeholder="John Doe"
                    maxLength={100}
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="regEmail" className="form-label fw-semibold">
                    Email Address
                  </label>
                  <input
                    id="regEmail"
                    name="email"
                    type="email"
                    className="form-control"
                    placeholder="john@example.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="regPassword" className="form-label fw-semibold">
                    Password
                  </label>
                  <input
                    id="regPassword"
                    name="password"
                    type="password"
                    className="form-control"
                    placeholder="At least 8 characters"
                    minLength={8}
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="regConfirm" className="form-label fw-semibold">
                    Confirm Password
                  </label>
                  <input
                    id="regConfirm"
                    name="confirmPassword"
                    type="password"
                    className="form-control"
                    placeholder="Re-enter password"
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg w-100 fw-semibold"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Creating Account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>

              <p className="text-center text-secondary small mt-4 mb-0">
                Already have an account?{' '}
                <Link to="/login" className="fw-semibold text-decoration-none">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
