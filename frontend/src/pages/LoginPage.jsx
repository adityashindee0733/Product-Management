import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import { parseApiError } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'User', email: 'user@example.com', password: 'User@1234' },
  { label: 'Admin', email: 'admin@example.com', password: 'Admin@1234' },
  { label: 'Super Admin', email: 'superadmin@example.com', password: 'SuperAdmin@1234' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const redirectTarget = location.state?.from?.pathname;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const authData = await login(email.trim(), password);
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else if (authData.user?.roleName === 'SUPER_ADMIN') {
        navigate('/super-admin', { replace: true });
      } else if (authData.user?.roleName === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(parseApiError(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-4 p-md-5">
              <div className="text-center mb-4">
                <div className="navbar-brand-icon mx-auto mb-3" style={{ width: 48, height: 48 }}>
                  <i className="bi bi-box-seam-fill fs-4"></i>
                </div>
                <h2 className="fw-bold mb-1">Welcome Back</h2>
                <p className="text-secondary small mb-0">
                  Sign in to manage products, cart, addresses, and orders.
                </p>
              </div>

              <ErrorAlert error={error} onClose={() => setError(null)} />

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="loginEmail" className="form-label fw-semibold">
                    Email Address
                  </label>
                  <input
                    id="loginEmail"
                    type="email"
                    className="form-control form-control-lg"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="loginPassword" className="form-label fw-semibold">
                    Password
                  </label>
                  <input
                    id="loginPassword"
                    type="password"
                    className="form-control form-control-lg"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>

              <div className="mt-4 pt-3 border-top">
                <div className="text-secondary small fw-semibold mb-2">
                  Quick Fill Seeded Demo Accounts:
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.label}
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => fillDemo(acct)}
                    >
                      {acct.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-center text-secondary small mt-4 mb-0">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="fw-semibold text-decoration-none">
                  Create one
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
