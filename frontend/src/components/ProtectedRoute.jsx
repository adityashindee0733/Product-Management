import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, role, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <LoadingSpinner message="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-6">
            <div className="card border-0 shadow-sm text-center p-4">
              <div className="card-body">
                <div className="display-6 text-danger mb-3">
                  <i className="bi bi-shield-lock-fill"></i>
                </div>
                <h3 className="fw-bold mb-2">Access Restricted</h3>
                <p className="text-secondary mb-4">
                  Your current role (<strong>{role}</strong>) does not have permission to view this page.
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <Link to="/dashboard" className="btn btn-primary">
                    Go to My Dashboard
                  </Link>
                  <Link to="/" className="btn btn-outline-secondary">
                    Browse Store
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
