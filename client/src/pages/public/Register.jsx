import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { settingsService } from '../../services';
import { getErrorMessage } from '../../api/axios';

const emptyForm = {
  name: '',
  email: '',
  mobile: '',
  dob: '',
  gender: '',
  state: '',
  city: '',
  address: '',
  password: '',
  confirmPassword: '',
};

export default function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [states, setStates] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) navigate('/user', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    settingsService
      .meta()
      .then(({ data }) => setStates(data.meta.states || []))
      .catch(() => {});
  }, []);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }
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
      await register({ ...form, dob: form.dob || undefined });
      toast.success('Account created. Welcome aboard!');
      navigate('/user');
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
          <span className="eyebrow light">Join the club</span>
          <h2 style={{ color: '#fff', fontSize: '2.1rem', lineHeight: 1.15 }}>
            Your next road trip
            <br />
            starts here.
          </h2>
          <p style={{ color: 'rgba(255,255,255,.7)' }}>
            Create a free account to check live availability, book verified cars and pre-book upcoming Indian launches.
          </p>
          <div className="d-flex flex-column gap-2 mt-4" style={{ color: 'rgba(255,255,255,.75)', fontSize: '.86rem' }}>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> No joining fee
            </span>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> Booking history & digital receipts
            </span>
            <span>
              <i className="bi bi-check-circle-fill text-gold me-2" /> Cancel online anytime
            </span>
          </div>
        </div>
      </aside>

      <div className="auth-card-wrap">
        <div className="auth-card" style={{ maxWidth: 560 }}>
          <h2>Create your account</h2>
          <p className="text-muted small mb-4">All fields marked * are required.</p>

          <form onSubmit={submit}>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label">Full name *</label>
                <input className="form-control" value={form.name} onChange={update('name')} required placeholder="As per driving licence" />
              </div>
              <div className="col-md-6">
                <label className="form-label">Email address *</label>
                <input type="email" className="form-control" value={form.email} onChange={update('email')} required placeholder="you@example.com" />
              </div>
              <div className="col-md-6">
                <label className="form-label">Mobile number *</label>
                <input
                  className="form-control"
                  value={form.mobile}
                  onChange={update('mobile')}
                  required
                  placeholder="9876543210"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                />
                <div className="input-hint">Indian mobile numbers start with 6–9.</div>
              </div>
              <div className="col-md-6">
                <label className="form-label">Date of birth *</label>
                <input type="date" className="form-control" value={form.dob} onChange={update('dob')} required max={new Date().toISOString().slice(0, 10)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Gender</label>
                <select className="form-select" value={form.gender} onChange={update('gender')}>
                  <option value="">Prefer not to say</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">State *</label>
                <select className="form-select" value={form.state} onChange={update('state')} required>
                  <option value="">Select state / UT</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">City *</label>
                <input className="form-control" value={form.city} onChange={update('city')} required placeholder="Bengaluru" />
              </div>
              <div className="col-12">
                <label className="form-label">Full address *</label>
                <textarea className="form-control" rows="2" value={form.address} onChange={update('address')} required placeholder="House / street / area / PIN code" />
              </div>
              <div className="col-md-6">
                <label className="form-label">Password *</label>
                <div className="position-relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control pe-5"
                    value={form.password}
                    onChange={update('password')}
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                  />
                  <button
                    type="button"
                    className="position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent pe-3"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label="Toggle password visibility"
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} text-muted`} />
                  </button>
                </div>
              </div>
              <div className="col-md-6">
                <label className="form-label">Confirm password *</label>
                <input type="password" className="form-control" value={form.confirmPassword} onChange={update('confirmPassword')} required minLength={6} />
              </div>
            </div>

            <button type="submit" className="btn btn-gold w-100 mt-4" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'} <i className="bi bi-arrow-right" />
            </button>
          </form>

          <p className="text-center small text-muted mt-3 mb-0">
            Already registered?{' '}
            <Link to="/login" className="text-gold fw-semibold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
