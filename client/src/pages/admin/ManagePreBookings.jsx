import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Modal from '../../components/Modal.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { preBookingService, carService, variantService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { addDaysISO, formatDate, inr, todayISO } from '../../utils/format';

const statuses = ['', 'Pending', 'Approved', 'Rejected', 'Converted', 'Cancelled'];

export default function ManagePreBookings() {
  const [preBookings, setPreBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Pending');
  const [search, setSearch] = useState('');
  const [convert, setConvert] = useState(null);
  const [cars, setCars] = useState([]);
  const [variants, setVariants] = useState([]);
  const [form, setForm] = useState({
    carId: '',
    variantId: '',
    pickupDate: addDaysISO(7),
    returnDate: addDaysISO(10),
    pickupTime: '10:00',
    pickupLocation: '',
    dropLocation: '',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (status) params.status = status;
    if (search) params.q = search;
    preBookingService
      .list(params)
      .then(({ data }) => setPreBookings(data.preBookings || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const review = async (item, nextStatus) => {
    let adminNote = '';
    if (nextStatus === 'Rejected') {
      adminNote = window.prompt('Reason for rejection:', 'Allotment full for this batch');
      if (adminNote === null) return;
    }
    try {
      await preBookingService.updateStatus(item._id, { status: nextStatus, adminNote: adminNote || undefined });
      toast.success(`Pre-booking ${nextStatus.toLowerCase()}.`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const openConvert = async (item) => {
    setConvert(item);
    setForm({
      carId: '',
      variantId: '',
      pickupDate: addDaysISO(7),
      returnDate: addDaysISO(10),
      pickupTime: '10:00',
      pickupLocation: `${item.city}, ${item.state}`,
      dropLocation: `${item.city}, ${item.state}`,
    });
    try {
      const { data } = await carService.list({ limit: 48, status: 'current', q: item.upcomingCar?.modelName || '' });
      setCars(data.cars || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  useEffect(() => {
    if (!form.carId) {
      setVariants([]);
      return;
    }
    variantService
      .list({ car: form.carId, active: 'true' })
      .then(({ data }) => {
        setVariants(data.variants || []);
        setForm((current) => ({ ...current, variantId: data.variants?.[0]?._id || '' }));
      })
      .catch(() => {});
  }, [form.carId]);

  const submitConversion = async (event) => {
    event.preventDefault();
    if (!form.carId) {
      toast.error('Select the launched car for this customer.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await preBookingService.convert(convert._id, form);
      toast.success(`Converted to booking ${data.booking.bookingId}.`);
      setConvert(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Pre-booking requests</h2>
          <p className="dash-sub">Approve allotments and convert them into normal bookings after launch.</p>
        </div>
        <div className="d-flex gap-2">
          <input className="form-control form-control-sm" placeholder="Search ID or city" style={{ width: 190 }} value={search} onChange={(event) => setSearch(event.target.value)} />
          <select className="form-select form-select-sm" style={{ width: 160 }} value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => (
              <option key={item || 'all'} value={item}>
                {item || 'All statuses'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : preBookings.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Customer</th>
                  <th>Upcoming car</th>
                  <th>City</th>
                  <th>Token</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {preBookings.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="small fw-semibold">{item.preBookingId}</div>
                      <div className="small text-muted">{formatDate(item.createdAt)}</div>
                    </td>
                    <td>
                      <div className="small">{item.user?.name}</div>
                      <div className="small text-muted">{item.mobile}</div>
                    </td>
                    <td className="small">
                      {item.upcomingCar?.brand?.name} {item.upcomingCar?.modelName}
                      <div className="text-muted">Launch {formatDate(item.upcomingCar?.expectedLaunchDate)}</div>
                    </td>
                    <td className="small">
                      {item.city}
                      <div className="text-muted">{item.state}</div>
                    </td>
                    <td className="small">{inr(item.tokenAmount)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        {item.status === 'Pending' ? (
                          <>
                            <button type="button" className="btn btn-sm btn-gold" onClick={() => review(item, 'Approved')}>
                              Approve
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => review(item, 'Rejected')}>
                              Reject
                            </button>
                          </>
                        ) : null}
                        {item.status === 'Approved' ? (
                          <button type="button" className="btn btn-sm btn-ink" onClick={() => openConvert(item)}>
                            Convert
                          </button>
                        ) : null}
                        {item.booking ? <span className="small text-muted">Booking created</span> : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="bi-bookmark-star" title="No pre-booking requests" message="Requests appear here when customers reserve upcoming cars." />
        )}
      </div>

      <Modal
        open={Boolean(convert)}
        onClose={() => setConvert(null)}
        title={convert ? `Convert ${convert.preBookingId}` : 'Convert pre-booking'}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setConvert(null)}>
              Cancel
            </button>
            <button type="submit" form="convert-form" className="btn btn-gold" disabled={saving}>
              {saving ? 'Converting…' : 'Create booking'}
            </button>
          </>
        }
      >
        {convert ? (
          <form id="convert-form" onSubmit={submitConversion}>
            <div className="p-3 rounded-3 mb-3" style={{ background: '#faf7ee' }}>
              <div className="small">
                <strong>{convert.user?.name}</strong> · {convert.mobile}
              </div>
              <div className="small text-muted">
                Requested {convert.upcomingCar?.brand?.name} {convert.upcomingCar?.modelName} · {convert.city}, {convert.state}
              </div>
            </div>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label">Launched car *</label>
                <select className="form-select" value={form.carId} onChange={(event) => setForm({ ...form, carId: event.target.value })} required>
                  <option value="">Select a car from the fleet</option>
                  {cars.map((car) => (
                    <option key={car._id} value={car._id}>
                      {car.brand?.name} {car.modelName} — {inr(car.rentalPricePerDay)}/day
                    </option>
                  ))}
                </select>
                {!cars.length ? <div className="input-hint">No matching cars found — create the car first, then convert.</div> : null}
              </div>
              <div className="col-md-6">
                <label className="form-label">Variant</label>
                <select className="form-select" value={form.variantId} onChange={(event) => setForm({ ...form, variantId: event.target.value })}>
                  <option value="">Standard</option>
                  {variants.map((variant) => (
                    <option key={variant._id} value={variant._id}>
                      {variant.name} — {inr(variant.pricePerDay)}/day
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Pickup time</label>
                <input type="time" className="form-control" value={form.pickupTime} onChange={(event) => setForm({ ...form, pickupTime: event.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Pickup date *</label>
                <input type="date" className="form-control" min={todayISO()} value={form.pickupDate} onChange={(event) => setForm({ ...form, pickupDate: event.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Return date *</label>
                <input type="date" className="form-control" min={form.pickupDate} value={form.returnDate} onChange={(event) => setForm({ ...form, returnDate: event.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Pickup location</label>
                <input className="form-control" value={form.pickupLocation} onChange={(event) => setForm({ ...form, pickupLocation: event.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Drop location</label>
                <input className="form-control" value={form.dropLocation} onChange={(event) => setForm({ ...form, dropLocation: event.target.value })} />
              </div>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
