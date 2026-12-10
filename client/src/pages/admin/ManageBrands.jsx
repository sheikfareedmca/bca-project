import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { brandService } from '../../services';
import { getErrorMessage } from '../../api/axios';

const blank = { name: '', country: 'India', description: '', isActive: true, logo: '' };

export default function ManageBrands() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    brandService
      .list(search ? { q: search } : {})
      .then(({ data }) => setBrands(data.brands || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setLogo(null);
    setOpen(true);
  };

  const openEdit = (brand) => {
    setEditing(brand);
    setForm({
      name: brand.name || '',
      country: brand.country || 'India',
      description: brand.description || '',
      isActive: brand.isActive !== false,
      logo: brand.logo || '',
    });
    setLogo(null);
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('country', form.country);
      payload.append('description', form.description);
      payload.append('isActive', String(form.isActive));
      if (logo) payload.append('logo', logo);
      else if (form.logo) payload.append('logo', form.logo);

      if (editing) {
        await brandService.update(editing._id, payload);
        toast.success('Brand updated.');
      } else {
        await brandService.create(payload);
        toast.success('Brand added.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (brand) => {
    if (!window.confirm(`Delete brand "${brand.name}"? This only works when no cars reference it.`)) return;
    try {
      await brandService.remove(brand._id);
      toast.success('Brand deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Car brands</h2>
          <p className="dash-sub">{brands.length} brands · referenced brands cannot be deleted</p>
        </div>
        <div className="d-flex gap-2">
          <input className="form-control form-control-sm" placeholder="Search brands" style={{ width: 200 }} value={search} onChange={(event) => setSearch(event.target.value)} />
          <button type="button" className="btn btn-sm btn-gold" onClick={openCreate}>
            <i className="bi bi-plus-lg" /> Add brand
          </button>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : brands.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Brand</th>
                  <th>Country</th>
                  <th>Cars</th>
                  <th>Status</th>
                  <th>Description</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {brands.map((brand) => (
                  <tr key={brand._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {brand.logo ? (
                          <img src={brand.logo} alt="" className="table-thumb" style={{ width: 40, height: 40 }} />
                        ) : (
                          <span className="nav-avatar">{brand.name.slice(0, 2).toUpperCase()}</span>
                        )}
                        <div>
                          <div className="fw-semibold small">{brand.name}</div>
                          <div className="small text-muted">{brand.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="small">{brand.country}</td>
                    <td>
                      <span className="badge-soft secondary">{brand.carCount} models</span>
                    </td>
                    <td>
                      <span className={`badge-soft ${brand.isActive ? 'success' : 'secondary'}`}>{brand.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="small text-muted" style={{ maxWidth: 280 }}>
                      <span className="d-inline-block text-truncate" style={{ maxWidth: 260 }}>
                        {brand.description || '—'}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openEdit(brand)}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => remove(brand)}>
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
          <EmptyState icon="bi-award" title="No brands found" message="Add your first brand to start building the fleet." />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add car brand'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="brand-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add brand'}
            </button>
          </>
        }
      >
        <form id="brand-form" onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Brand name *</label>
              <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Country of origin</label>
              <input className="form-control" value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Logo</label>
              <input type="file" accept="image/*" className="form-control" onChange={(event) => setLogo(event.target.files?.[0] || null)} />
            </div>
            <div className="col-md-6 d-flex align-items-end">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="brand-active" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                <label className="form-check-label small" htmlFor="brand-active">
                  Brand is active
                </label>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
