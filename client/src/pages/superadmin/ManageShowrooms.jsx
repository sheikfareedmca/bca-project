import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { carOrderService, showroomService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { inr } from '../../utils/format';

const blank = {
  name: '',
  brand: '',
  owner: '',
  contactName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: 'Delhi',
  pincode: '',
  openingHours: '9:30 AM – 7:30 PM (Mon–Sat)',
  description: '',
  services: '',
  isVerified: true,
  isActive: true,
};

export default function ManageShowrooms() {
  const [showrooms, setShowrooms] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [brands, setBrands] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    showroomService
      .adminList()
      .then(({ data }) => {
        setShowrooms(data.showrooms || []);
        setAdmins(data.admins || []);
        setBrands(data.brands || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    carOrderService
      .meta()
      .then(({ data }) => setStates(data.meta?.states || []))
      .catch(() => setStates([]));
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...blank, brand: brands[0]?._id || '', state: states[0] || 'Delhi' });
    setOpen(true);
  };

  const openEdit = (showroom) => {
    setEditing(showroom);
    setForm({
      name: showroom.name,
      brand: showroom.brand?._id || '',
      owner: showroom.owner?._id || '',
      contactName: showroom.contactName || '',
      phone: showroom.phone || '',
      email: showroom.email || '',
      address: showroom.address || '',
      city: showroom.city,
      state: showroom.state,
      pincode: showroom.pincode || '',
      openingHours: showroom.openingHours || '',
      description: showroom.description || '',
      services: (showroom.services || []).join(', '),
      isVerified: Boolean(showroom.isVerified),
      isActive: Boolean(showroom.isActive),
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        owner: form.owner || '',
        services: String(form.services || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      };
      if (editing) {
        await showroomService.update(editing._id, payload);
        toast.success('Showroom updated.');
      } else {
        await showroomService.create(payload);
        toast.success('Showroom created.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (showroom) => {
    try {
      await showroomService.update(showroom._id, { isActive: !showroom.isActive });
      toast.success(showroom.isActive ? 'Showroom deactivated.' : 'Showroom activated.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (showroom) => {
    if (!window.confirm(`Delete showroom ${showroom.name}? Customers will no longer see it.`)) return;
    try {
      await showroomService.remove(showroom._id);
      toast.success('Showroom deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const ownerOptions = admins.filter(
    (admin) => !admin.showroom || (editing && String(admin.showroom) === String(editing._id))
  );

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Showroom partners</h2>
          <p className="dash-sub">
            {showrooms.length} dealer businesses · each owner signs in at /admin/login and only sees their own orders
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-gold" onClick={openCreate} disabled={!brands.length}>
          <i className="bi bi-plus-lg" /> Add showroom
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : showrooms.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Showroom</th>
                  <th>Brand</th>
                  <th>Location</th>
                  <th>Owner account</th>
                  <th>Orders</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {showrooms.map((showroom) => (
                  <tr key={showroom._id}>
                    <td>
                      <div className="fw-semibold small">{showroom.name}</div>
                      <div className="small text-muted">{showroom.phone || 'No phone'}</div>
                    </td>
                    <td className="small">{showroom.brand?.name}</td>
                    <td className="small">
                      {showroom.city}
                      <div className="text-muted">{showroom.state}</div>
                    </td>
                    <td className="small">
                      {showroom.owner ? (
                        <>
                          {showroom.owner.name}
                          <div className="text-muted">{showroom.owner.email}</div>
                        </>
                      ) : (
                        <span className="badge-soft secondary">Not assigned</span>
                      )}
                    </td>
                    <td className="small">
                      {showroom.orders}
                      <div className="text-muted">{inr(showroom.orderValue)}</div>
                    </td>
                    <td>
                      <span className={`badge-soft ${showroom.isActive ? 'success' : 'secondary'}`}>
                        {showroom.isActive ? 'Active' : 'Inactive'}
                      </span>{' '}
                      {showroom.isVerified ? <span className="badge-soft primary">Verified</span> : null}
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openEdit(showroom)} title="Edit">
                          <i className="bi bi-pencil" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-ink"
                          onClick={() => toggleActive(showroom)}
                          title={showroom.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <i className={`bi ${showroom.isActive ? 'bi-pause-circle' : 'bi-play-circle'}`} />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => remove(showroom)} title="Delete">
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
          <EmptyState
            icon="bi-shop"
            title="No showroom partners yet"
            message="Add a dealership, then create an owner admin account so they can run their own business."
          />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        wide
        title={editing ? `Edit ${editing.name}` : 'Add showroom partner'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="showroom-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save showroom'}
            </button>
          </>
        }
      >
        <form id="showroom-form" onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label">Showroom name *</label>
              <input
                className="form-control"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Hyundai Motor Plaza — Andheri"
                required
                maxLength={140}
              />
            </div>
            <div className="col-md-5">
              <label className="form-label">Brand *</label>
              <select className="form-select" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} required>
                <option value="">Select brand</option>
                {brands.map((brand) => (
                  <option key={brand._id} value={brand._id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label">Owner admin account</label>
              <select className="form-select" value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })}>
                <option value="">Platform admin (no showroom)</option>
                {ownerOptions.map((admin) => (
                  <option key={admin._id} value={admin._id}>
                    {admin.name} — {admin.email}
                  </option>
                ))}
              </select>
              <div className="input-hint">
                Create the login first in Admin management, then assign it here. One owner per showroom.
              </div>
            </div>
            <div className="col-md-3">
              <label className="form-label">City *</label>
              <input className="form-control" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required />
            </div>
            <div className="col-md-3">
              <label className="form-label">State *</label>
              <select className="form-select" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required>
                {(states.length ? states : [form.state]).map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-8">
              <label className="form-label">Address</label>
              <input className="form-control" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} maxLength={400} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Pincode</label>
              <input
                className="form-control"
                value={form.pincode}
                onChange={(event) => setForm({ ...form, pincode: event.target.value.replace(/\D/g, '').slice(0, 6) })}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Contact person</label>
              <input className="form-control" value={form.contactName} onChange={(event) => setForm({ ...form, contactName: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Phone</label>
              <input
                className="form-control"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '').slice(0, 10) })}
                pattern="[6-9][0-9]{9}"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </div>

            <div className="col-md-6">
              <label className="form-label">Opening hours</label>
              <input className="form-control" value={form.openingHours} onChange={(event) => setForm({ ...form, openingHours: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Services (comma separated)</label>
              <input
                className="form-control"
                value={form.services}
                onChange={(event) => setForm({ ...form, services: event.target.value })}
                placeholder="Test drives, Exchange, Finance"
              />
            </div>

            <div className="col-12">
              <label className="form-label">About the showroom</label>
              <textarea
                className="form-control"
                rows="2"
                maxLength={600}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </div>

            <div className="col-12 d-flex flex-wrap gap-3">
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="verified"
                  checked={form.isVerified}
                  onChange={(event) => setForm({ ...form, isVerified: event.target.checked })}
                />
                <label className="form-check-label small" htmlFor="verified">
                  Verified dealer (highlighted on the public directory)
                </label>
              </div>
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="active"
                  checked={form.isActive}
                  onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                />
                <label className="form-check-label small" htmlFor="active">
                  Accept new orders
                </label>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
