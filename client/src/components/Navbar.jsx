import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationService } from '../services';
import { initials } from '../utils/format';

const links = [
  { to: '/', label: 'Home' },
  { to: '/buy', label: 'Buy a car' },
  { to: '/cars', label: 'Fleet' },
  { to: '/showrooms', label: 'Showrooms' },
  { to: '/upcoming-cars', label: 'Upcoming' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

const dashboardPath = (role) => (role === 'superadmin' ? '/superadmin' : role === 'admin' ? '/admin' : '/user');

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  const [unread, setUnread] = useState(0);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = window.scrollY || document.documentElement.scrollTop;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(top > 12);
      setProgress(max > 120 ? Math.min(1, Math.max(0, top / max)) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user || user.role !== 'user') {
      setUnread(0);
      return;
    }
    notificationService
      .mine()
      .then(({ data }) => setUnread(data.unread || 0))
      .catch(() => setUnread(0));
  }, [user, location.pathname]);

  const handleLogout = async () => {
    await logout();
    setMenu(false);
    navigate('/');
  };

  return (
    <header className={`site-nav sticky-top ${scrolled ? 'scrolled' : ''}`}>
      <div className="container nav-shell">
        <Link to="/" className="brand-mark">
          <span className="brand-badge">IC</span>
          <span className="brand-text">
            <span className="brand-name">INDIAN CAR BOOKING</span>
            <span className="brand-sub">New car sales &amp; rentals · India</span>
          </span>
        </Link>

        <nav className="nav-center d-none d-xl-flex" aria-label="Primary">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => `nav-link-icb ${isActive ? 'active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions d-none d-xl-flex">
          {user ? (
            <>
              {user.role === 'user' ? (
                <Link to="/user/notifications" className="nav-bell" aria-label="Notifications">
                  <i className="bi bi-bell" />
                  {unread > 0 ? <span className="dot" /> : null}
                </Link>
              ) : null}
              <div className="position-relative">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-ink d-flex align-items-center gap-2"
                  onClick={() => setMenu((value) => !value)}
                  aria-expanded={menu}
                >
                  <span className="nav-avatar">{initials(user.name)}</span>
                  <span className="d-none d-xl-inline">{user.name.split(' ')[0]}</span>
                  <i className="bi bi-chevron-down small" />
                </button>
                {menu ? (
                  <div
                    className="panel position-absolute end-0 mt-2 p-2"
                    style={{ minWidth: 220, zIndex: 1050 }}
                    onMouseLeave={() => setMenu(false)}
                  >
                    <div className="px-2 py-1 mb-1">
                      <div className="small fw-semibold">{user.name}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {user.email}
                      </div>
                      <span className="badge-soft primary mt-2">{user.role}</span>
                    </div>
                    <Link to={dashboardPath(user.role)} className="dash-link" style={{ color: '#111' }}>
                      <i className="bi bi-speedometer2" style={{ color: '#a8842b' }} /> Dashboard
                    </Link>
                    {user.role === 'user' ? (
                      <>
                        <Link to="/user/bookings" className="dash-link" style={{ color: '#111' }}>
                          <i className="bi bi-calendar-check" style={{ color: '#a8842b' }} /> My bookings
                        </Link>
                        <Link to="/user/purchases" className="dash-link" style={{ color: '#111' }}>
                          <i className="bi bi-bag-check" style={{ color: '#a8842b' }} /> New car orders
                        </Link>
                        <Link to="/user/profile" className="dash-link" style={{ color: '#111' }}>
                          <i className="bi bi-person" style={{ color: '#a8842b' }} /> Profile
                        </Link>
                      </>
                    ) : null}
                    <button
                      type="button"
                      className="dash-link w-100 border-0 bg-transparent"
                      style={{ color: '#111' }}
                      onClick={handleLogout}
                    >
                      <i className="bi bi-box-arrow-right" style={{ color: '#a8842b' }} /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-sm btn-outline-ink">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-sm btn-gold">
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="side-toggle d-grid d-xl-none"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`} />
        </button>
      </div>

      <span className="nav-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />

      {open ? (
        <div className="container d-xl-none">
          <div className="nav-drawer">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className="dash-link" style={{ color: '#111' }}>
                {link.label}
              </NavLink>
            ))}
            <div className="d-flex gap-2 mt-3">
              {user ? (
                <>
                  <Link to={dashboardPath(user.role)} className="btn btn-sm btn-ink flex-fill">
                    Dashboard
                  </Link>
                  <button type="button" className="btn btn-sm btn-outline-ink" onClick={handleLogout}>
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-sm btn-outline-ink flex-fill">
                    Sign in
                  </Link>
                  <Link to="/register" className="btn btn-sm btn-gold flex-fill">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
