import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authService } from '../../services';
import { getErrorMessage } from '../../api/axios';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await authService.resetPassword(token, form);
      toast.success(data.message);
      navigate('/login');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <img src="/static/cars/luxury.jpg" alt="" />
        <div className="inner">
          <span className="eyebrow light">Secure reset</span>
          <h2 style={{ color: '#fff', fontSize: '2rem', lineHeight: 1.2 }}>Choose a new password.</h2>
          <p style={{ color: 'rgba(255,255,255,.7)' }}>Passwords are hashed with bcrypt — we never store them in plain text.</p>
        </div>
      </aside>

      <div className="auth-card-wrap">
        <div className="auth-card">
          <h2>Set a new password</h2>
          <p className="text-muted small mb-4">Your reset link is valid for 30 minutes from generation.</p>
          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label">New password</label>
              <input
                type="password"
                className="form-control"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
              />
            </div>
            <div className="mb-4">
              <label className="form-label">Confirm new password</label>
              <input
                type="password"
                className="form-control"
                value={form.confirmPassword}
                onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                required
                minLength={6}
              />
            </div>
            <button type="submit" className="btn btn-gold w-100" disabled={submitting}>
              {submitting ? 'Saving…' : 'Reset password'}
            </button>
            <p className="text-center small text-muted mt-3 mb-0">
              <Link to="/login" className="text-gold fw-semibold">
                Back to sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
