import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { carService, variantService, settingsService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { inr } from '../../utils/format';

const blank = { name: '', fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, pricePerDay: '', securityDeposit: 0, isActive: true };

export default function ManageVariants() {
  const [cars, setCars] = useState([]);
  const [carId, setCarId] = useState('');
  const [variants, setVariants] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    carService
      .list({ limit: 48, includeDiscontinued: 'true', sort: 'name' })
      .then(({ data }) => {
        setCars(data.cars || []);
        if (data.cars?.length) setCarId(data.cars[0]._id);
      })
      .catch((error) => toast.error(getErrorMessage(error)));

    settingsService
      .meta()
      .then(({ data }) => setMeta(data.meta))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    if (!carId) return;
    setLoading(true);
    variantService
      .list({ car: carId })
      .then(({ data }) => setVariants(data.variants || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [carId]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  };

  const openEdit = (variant) => {
    setEditing(variant);
    setForm({
      name: variant.name,
      fuelType: variant.fuelType,
      transmission: variant.transmission,
      seatingCapacity: variant.seatingCapacity,
      pricePerDay: variant.pricePerDay,
      securityDeposit: variant.securityDeposit || 0,
      isActive: variant.isActive,
    });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await variantService.update(editing._id, form);
        toast.success('Variant updated.');
      } else {
        await variantService.create({ ...form, car: carId });
        toast.success('Variant created.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (variant) => {
    if (!window.confirm(`Delete variant "${variant.name}"?`)) return;
    try {
      await variantService.remove(variant._id);
      toast.success('Variant deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Car variants</h2>
          <p className="dash-sub">Variants carry their own price and are selectable at checkout.</p>
        </div>
        <button type="button" className="btn btn-sm btn-gold" onClick={openCreate} disabled={!carId}>
          <i className="bi bi-plus-lg" /> Add variant
        </button>
      </div>

      <div className="panel mb-3 p-3">
        <label className="form-label">Select car</label>
        <select className="form-select" value={carId} onChange={(event) => setCarId(event.target.value)}>
          {cars.map((car) => (
            <option key={car._id} value={car._id}>
              {car.brand?.name} {car.modelName} ({car.manufacturingYear})
            </option>
          ))}
        </select>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={4} />
        ) : variants.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>Fuel</th>
                  <th>Transmission</th>
                  <th>Seats</th>
                  <th>Price / day</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => (
                  <tr key={variant._id}>
                    <td className="fw-semibold small">{variant.name}</td>
                    <td className="small">{variant.fuelType}</td>
                    <td className="small">{variant.transmission}</td>
                    <td className="small">{variant.seatingCapacity}</td>
                    <td className="fw-semibold small">{inr(variant.pricePerDay)}</td>
                    <td>
                      <span className={`badge-soft ${variant.isActive ? 'success' : 'secondary'}`}>{variant.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openEdit(variant)}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => remove(variant)}>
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
          <EmptyState icon="bi-sliders" title="No variants for this car" message="Add at least one variant so customers can complete a booking." />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add variant'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="variant-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save variant'}
            </button>
          </>
        }
      >
        <form id="variant-form" onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Variant name *</label>
              <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Price per day (₹) *</label>
              <input type="number" min="1" className="form-control" value={form.pricePerDay} onChange={(event) => setForm({ ...form, pricePerDay: event.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Fuel type</label>
              <select className="form-select" value={form.fuelType} onChange={(event) => setForm({ ...form, fuelType: event.target.value })}>
                {(meta?.fuelTypes || []).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Transmission</label>
              <select className="form-select" value={form.transmission} onChange={(event) => setForm({ ...form, transmission: event.target.value })}>
                {(meta?.transmissions || []).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Seating capacity</label>
              <input type="number" min="2" max="9" className="form-control" value={form.seatingCapacity} onChange={(event) => setForm({ ...form, seatingCapacity: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Extra deposit (₹)</label>
              <input type="number" min="0" className="form-control" value={form.securityDeposit} onChange={(event) => setForm({ ...form, securityDeposit: event.target.value })} />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" id="variant-active" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                <label className="form-check-label small" htmlFor="variant-active">
                  Variant is bookable
                </label>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
