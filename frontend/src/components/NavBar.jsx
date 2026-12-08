import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const displayName =
    customer?.name || customer?.email || (role === 'agent' ? 'Agent' : 'Customer');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? '/my-parcels' : '/'} className="navbar-brand">
          <span className="brand-mark" aria-hidden="true">
            SP
          </span>
          <span className="brand-text">SwiftParcel</span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          {token ? (
            <>
              <NavLink
                to="/book"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                Book Parcel
              </NavLink>
              <NavLink
                to="/my-parcels"
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                My Parcels
              </NavLink>
              {role === 'agent' && (
                <NavLink
                  to="/agent"
                  className={({ isActive }) =>
                    isActive ? 'nav-link active' : 'nav-link'
                  }
                >
                  Agent Panel
                </NavLink>
              )}
            </>
          ) : (
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              Login
            </NavLink>
          )}
        </nav>

        {token && (
          <div className="navbar-user">
            <span className="user-pill" title={customer?.email || displayName}>
              {displayName}
              {role ? <span className="user-role">{role}</span> : null}
            </span>
            <button
              type="button"
              className="btn btn-outline-light btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
