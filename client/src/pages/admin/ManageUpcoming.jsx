import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { upcomingService, brandService, preBookingService, settingsService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, inr, toInputDate } from '../../utils/format';

const blank = {
  brand: '',
  modelName: '',
  variant: 'Standard',
  bodyType: 'SUV',
  fuelType: 'Electric',
  transmission: 'Automatic',
  seatingCapacity: 5,
  expectedPrice: '',
  expectedLaunchDate: '',
  expectedArrivalDate: '',
  preBookingStartDate: '',
  preBookingEndDate: '',
  preBookingStatus: 'Coming Soon',
  tokenAmount: 25000,
  description: '',
  engine: '',
  mileage: '',
  power: '',
  safety: '',
  infotainment: '',
};

export default function ManageUpcoming() {
  const [cars, setCars] = useState([]);
  const [brands, setBrands] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState(null);
  const [customersOpen, setCustomersOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    upcomingService
      .list({ all: 'true' })
      .then(({ data }) => setCars(data.cars || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    brandService
      .list()
      .then(({ data }) => setBrands(data.brands || []))
      .catch(() => {});
    settingsService
      .meta()
      .then(({ data }) => setMeta(data.meta))
      .catch(() => {});
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blank);
    setFile(null);
    setOpen(true);
  };

  const openEdit = (car) => {
    setEditing(car);
    setForm({
      brand: car.brand?._id || '',
      modelName: car.modelName || '',
      variant: car.variant || 'Standard',
      bodyType: car.bodyType || 'SUV',
      fuelType: car.fuelType || 'Electric',
      transmission: car.transmission || 'Automatic',
      seatingCapacity: car.seatingCapacity || 5,
      expectedPrice: car.expectedPrice || '',
      expectedLaunchDate: toInputDate(car.expectedLaunchDate),
      expectedArrivalDate: toInputDate(car.expectedArrivalDate),
      preBookingStartDate: toInputDate(car.preBookingStartDate),
      preBookingEndDate: toInputDate(car.preBookingEndDate),
      preBookingStatus: car.preBookingStatus || 'Coming Soon',
      tokenAmount: car.tokenAmount || 0,
      description: car.description || '',
      engine: car.specifications?.engine || '',
      mileage: car.specifications?.mileage || '',
      power: car.specifications?.power || '',
      safety: car.specifications?.safety || '',
      infotainment: car.specifications?.infotainment || '',
    });
    setFile(null);
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (['engine', 'mileage', 'power', 'safety', 'infotainment'].includes(key)) return;
        payload.append(key, value);
      });
      payload.append(
        'specifications',
        JSON.stringify({ engine: form.engine, mileage: form.mileage, power: form.power, safety: form.safety, infotainment: form.infotainment })
      );
      if (file) payload.append('images', file);

      if (editing) {
        await upcomingService.update(editing._id, payload);
        toast.success('Upcoming car updated.');
      } else {
        await upcomingService.create(payload);
        toast.success('Upcoming car added.');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const togglePreBooking = async (car, status) => {
    try {
      await upcomingService.setPreBookingStatus(car._id, { preBookingStatus: status });
      toast.success(`Pre-booking ${status.toLowerCase()} for ${car.modelName}.`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (car) => {
    if (!window.confirm(`Delete upcoming car ${car.modelName}?`)) return;
    try {
      await upcomingService.remove(car._id);
      toast.success('Upcoming car deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const viewCustomers = async (car) => {
    try {
      const { data } = await preBookingService.upcomingCustomers(car._id);
      setCustomers(data);
      setCustomersOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const review = async (preBooking, status) => {
    const adminNote = status === 'Rejected' ? window.prompt('Reason for rejection:', 'Allotment full') : '';
    if (status === 'Rejected' && adminNote === null) return;
    try {
      await preBookingService.updateStatus(preBooking._id, { status, adminNote: adminNote || undefined });
      toast.success(`Pre-booking ${status.toLowerCase()}.`);
      const { data } = await preBookingService.upcomingCustomers(customers.upcomingCar._id);
      setCustomers(data);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Upcoming cars</h2>
          <p className="dash-sub">{cars.length} announced models · manage pre-booking windows and requests</p>
        </div>
        <button type="button" className="btn btn-sm btn-gold" onClick={openCreate}>
          <i className="bi bi-plus-lg" /> Add upcoming car
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : cars.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Launch</th>
                  <th>Expected price</th>
                  <th>Pre-booking</th>
                  <th>Window</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cars.map((car) => (
                  <tr key={car._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <img src={assetUrl(car.image)} alt="" className="table-thumb" />
                        <div>
                          <div className="fw-semibold small">{car.modelName}</div>
                          <div className="small text-muted">
                            {car.brand?.name} · {car.fuelType}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="small">{formatDate(car.expectedLaunchDate)}</td>
                    <td className="small fw-semibold">{inr(car.expectedPrice)}</td>
                    <td>
                      <StatusBadge status={car.preBookingStatus} />
                    </td>
                    <td className="small text-muted">
                      {formatDate(car.preBookingStartDate)} – {formatDate(car.preBookingEndDate)}
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        {car.preBookingStatus !== 'Open' ? (
                          <button type="button" className="btn btn-sm btn-outline-ink" title="Open pre-booking" onClick={() => togglePreBooking(car, 'Open')}>
                            <i className="bi bi-unlock" />
                          </button>
                        ) : (
                          <button type="button" className="btn btn-sm btn-outline-ink" title="Close pre-booking" onClick={() => togglePreBooking(car, 'Closed')}>
                            <i className="bi bi-lock" />
                          </button>
                        )}
                        <button type="button" className="btn btn-sm btn-outline-ink" title="Pre-booking customers" onClick={() => viewCustomers(car)}>
                          <i className="bi bi-people" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink" title="Edit" onClick={() => openEdit(car)}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-ink text-danger" title="Delete" onClick={() => remove(car)}>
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
          <EmptyState icon="bi-stars" title="No upcoming cars" message="Add a launch to start collecting pre-bookings." />
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        wide
        title={editing ? `Edit ${editing.modelName}` : 'Add upcoming car'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="upcoming-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Saving…' : 'Save upcoming car'}
            </button>
          </>
        }
      >
        <form id="upcoming-form" onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-4">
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
            <div className="col-md-4">
              <label className="form-label">Model name *</label>
              <input className="form-control" value={form.modelName} onChange={(event) => setForm({ ...form, modelName: event.target.value })} required />
            </div>
            <div className="col-md-4">
              <label className="form-label">Variant</label>
              <input className="form-control" value={form.variant} onChange={(event) => setForm({ ...form, variant: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Body type</label>
              <select className="form-select" value={form.bodyType} onChange={(event) => setForm({ ...form, bodyType: event.target.value })}>
                {(meta?.bodyTypes || []).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Fuel type *</label>
              <select className="form-select" value={form.fuelType} onChange={(event) => setForm({ ...form, fuelType: event.target.value })}>
                {(meta?.fuelTypes || []).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Transmission *</label>
              <select className="form-select" value={form.transmission} onChange={(event) => setForm({ ...form, transmission: event.target.value })}>
                {(meta?.transmissions || []).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Seating capacity</label>
              <input type="number" min="2" max="9" className="form-control" value={form.seatingCapacity} onChange={(event) => setForm({ ...form, seatingCapacity: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Expected price (₹) *</label>
              <input type="number" min="1" className="form-control" value={form.expectedPrice} onChange={(event) => setForm({ ...form, expectedPrice: event.target.value })} required />
            </div>
            <div className="col-md-4">
              <label className="form-label">Token amount (₹)</label>
              <input type="number" min="0" className="form-control" value={form.tokenAmount} onChange={(event) => setForm({ ...form, tokenAmount: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Expected launch date *</label>
              <input type="date" className="form-control" value={form.expectedLaunchDate} onChange={(event) => setForm({ ...form, expectedLaunchDate: event.target.value })} required />
            </div>
            <div className="col-md-4">
              <label className="form-label">Expected arrival date</label>
              <input type="date" className="form-control" value={form.expectedArrivalDate} onChange={(event) => setForm({ ...form, expectedArrivalDate: event.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Pre-booking status</label>
              <select className="form-select" value={form.preBookingStatus} onChange={(event) => setForm({ ...form, preBookingStatus: event.target.value })}>
                <option>Coming Soon</option>
                <option>Open</option>
                <option>Closed</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Pre-booking start</label>
              <input type="date" className="form-control" value={form.preBookingStartDate} onChange={(event) => setForm({ ...form, preBookingStartDate: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Pre-booking end</label>
              <input type="date" className="form-control" value={form.preBookingEndDate} onChange={(event) => setForm({ ...form, preBookingEndDate: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Engine / battery</label>
              <input className="form-control" value={form.engine} onChange={(event) => setForm({ ...form, engine: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Mileage / range</label>
              <input className="form-control" value={form.mileage} onChange={(event) => setForm({ ...form, mileage: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Power</label>
              <input className="form-control" value={form.power} onChange={(event) => setForm({ ...form, power: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Safety features</label>
              <input className="form-control" value={form.safety} onChange={(event) => setForm({ ...form, safety: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Infotainment</label>
              <input className="form-control" value={form.infotainment} onChange={(event) => setForm({ ...form, infotainment: event.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Image</label>
              <input type="file" accept="image/*" className="form-control" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={customersOpen} onClose={() => setCustomersOpen(false)} wide title={customers ? `Pre-booking customers · ${customers.upcomingCar.modelName}` : 'Pre-booking customers'}>
        {customers ? (
          <>
            <div className="d-flex flex-wrap gap-3 mb-3">
              <span className="badge-soft primary">{customers.count} requests</span>
              <span className="badge-soft secondary">Token {inr(customers.upcomingCar.tokenAmount)}</span>
              <span className="badge-soft info">Launch {formatDate(customers.upcomingCar.expectedLaunchDate)}</span>
            </div>
            {customers.customers.length ? (
              <div className="table-wrap">
                <table className="table-icb">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Location</th>
                      <th>Requested</th>
                      <th>Status</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.customers.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="small fw-semibold">{item.user?.name}</div>
                          <div className="small text-muted">{item.user?.email}</div>
                          <div className="small text-muted">{item.mobile}</div>
                        </td>
                        <td className="small">
                          {item.city}, {item.state}
                        </td>
                        <td className="small">{formatDate(item.createdAt)}</td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="text-end">
                          {item.status === 'Pending' ? (
                            <div className="d-flex gap-1 justify-content-end">
                              <button type="button" className="btn btn-sm btn-gold" onClick={() => review(item, 'Approved')}>
                                Approve
                              </button>
                              <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => review(item, 'Rejected')}>
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="small text-muted">{item.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="bi-people" title="No pre-bookings yet" message="Requests will appear here as customers reserve this model." />
            )}
          </>
        ) : null}
      </Modal>
    </div>
  );
}
