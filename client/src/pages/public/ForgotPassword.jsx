import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authService } from '../../services';
import { getErrorMessage } from '../../api/axios';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [resetUrl, setResetUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await authService.forgotPassword(email);
      setSent(true);
      if (data.resetUrl) setResetUrl(data.resetUrl);
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <img src="/static/cars/ev.jpg" alt="" />
        <div className="inner">
          <span className="eyebrow light">Account recovery</span>
          <h2 style={{ color: '#fff', fontSize: '2rem', lineHeight: 1.2 }}>Back on the road in a minute.</h2>
          <p style={{ color: 'rgba(255,255,255,.7)' }}>
            Password reset links expire in 30 minutes for your security. Never share your link with anyone.
          </p>
        </div>
      </aside>

      <div className="auth-card-wrap">
        <div className="auth-card">
          <h2>Reset your password</h2>
          <p className="text-muted small mb-4">
            Enter the email linked to your account and we will generate a secure reset link.
          </p>

          {sent ? (
            <div>
              <div className="alert" style={{ background: '#fdf8e7', border: '1px solid rgba(212,175,55,.4)' }}>
                <div className="fw-semibold small mb-1">
                  <i className="bi bi-envelope-check text-gold me-2" /> Reset link generated
                </div>
                <p className="small mb-0">
                  If an account exists for <strong>{email}</strong>, a reset link has been created. In production this is
                  emailed; in development the link is shown below.
                </p>
              </div>
              {resetUrl ? (
                <Link to={resetUrl} className="btn btn-ink w-100 mb-2">
                  Open reset link now
                </Link>
              ) : null}
              <Link to="/login" className="btn btn-outline-ink w-100">
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="mb-4">
                <label className="form-label">Email address</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </div>
              <button type="submit" className="btn btn-gold w-100" disabled={submitting}>
                {submitting ? 'Generating…' : 'Send reset link'}
              </button>
              <p className="text-center small text-muted mt-3 mb-0">
                <Link to="/login" className="text-gold fw-semibold">
                  Back to sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
