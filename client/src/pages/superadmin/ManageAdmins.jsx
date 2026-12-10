import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { showroomService, superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDateTime, initials } from '../../utils/format';

const PERMISSIONS = [
  ['manage_brands', 'Brands'],
  ['manage_cars', 'Cars & variants'],
  ['manage_upcoming', 'Upcoming cars'],
  ['manage_bookings', 'Bookings'],
  ['manage_prebookings', 'Pre-bookings'],
  ['manage_customers', 'Customers'],
  ['view_reports', 'Reports'],
];

const blank = { name: '', email: '', mobile: '', password: '', showroom: '', permissions: PERMISSIONS.map(([key]) => key) };

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([superAdminService.admins(), showroomService.adminList()])
      .then(([adminRes, showroomRes]) => {
        setAdmins(adminRes.data.admins || []);
        setShowrooms(showroomRes.data.showrooms || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  };

  const openEdit = (admin) => {
    setEditing(admin);
    setForm({
      name: admin.name,
      email: admin.email,
      mobile: admin.mobile,
      password: '',
      showroom: admin.showroom?._id || admin.showroom || '',
      permissions: admin.permissions || [],
    });
    setOpen(true);
  };

  const togglePermission = (key) => {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(key)
        ? current.permissions.filter((item) => item !== key)
        : [...current.permissions, key],
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (editing) {
        await superAdminService.updateAdmin(editing._id, payload);
        toast.success('Admin updated.');
      } else {
        await superAdminService.createAdmin(payload);
        toast.success('Admin account created.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (admin) => {
    try {
      await superAdminService.updateAdmin(admin._id, { isActive: !admin.isActive });
      toast.success(admin.isActive ? 'Admin deactivated.' : 'Admin activated.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    try {
      await superAdminService.resetAdminPassword(resetTarget._id, newPassword);
      toast.success('Password reset. Share it securely with the admin.');
      setResetTarget(null);
      setNewPassword('');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (admin) => {
    if (!window.confirm(`Delete admin ${admin.email}?`)) return;
    try {
      await superAdminService.deleteAdmin(admin._id);
      toast.success('Admin deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Admin management</h2>
          <p className="dash-sub">{admins.length} admin accounts · permissions are enforced on every API call</p>
        </div>
        <button type="button" className="btn btn-sm btn-gold" onClick={openCreate}>
          <i className="bi bi-plus-lg" /> Create admin
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : admins.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Contact</th>
                  <th>Permissions</th>
                  <th>Last action</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span className="nav-avatar">{initials(admin.name)}</span>
                        <div>
                          <div className="fw-semibold small">{admin.name}</div>
                          <div className="small text-muted">
                        {admin.showroom?.name || 'Platform admin'} · {admin.actions} actions
                      </div>
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      {admin.email}
                      <div className="text-muted">{admin.mobile}</div>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {(admin.permissions || []).slice(0, 3).map((permission) => (
                          <span className="badge-soft secondary" key={permission}>
                            {permission.replace('manage_', '').replace('view_', '')}
                          </span>
                        ))}
                        {(admin.permissions || []).length > 3 ? <span className="badge-soft secondary">+{admin.permissions.length - 3}</span> : null}
                      </div>
                    </td>
                    <td className="small text-muted">{admin.lastActive ? formatDateTime(admin.lastActive) : '—'}</td>
                    <td>
                      <span className={`badge-soft ${admin.isActive ? 'success' : 'secondary'}`}>{admin.isActive ? 'Active' : 'Disabled'}</span>
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openEdit(admin)} title="Edit">
                          <i className="bi bi-pencil" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => setResetTarget(admin)} title="Reset password">
                          <i className="bi bi-key" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-ink"
                          onClick={() => toggleActive(admin)}
                          title={admin.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <i className={`bi ${admin.isActive ? 'bi-person-dash' : 'bi-person-check'}`} />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => remove(admin)} title="Delete">
                          <i className="bi bi-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="bi-person-badge" title="No admins yet" message="Create an admin account to delegate fleet operations." />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create admin account'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="admin-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save admin'}
            </button>
          </>
        }
      >
        <form id="admin-form" onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Full name *</label>
              <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Email *</label>
              <input type="email" className="form-control" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Mobile *</label>
              <input className="form-control" value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} pattern="[6-9][0-9]{9}" maxLength={10} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">{editing ? 'New password (optional)' : 'Password *'}</label>
              <input
                type="password"
                className="form-control"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                minLength={6}
                required={!editing}
                placeholder={editing ? 'Leave blank to keep' : 'Minimum 6 characters'}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Showroom (for dealer owners)</label>
              <select
                className="form-select"
                value={form.showroom}
                onChange={(event) => setForm({ ...form, showroom: event.target.value })}
              >
                <option value="">Platform admin — no showroom</option>
                {showrooms.map((showroom) => {
                  const takenByAnother = showroom.owner && (!editing || String(showroom.owner._id) !== String(editing._id));
                  return (
                    <option key={showroom._id} value={showroom._id} disabled={Boolean(takenByAnother)}>
                      {showroom.name} — {showroom.city}
                      {takenByAnother ? ' (assigned)' : ''}
                    </option>
                  );
                })}
              </select>
              <div className="input-hint">
                A linked admin becomes a showroom owner: they sign in at /admin/login and only see that showroom&apos;s orders.
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">Permissions</label>
              <div className="d-flex flex-wrap gap-2">
                {PERMISSIONS.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`badge-soft ${form.permissions.includes(key) ? 'primary' : 'secondary'} border-0`}
                    onClick={() => togglePermission(key)}
                  >
                    {form.permissions.includes(key) ? <i className="bi bi-check2" /> : <i className="bi bi-dash" />} {label}
                  </button>
                ))}
              </div>
              <div className="input-hint">Super admins always have full access.</div>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={resetTarget ? `Reset password · ${resetTarget.name}` : 'Reset password'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setResetTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="reset-form" className="btn btn-gold">
              Reset password
            </button>
          </>
        }
      >
        <form id="reset-form" onSubmit={resetPassword}>
          <label className="form-label">New password</label>
          <input type="password" className="form-control" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={6} required />
          <div className="input-hint">Share the new password with the admin over a secure channel.</div>
        </form>
      </Modal>
    </div>
  );
}
