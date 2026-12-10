import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, initials } from '../../utils/format';

const blank = { name: '', email: '', mobile: '', password: '', state: '', city: '', address: '', isActive: true };

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 12 };
    if (search) params.q = search;
    if (status) params.status = status;
    superAdminService
      .users(params)
      .then(({ data }) => {
        setUsers(data.users || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      name: user.name || '',
      email: user.email || '',
      mobile: user.mobile || '',
      password: '',
      state: user.state || '',
      city: user.city || '',
      address: user.address || '',
      isActive: user.isActive,
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (editing) {
        await superAdminService.updateUser(editing._id, payload);
        toast.success('User updated.');
      } else {
        await superAdminService.createUser(payload);
        toast.success('User created.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (user, changes) => {
    try {
      await superAdminService.updateUserStatus(user._id, changes);
      toast.success('User status updated.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Delete user ${user.email}? Users with active bookings cannot be deleted.`)) return;
    try {
      await superAdminService.deleteUser(user._id);
      toast.success('User deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">User management</h2>
          <p className="dash-sub">{total} customers · full account control</p>
        </div>
        <div className="d-flex gap-2">
          <input className="form-control form-control-sm" placeholder="Search users" style={{ width: 200 }} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          <select className="form-select form-select-sm" style={{ width: 140 }} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All users</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="blocked">Blocked</option>
          </select>
          <button type="button" className="btn btn-sm btn-gold" onClick={openCreate}>
            <i className="bi bi-plus-lg" /> Add user
          </button>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : users.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Contact</th>
                    <th>Location</th>
                    <th>Bookings</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="nav-avatar">{initials(user.name)}</span>
                          <div className="fw-semibold small">{user.name}</div>
                        </div>
                      </td>
                      <td className="small">
                        {user.email}
                        <div className="text-muted">{user.mobile}</div>
                      </td>
                      <td className="small">
                        {user.city || '—'}
                        <div className="text-muted">{user.state || '—'}</div>
                      </td>
                      <td className="small">{user.totalBookings}</td>
                      <td className="small text-muted">{formatDate(user.createdAt)}</td>
                      <td>
                        <span className={`badge-soft ${user.isBlocked ? 'danger' : user.isActive ? 'success' : 'secondary'}`}>
                          {user.isBlocked ? 'Blocked' : user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openEdit(user)} title="Edit">
                            <i className="bi bi-pencil" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-ink"
                            onClick={() => toggle(user, { isActive: !user.isActive, isBlocked: false })}
                            title={user.isActive ? 'Deactivate' : 'Activate'}
                          >
                            <i className={`bi ${user.isActive ? 'bi-person-dash' : 'bi-person-check'}`} />
                          </button>
                          <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => remove(user)} title="Delete">
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-3">
              <Pagination page={page} pages={pages} onChange={setPage} />
            </div>
          </>
        ) : (
          <EmptyState icon="bi-people" title="No users found" />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add customer'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="user-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save user'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={submit}>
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
              <label className="form-label">{editing ? 'New password (optional)' : 'Password'}</label>
              <input type="password" className="form-control" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={6} placeholder={editing ? 'Leave blank to keep' : 'Minimum 6 characters'} />
            </div>
            <div className="col-md-6">
              <label className="form-label">State</label>
              <input className="form-control" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">City</label>
              <input className="form-control" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">Address</label>
              <textarea className="form-control" rows="2" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="user-active" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                <label className="form-check-label small" htmlFor="user-active">
                  Account is active
                </label>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
