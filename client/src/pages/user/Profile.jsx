import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { useAuth } from '../../context/AuthContext';
import { authService, settingsService, bookingService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, initials, inr, toInputDate } from '../../utils/format';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [states, setStates] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    dob: '',
    gender: '',
    state: '',
    city: '',
    address: '',
    drivingLicence: '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        mobile: user.mobile || '',
        dob: toInputDate(user.dob),
        gender: user.gender || '',
        state: user.state || '',
        city: user.city || '',
        address: user.address || '',
        drivingLicence: user.drivingLicence || '',
      });
    }
  }, [user]);

  useEffect(() => {
    settingsService
      .meta()
      .then(({ data }) => setStates(data.meta.states || []))
      .catch(() => {});
    bookingService
      .myBookings()
      .then(({ data }) => setSummary(data.summary || null))
      .catch(() => {});
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await authService.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await authService.changePassword(passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="dash-title">My profile</h2>
          <p className="dash-sub">Keep your contact details and licence information up to date.</p>
        </div>
        <Link to="/user/bookings" className="btn btn-sm btn-outline-ink">
          View booking history
        </Link>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="panel p-4 text-center">
            <div className="avatar-lg mx-auto mb-3">{initials(user?.name)}</div>
            <h3 className="h5 fw-bold mb-1">{user?.name}</h3>
            <div className="small text-muted">{user?.email}</div>
            <span className="badge-soft primary mt-2">{user?.role}</span>

            <div className="divider-gold" />

            <div className="row g-2 text-start">
              <div className="col-6">
                <div className="spec-item">
                  <span>Bookings</span>
                  <strong>{summary?.total || 0}</strong>
                </div>
              </div>
              <div className="col-6">
                <div className="spec-item">
                  <span>Completed</span>
                  <strong>{summary?.Completed || 0}</strong>
                </div>
              </div>
              <div className="col-6">
                <div className="spec-item">
                  <span>Lifetime value</span>
                  <strong>{inr(summary?.revenue || 0)}</strong>
                </div>
              </div>
              <div className="col-6">
                <div className="spec-item">
                  <span>Member since</span>
                  <strong>{formatDate(user?.createdAt)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="panel p-4 mt-4">
            <h4 className="h6 fw-bold mb-3">Change password</h4>
            <form onSubmit={changePassword}>
              <div className="mb-2">
                <label className="form-label">Current password</label>
                <input
                  type="password"
                  className="form-control"
                  value={passwords.currentPassword}
                  onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label">New password</label>
                <input
                  type="password"
                  className="form-control"
                  value={passwords.newPassword}
                  onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
                  minLength={6}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm new password</label>
                <input
                  type="password"
                  className="form-control"
                  value={passwords.confirmPassword}
                  onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })}
                  minLength={6}
                  required
                />
              </div>
              <button type="submit" className="btn btn-ink w-100" disabled={savingPassword}>
                {savingPassword ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="panel">
            <div className="panel-head">
              <h5>Personal details</h5>
              <span className="small text-muted">Email cannot be changed</span>
            </div>
            <div className="panel-body">
              <form onSubmit={saveProfile}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Full name</label>
                    <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Email address</label>
                    <input className="form-control" value={user?.email || ''} disabled />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Mobile number</label>
                    <input
                      className="form-control"
                      value={form.mobile}
                      onChange={(event) => setForm({ ...form, mobile: event.target.value })}
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Date of birth</label>
                    <input type="date" className="form-control" value={form.dob} onChange={(event) => setForm({ ...form, dob: event.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
                      <option value="">Prefer not to say</option>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Driving licence</label>
                    <input
                      className="form-control"
                      value={form.drivingLicence}
                      onChange={(event) => setForm({ ...form, drivingLicence: event.target.value.toUpperCase() })}
                      placeholder="MH1220110012345"
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">State</label>
                    <select className="form-select" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>
                      <option value="">Select state</option>
                      {states.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">City</label>
                    <input className="form-control" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Full address</label>
                    <textarea className="form-control" rows="3" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-gold mt-4" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save changes'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
