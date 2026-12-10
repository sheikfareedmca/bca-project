import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { upcomingService, preBookingService, settingsService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { assetUrl, formatDate, inr } from '../../utils/format';

export default function UpcomingCars() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [states, setStates] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ preferredVariant: '', state: '', city: '', mobile: '', expectedDeliveryDate: '', notes: '' });

  useEffect(() => {
    setLoading(true);
    upcomingService
      .list(statusFilter ? { status: statusFilter } : {})
      .then(({ data }) => setCars(data.cars || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    settingsService
      .meta()
      .then(({ data }) => setStates(data.meta.states || []))
      .catch(() => {});
  }, []);

  const counts = useMemo(
    () => ({
      Open: cars.filter((car) => car.preBookingStatus === 'Open').length,
      'Coming Soon': cars.filter((car) => car.preBookingStatus === 'Coming Soon').length,
      Closed: cars.filter((car) => car.preBookingStatus === 'Closed').length,
    }),
    [cars]
  );

  const openPreBooking = (car) => {
    if (!user) {
      toast.info('Sign in to pre-book an upcoming car.');
      navigate('/login', { state: { from: '/upcoming-cars' } });
      return;
    }
    if (user.role !== 'user') {
      toast.info('Pre-bookings are available from customer accounts.');
      return;
    }
    setSelected(car);
    setForm({
      preferredVariant: car.variant || 'Standard',
      state: user.state || '',
      city: user.city || '',
      mobile: user.mobile || '',
      expectedDeliveryDate: '',
      notes: '',
    });
  };

  const submitPreBooking = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const { data } = await preBookingService.create({
        upcomingCarId: selected._id,
        preferredVariant: form.preferredVariant,
        state: form.state,
        city: form.city,
        mobile: form.mobile,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        notes: form.notes,
      });
      toast.success(`Pre-booking ${data.preBooking.preBookingId} submitted for review.`);
      setSelected(null);
      navigate('/user/pre-bookings');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const viewDetails = async (car) => {
    setDetails(car);
    try {
      const { data } = await upcomingService.get(car._id);
      setDetails(data.car);
    } catch (error) {
      /* keep the list data */
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>Upcoming cars</span>
          </div>
          <h1>Cars arriving in India</h1>
          <p className="mt-3">
            Preview launch timelines, expected specifications and prices. Pre-book with a token amount and we will hold
            your place in the first allotment.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-4">
            <div className="d-flex flex-wrap gap-2">
              {[
                { label: 'All', value: '' },
                { label: `Pre-booking open (${counts.Open})`, value: 'Open' },
                { label: `Coming soon (${counts['Coming Soon']})`, value: 'Coming Soon' },
                { label: `Closed (${counts.Closed})`, value: 'Closed' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`btn btn-sm ${statusFilter === item.value ? 'btn-ink' : 'btn-outline-ink'}`}
                  onClick={() => setStatusFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="small text-muted">
              <i className="bi bi-info-circle me-1" /> Token amounts are fully adjustable against the final price.
            </div>
          </div>

          {loading ? (
            <Spinner label="Loading upcoming cars" />
          ) : cars.length ? (
            <div className="row g-4">
              {cars.map((car) => (
                <div className="col-md-6 col-lg-4" key={car._id}>
                  <article className="upcoming-card">
                    <div className="upcoming-media">
                      <img src={assetUrl(car.image)} alt={`${car.brand?.name} ${car.modelName}`} loading="lazy" />
                      <span className="tag">{car.preBookingStatus}</span>
                    </div>
                    <div className="upcoming-body">
                      <span className="car-brand">{car.brand?.name}</span>
                      <h3 className="car-title">{car.modelName}</h3>
                      <div className="car-variant-line">
                        {car.variant} · {car.fuelType} · {car.transmission} · {car.seatingCapacity} seats
                      </div>

                      <div className="upcoming-meta">
                        <div>
                          Expected launch
                          <strong>{formatDate(car.expectedLaunchDate)}</strong>
                        </div>
                        <div>
                          Expected price
                          <strong>{inr(car.expectedPrice)}</strong>
                        </div>
                        <div>
                          Pre-booking opens
                          <strong>{formatDate(car.preBookingStartDate)}</strong>
                        </div>
                        <div>
                          Pre-booking closes
                          <strong>{formatDate(car.preBookingEndDate)}</strong>
                        </div>
                      </div>

                      <div className="d-flex gap-2 mt-auto">
                        <button type="button" className="btn btn-sm btn-outline-ink flex-fill" onClick={() => viewDetails(car)}>
                          Details
                        </button>
                        {car.isPreBookingLive ? (
                          <button type="button" className="btn btn-sm btn-gold flex-fill" onClick={() => openPreBooking(car)}>
                            Pre-book
                          </button>
                        ) : (
                          <button type="button" className="btn btn-sm btn-outline-ink flex-fill" disabled>
                            {car.preBookingStatus === 'Closed'
                              ? 'Closed'
                              : car.preBookingStatus === 'Open'
                              ? `Opens ${formatDate(car.preBookingStartDate)}`
                              : 'Coming soon'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="bi-stars" title="No upcoming cars in this filter" message="Switch to “All” to see every announced launch." />
          )}
        </div>
      </section>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Pre-book ${selected?.modelName || ''}`} wide>
        {selected ? (
          <form onSubmit={submitPreBooking}>
            <div className="p-3 rounded-3 mb-3" style={{ background: '#faf7ee' }}>
              <div className="d-flex justify-content-between flex-wrap gap-2">
                <div>
                  <div className="mini-label">Token amount</div>
                  <div className="fw-bold">{inr(selected.tokenAmount)}</div>
                </div>
                <div>
                  <div className="mini-label">Expected launch</div>
                  <div className="fw-bold">{formatDate(selected.expectedLaunchDate)}</div>
                </div>
                <div>
                  <div className="mini-label">Expected price</div>
                  <div className="fw-bold">{inr(selected.expectedPrice)}</div>
                </div>
                <div>
                  <div className="mini-label">Pre-booking closes</div>
                  <div className="fw-bold">{formatDate(selected.preBookingEndDate)}</div>
                </div>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Preferred variant</label>
                <input className="form-control" value={form.preferredVariant} onChange={(event) => setForm({ ...form, preferredVariant: event.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Mobile number *</label>
                <input
                  className="form-control"
                  value={form.mobile}
                  onChange={(event) => setForm({ ...form, mobile: event.target.value })}
                  placeholder="10-digit Indian mobile"
                  required
                  pattern="[6-9][0-9]{9}"
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">State *</label>
                <select className="form-select" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required>
                  <option value="">Select state</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">City *</label>
                <input className="form-control" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Expected delivery date</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.expectedDeliveryDate}
                  onChange={(event) => setForm({ ...form, expectedDeliveryDate: event.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Notes for our team</label>
                <input className="form-control" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Preferred colour, city batch…" />
              </div>
            </div>

            <div className="d-flex gap-2 justify-content-end mt-4">
              <button type="button" className="btn btn-outline-ink" onClick={() => setSelected(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit pre-booking'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal open={Boolean(details)} onClose={() => setDetails(null)} title={details ? `${details.brand?.name || ''} ${details.modelName}` : ''} wide>
        {details ? (
          <div className="row g-4">
            <div className="col-md-5">
              <img src={assetUrl(details.image)} alt={details.modelName} className="img-fluid rounded-3" />
              <div className="mt-3">
                <div className="mini-label">Expected price</div>
                <div className="h4 fw-bold">{inr(details.expectedPrice)}</div>
                <div className="small text-muted">Pre-booking token {inr(details.tokenAmount)} · {details.requestCount || 0} requests</div>
              </div>
              {details.isPreBookingLive ? (
                <button
                  type="button"
                  className="btn btn-gold w-100 mt-3"
                  onClick={() => {
                    const car = details;
                    setDetails(null);
                    openPreBooking(car);
                  }}
                >
                  Pre-book now
                </button>
              ) : null}
            </div>
            <div className="col-md-7">
              <p>{details.description}</p>
              <div className="row g-2">
                {Object.entries(details.specifications || {}).map(([key, value]) => (
                  <div className="col-6" key={key}>
                    <div className="spec-item">
                      <span>{key}</span>
                      <strong>{value || '—'}</strong>
                    </div>
                  </div>
                ))}
              </div>
              <div className="row g-2 mt-1">
                <div className="col-6">
                  <div className="spec-item">
                    <span>Launch</span>
                    <strong>{formatDate(details.expectedLaunchDate)}</strong>
                  </div>
                </div>
                <div className="col-6">
                  <div className="spec-item">
                    <span>Arrival</span>
                    <strong>{formatDate(details.expectedArrivalDate)}</strong>
                  </div>
                </div>
                <div className="col-6">
                  <div className="spec-item">
                    <span>Pre-booking window</span>
                    <strong>
                      {formatDate(details.preBookingStartDate)} – {formatDate(details.preBookingEndDate)}
                    </strong>
                  </div>
                </div>
                <div className="col-6">
                  <div className="spec-item">
                    <span>Status</span>
                    <strong>{details.preBookingStatus}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
