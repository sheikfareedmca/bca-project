import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const userLinks = [
  { to: '/user', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/buy', label: 'Buy a new car', icon: 'bi-bag-check' },
  { to: '/cars', label: 'Rental fleet', icon: 'bi-car-front' },
  { to: '/user/bookings', label: 'My bookings', icon: 'bi-calendar-check' },
  { to: '/user/purchases', label: 'My car orders', icon: 'bi-bag' },
  { to: '/user/pre-bookings', label: 'Pre-bookings', icon: 'bi-bookmark-star' },
  { to: '/user/notifications', label: 'Notifications', icon: 'bi-bell' },
  { to: '/user/profile', label: 'My profile', icon: 'bi-person-gear' },
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/admin/brands', label: 'Manage brands', icon: 'bi-award' },
  { to: '/admin/cars', label: 'Manage cars', icon: 'bi-car-front-fill' },
  { to: '/admin/variants', label: 'Variants', icon: 'bi-sliders' },
  { to: '/admin/upcoming-cars', label: 'Upcoming cars', icon: 'bi-stars' },
  { to: '/admin/pre-bookings', label: 'Pre-bookings', icon: 'bi-bookmark-star' },
  { to: '/admin/bookings', label: 'Bookings', icon: 'bi-journal-check' },
  { to: '/admin/orders', label: 'New car orders', icon: 'bi-bag-check' },
  { to: '/admin/customers', label: 'Customers', icon: 'bi-people' },
  { to: '/admin/reports', label: 'Reports', icon: 'bi-bar-chart-line' },
];

const showroomLinks = [
  { to: '/admin', label: 'Showroom dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/admin/orders', label: 'Sales orders', icon: 'bi-bag-check' },
  { to: '/admin/showroom', label: 'Showroom profile', icon: 'bi-shop' },
  { to: '/showrooms', label: 'Public directory', icon: 'bi-globe2' },
];

const superLinks = [
  { to: '/superadmin', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/superadmin/users', label: 'Users', icon: 'bi-people-fill' },
  { to: '/superadmin/admins', label: 'Admins', icon: 'bi-person-badge' },
  { to: '/superadmin/showrooms', label: 'Showrooms', icon: 'bi-shop' },
  { to: '/admin/brands', label: 'Brands', icon: 'bi-award' },
  { to: '/superadmin/cars', label: 'All cars', icon: 'bi-car-front-fill' },
  { to: '/superadmin/upcoming-cars', label: 'Upcoming cars', icon: 'bi-stars' },
  { to: '/superadmin/bookings', label: 'All bookings', icon: 'bi-journal-check' },
  { to: '/superadmin/orders', label: 'New car orders', icon: 'bi-bag-check' },
  { to: '/admin/pre-bookings', label: 'Pre-bookings', icon: 'bi-bookmark-star' },
  { to: '/superadmin/payments', label: 'Payments', icon: 'bi-credit-card' },
  { to: '/admin/customers', label: 'Customers', icon: 'bi-person-lines-fill' },
  { to: '/superadmin/reports', label: 'Reports & analytics', icon: 'bi-graph-up-arrow' },
  { to: '/superadmin/activity-logs', label: 'Activity logs', icon: 'bi-clock-history' },
  { to: '/superadmin/settings', label: 'System settings', icon: 'bi-gear' },
];

const titles = {
  '/user': 'Customer dashboard',
  '/user/bookings': 'My bookings',
  '/user/purchases': 'My new car orders',
  '/user/pre-bookings': 'My pre-bookings',
  '/user/notifications': 'Notifications',
  '/user/profile': 'My profile',
  '/admin': 'Admin dashboard',
  '/admin/brands': 'Car brand management',
  '/admin/cars': 'Car management',
  '/admin/cars/new': 'Add new car',
  '/admin/variants': 'Car variants',
  '/admin/upcoming-cars': 'Upcoming cars',
  '/admin/pre-bookings': 'Pre-booking requests',
  '/admin/bookings': 'Booking management',
  '/admin/orders': 'New car sales orders',
  '/admin/customers': 'Customer management',
  '/admin/reports': 'Reports',
  '/admin/showroom': 'My showroom',
  '/superadmin': 'Super admin dashboard',
  '/superadmin/users': 'User management',
  '/superadmin/admins': 'Admin management',
  '/superadmin/showrooms': 'Showroom partners',
  '/superadmin/cars': 'All cars',
  '/superadmin/upcoming-cars': 'Upcoming cars',
  '/superadmin/bookings': 'All bookings',
  '/superadmin/orders': 'All new car orders',
  '/superadmin/payments': 'Payments & transactions',
  '/superadmin/reports': 'Reports & analytics',
  '/superadmin/activity-logs': 'Activity logs',
  '/superadmin/settings': 'System settings',
};

export default function DashboardLayout() {
  const { user, logout, settings } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  const isShowroomOwner = user?.role === 'admin' && Boolean(user?.showroom);
  const links = isShowroomOwner
    ? showroomLinks
    : user?.role === 'superadmin'
      ? superLinks
      : user?.role === 'admin'
        ? adminLinks
        : userLinks;
  const title = titles[location.pathname] || (location.pathname.includes('/edit') ? 'Edit car' : 'Dashboard');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="dash-shell">
      <aside className={`dash-side ${open ? 'open' : ''}`}>
        <Link to="/" className="brand-mark mb-4">
          <span className="brand-badge">IC</span>
          <span>
            <span className="brand-name d-block">INDIAN CAR</span>
            <span className="brand-sub">Sales & booking system</span>
          </span>
        </Link>

        <div className="dash-nav-label">
          {isShowroomOwner ? 'Showroom console' : user?.role === 'superadmin' ? 'Super admin' : user?.role === 'admin' ? 'Admin console' : 'My account'}
        </div>
        {links.map((link) => (
          <NavLink
            key={link.to + link.label}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `dash-link ${isActive ? 'active' : ''}`}
          >
            <i className={`bi ${link.icon}`} />
            {link.label}
          </NavLink>
        ))}

        <div className="dash-nav-label">Shortcuts</div>
        <Link to="/" className="dash-link">
          <i className="bi bi-globe2" /> Public website
        </Link>
        <Link to="/buy" className="dash-link">
          <i className="bi bi-bag-check" /> Buy a new car
        </Link>
        <Link to="/cars" className="dash-link">
          <i className="bi bi-search" /> Find a rental car
        </Link>

        <div className="mt-4 p-3 rounded-3" style={{ background: 'rgba(212,175,55,.1)' }}>
          <div className="small" style={{ color: 'rgba(255,255,255,.7)' }}>
            Signed in as
          </div>
          <div className="fw-semibold mt-1" style={{ color: '#fff', fontSize: '.86rem' }}>
            {user?.name}
          </div>
          <div className="mt-1" style={{ color: 'rgba(255,255,255,.45)', fontSize: '.72rem' }}>
            {user?.email}
          </div>
          <button type="button" className="btn btn-sm btn-outline-light-gold w-100 mt-3" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" /> Sign out
          </button>
        </div>
      </aside>

      <div className={`side-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} role="presentation" />

      <div className="dash-main">
        <div className="dash-topbar">
          <button type="button" className="side-toggle" onClick={() => setOpen((value) => !value)} aria-label="Toggle sidebar">
            <i className="bi bi-list" />
          </button>
          <div className="flex-grow-1">
            <h1 className="dash-title">{title}</h1>
            <p className="dash-sub d-none d-sm-block">
              {settings.siteName || 'Indian Car Booking'} · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>

          <Link to="/" className="btn btn-sm btn-outline-ink d-none d-md-inline-flex">
            <i className="bi bi-house" /> Home
          </Link>

          <div className="position-relative">
            <button type="button" className="btn btn-sm btn-outline-ink d-flex align-items-center gap-2" onClick={() => setMenu((value) => !value)}>
              <span className="nav-avatar">{initials(user?.name)}</span>
              <span className="d-none d-lg-inline">{user?.name?.split(' ')[0]}</span>
              <i className="bi bi-chevron-down small" />
            </button>
            {menu ? (
              <div className="panel position-absolute end-0 mt-2 p-2" style={{ minWidth: 210, zIndex: 1050 }}>
                <div className="px-2 py-1">
                  <div className="small fw-semibold">{user?.name}</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    {user?.email}
                  </div>
                </div>
                {user?.role === 'user' ? (
                  <Link to="/user/profile" className="dash-link" style={{ color: '#111' }}>
                    <i className="bi bi-person" style={{ color: '#a8842b' }} /> Profile
                  </Link>
                ) : null}
                <button type="button" className="dash-link w-100 border-0 bg-transparent" style={{ color: '#111' }} onClick={handleLogout}>
                  <i className="bi bi-box-arrow-right" style={{ color: '#a8842b' }} /> Sign out
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="dash-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
