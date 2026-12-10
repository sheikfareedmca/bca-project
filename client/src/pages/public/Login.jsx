import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/axios';

const roleCopy = {
  user: { title: 'Welcome back', sub: 'Sign in to manage bookings and pre-bookings.', redirect: '/user' },
  admin: { title: 'Admin console', sub: 'Restricted access for fleet and booking administrators.', redirect: '/admin' },
  superadmin: { title: 'Super admin', sub: 'Full system control. Every action is logged.', redirect: '/superadmin' },
};

export default function Login({ role = 'user' }) {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const copy = roleCopy[role] || roleCopy.user;

  useEffect(() => {
    if (!user) return;
    const home = user.role === 'superadmin' ? '/superadmin' : user.role === 'admin' ? '/admin' : '/user';
    navigate(home, { replace: true });
  }, [user, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const account = await login(form.email.trim(), form.password, role);
      toast.success(`Signed in as ${account.name.split(' ')[0]}.`);
      const from = location.state?.from;
      const allowedHome = account.role === 'superadmin' ? '/superadmin' : account.role === 'admin' ? '/admin' : '/user';
      if (from && (account.role === 'user' || from.startsWith(`/${account.role === 'admin' ? 'admin' : 'superadmin'}`))) {
        navigate(from, { replace: true });
      } else {
        navigate(allowedHome, { replace: true });
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <img src="/static/cars/hero.jpg" alt="" />
        <div className="inner">
          <span className="eyebrow light">Indian Car Booking</span>
          <h2 style={{ color: '#fff', fontSize: '2.1rem', lineHeight: 1.15 }}>
            One account.
            <br />
            Every Indian road.
          </h2>
          <p style={{ color: 'rgba(255,255,255,.7)' }}>
            Live fleet availability, server-validated pricing, digital receipts and pre-booking status — all in one
            dashboard.
          </p>
          <div className="d-flex flex-column gap-2 mt-4" style={{ color: 'rgba(255,255,255,.75)', fontSize: '.86rem' }}>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> 130+ Indian models
            </span>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> Refundable security deposit
            </span>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> Secure JWT sessions
            </span>
          </div>
        </div>
      </aside>

      <div className="auth-card-wrap">
        <div className="auth-card">
          <div className="role-tabs">
            <Link to="/login" className={role === 'user' ? 'active' : ''}>
              Customer
            </Link>
            <Link to="/admin/login" className={role === 'admin' ? 'active' : ''}>
              Admin
            </Link>
            <Link to="/superadmin/login" className={role === 'superadmin' ? 'active' : ''}>
              Super admin
            </Link>
          </div>

          <h2>{copy.title}</h2>
          <p className="text-muted small mb-4">{copy.sub}</p>

          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label">Email address</label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>
            <div className="mb-2">
              <label className="form-label">Password</label>
              <div className="position-relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-control pe-5"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent pe-3"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-muted`} />
                </button>
              </div>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="remember" defaultChecked />
                <label className="form-check-label small" htmlFor="remember">
                  Keep me signed in
                </label>
              </div>
              {role === 'user' ? (
                <Link to="/forgot-password" className="small text-gold fw-semibold">
                  Forgot password?
                </Link>
              ) : null}
            </div>

            <button type="submit" className="btn btn-gold w-100" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'} <i className="bi bi-arrow-right" />
            </button>
          </form>

          {role === 'user' ? (
            <p className="text-center small text-muted mt-4 mb-0">
              New to Indian Car Booking?{' '}
              <Link to="/register" className="text-gold fw-semibold">
                Create an account
              </Link>
            </p>
          ) : (
            <p className="text-center small text-muted mt-4 mb-0">
              Admin accounts are created by the super admin.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
