import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { RoleBadge } from './StatusBadge';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isSuperAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom sticky-top shadow-sm">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-dark" to="/">
          <span className="navbar-brand-icon">
            <i className="bi bi-box-seam-fill"></i>
          </span>
          <span>ShopFlow</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
          aria-controls="mainNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end>
                <i className="bi bi-grid me-1"></i> Products
              </NavLink>
            </li>

            {isAuthenticated && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/dashboard">
                    <i className="bi bi-speedometer2 me-1"></i> Dashboard
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/orders">
                    <i className="bi bi-receipt me-1"></i> My Orders
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/addresses">
                    <i className="bi bi-geo-alt me-1"></i> Addresses
                  </NavLink>
                </li>
              </>
            )}

            {isAdmin && (
              <li className="nav-item">
                <NavLink className="nav-link text-primary fw-semibold" to="/admin">
                  <i className="bi bi-sliders me-1"></i> Admin Panel
                </NavLink>
              </li>
            )}

            {isSuperAdmin && (
              <li className="nav-item">
                <NavLink className="nav-link text-dark fw-semibold" to="/super-admin">
                  <i className="bi bi-shield-check me-1"></i> Super Admin
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/cart"
                  className="btn btn-outline-primary position-relative d-flex align-items-center gap-1"
                >
                  <i className="bi bi-cart3"></i>
                  <span>Cart</span>
                  {itemCount > 0 && (
                    <span className="badge rounded-pill bg-danger ms-1">{itemCount}</span>
                  )}
                </Link>

                <div className="dropdown">
                  <button
                    className="btn btn-light border dropdown-toggle d-flex align-items-center gap-2"
                    type="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    <i className="bi bi-person-circle text-primary"></i>
                    <span className="d-none d-md-inline">{user?.name}</span>
                    <RoleBadge role={user?.roleName} />
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                    <li className="px-3 py-2 border-bottom">
                      <div className="fw-semibold small">{user?.name}</div>
                      <div className="text-muted small">{user?.email}</div>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/dashboard">
                        <i className="bi bi-person me-2"></i> User Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/orders">
                        <i className="bi bi-bag-check me-2"></i> Order History
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/addresses">
                        <i className="bi bi-house-door me-2"></i> Manage Addresses
                      </Link>
                    </li>
                    {isAdmin && (
                      <li>
                        <Link className="dropdown-item" to="/admin">
                          <i className="bi bi-sliders me-2"></i> Admin Dashboard
                        </Link>
                      </li>
                    )}
                    {isSuperAdmin && (
                      <li>
                        <Link className="dropdown-item" to="/super-admin">
                          <i className="bi bi-shield-check me-2"></i> Super Admin Dashboard
                        </Link>
                      </li>
                    )}
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button className="dropdown-item text-danger" onClick={handleLogout}>
                        <i className="bi bi-box-arrow-right me-2"></i> Sign Out
                      </button>
                    </li>
                  </ul>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-primary">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
