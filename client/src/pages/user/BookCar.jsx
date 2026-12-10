import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { carService, bookingService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/Loader.jsx';
import { addDaysISO, assetUrl, formatDate, inr, todayISO, vehicleName } from '../../utils/format';

export default function BookCar() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    variantId: params.get('variant') || '',
    pickupDate: params.get('pickup') || todayISO(),
    returnDate: params.get('return') || addDaysISO(3),
    pickupTime: '10:00',
    pickupLocation: '',
    dropLocation: '',
    customerName: '',
    mobile: '',
    drivingLicence: '',
    driver: false,
    insurance: true,
  });

  useEffect(() => {
    carService
      .get(id)
      .then(({ data: payload }) => {
        setData(payload);
        setForm((current) => ({
          ...current,
          variantId: current.variantId || payload.variants?.[0]?._id || '',
          pickupLocation: current.pickupLocation || [user?.city, user?.state].filter(Boolean).join(', '),
          dropLocation: current.dropLocation || [user?.city, user?.state].filter(Boolean).join(', '),
          customerName: current.customerName || user?.name || '',
          mobile: current.mobile || user?.mobile || '',
          drivingLicence: current.drivingLicence || user?.drivingLicence || '',
        }));
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id, user]);

  const refreshQuote = useCallback(async () => {
    if (!form.pickupDate || !form.returnDate) return;
    setChecking(true);
    try {
      const { data: result } = await bookingService.checkAvailability({
        carId: id,
        variantId: form.variantId || undefined,
        pickupDate: form.pickupDate,
        returnDate: form.returnDate,
        addons: { driver: form.driver, insurance: form.insurance },
      });
      setQuote(result);
    } catch (error) {
      setQuote(null);
      toast.error(getErrorMessage(error));
    } finally {
      setChecking(false);
    }
  }, [form.pickupDate, form.returnDate, form.variantId, form.driver, form.insurance, id]);

  useEffect(() => {
    if (!data) return undefined;
    const timer = setTimeout(refreshQuote, 450);
    return () => clearTimeout(timer);
  }, [data, refreshQuote]);

  const selectedVariant = useMemo(
    () => data?.variants?.find((variant) => variant._id === form.variantId),
    [data, form.variantId]
  );

  const submit = async (event) => {
    event.preventDefault();
    if (!quote?.available) {
      toast.error('This car is not available for the selected dates.');
      return;
    }
    setSubmitting(true);
    try {
      const { data: payload } = await bookingService.create({
        carId: id,
        variantId: form.variantId || undefined,
        pickupDate: form.pickupDate,
        returnDate: form.returnDate,
        pickupTime: form.pickupTime,
        pickupLocation: form.pickupLocation,
        dropLocation: form.dropLocation,
        customerName: form.customerName,
        mobile: form.mobile,
        drivingLicence: form.drivingLicence,
        addons: { driver: form.driver, insurance: form.insurance },
      });
      toast.success(`Booking ${payload.booking.bookingId} submitted for approval.`);
      navigate(`/user/bookings/${payload.booking._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Preparing booking form" />;
  if (!data) {
    return (
      <div className="container py-5">
        <div className="empty-state">
          <i className="bi bi-car-front" />
          <h5>Car not found</h5>
          <Link to="/cars" className="btn btn-ink mt-3">
            Back to fleet
          </Link>
        </div>
      </div>
    );
  }

  const { car } = data;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <div className="breadcrumb-icb" style={{ color: '#6b7280' }}>
            <Link to="/cars" style={{ color: '#6b7280' }}>
              Fleet
            </Link>{' '}
            <i className="bi bi-chevron-right" />{' '}
            <Link to={`/cars/${car._id}`} style={{ color: '#6b7280' }}>
              {car.modelName}
            </Link>{' '}
            <i className="bi bi-chevron-right" /> <span>Checkout</span>
          </div>
          <h2 className="dash-title" style={{ fontSize: '1.6rem' }}>
            Book {vehicleName(car)}
          </h2>
          <p className="dash-sub">Review your trip, add-ons and customer details before submitting.</p>
        </div>
        <Link to={`/cars/${car._id}`} className="btn btn-sm btn-outline-ink">
          <i className="bi bi-arrow-left" /> Back to car
        </Link>
      </div>

      <form onSubmit={submit}>
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="panel mb-4">
              <div className="panel-head">
                <h5>
                  <i className="bi bi-calendar-range me-2 text-gold" />
                  Trip details
                </h5>
                {checking ? (
                  <span className="small text-muted">
                    <span className="spinner-border spinner-border-sm me-2" /> Checking availability
                  </span>
                ) : quote?.available ? (
                  <span className="badge-soft success">
                    <i className="bi bi-check-circle" /> Available
                  </span>
                ) : quote ? (
                  <span className="badge-soft danger">
                    <i className="bi bi-x-circle" /> Not available
                  </span>
                ) : null}
              </div>
              <div className="panel-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Pickup date *</label>
                    <input
                      type="date"
                      className="form-control"
                      min={todayISO()}
                      value={form.pickupDate}
                      onChange={(event) => setForm({ ...form, pickupDate: event.target.value, returnDate: event.target.value > form.returnDate ? event.target.value : form.returnDate })}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Return date *</label>
                    <input
                      type="date"
                      className="form-control"
                      min={form.pickupDate || todayISO()}
                      value={form.returnDate}
                      onChange={(event) => setForm({ ...form, returnDate: event.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Pickup time *</label>
                    <input type="time" className="form-control" value={form.pickupTime} onChange={(event) => setForm({ ...form, pickupTime: event.target.value })} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Variant *</label>
                    <select className="form-select" value={form.variantId} onChange={(event) => setForm({ ...form, variantId: event.target.value })}>
                      {data.variants.map((variant) => (
                        <option key={variant._id} value={variant._id}>
                          {variant.name} — {inr(variant.pricePerDay)}/day
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">Pickup location *</label>
                    <input
                      className="form-control"
                      value={form.pickupLocation}
                      onChange={(event) => setForm({ ...form, pickupLocation: event.target.value })}
                      placeholder="City, State — e.g. Bengaluru, Karnataka"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Drop location *</label>
                    <input
                      className="form-control"
                      value={form.dropLocation}
                      onChange={(event) => setForm({ ...form, dropLocation: event.target.value })}
                      placeholder="City, State"
                      required
                    />
                  </div>
                </div>

                <div className="divider-gold" />

                <h6 className="mini-label mb-3">Optional add-ons</h6>
                <div className="form-check mb-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="driver-addon"
                    checked={form.driver}
                    onChange={(event) => setForm({ ...form, driver: event.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="driver-addon">
                    Chauffeur / driver — ₹800 per day
                  </label>
                </div>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="insurance-addon"
                    checked={form.insurance}
                    onChange={(event) => setForm({ ...form, insurance: event.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="insurance-addon">
                    Damage protection — ₹350 per day
                  </label>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h5>
                  <i className="bi bi-person-vcard me-2 text-gold" />
                  Customer & licence
                </h5>
              </div>
              <div className="panel-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Customer name *</label>
                    <input className="form-control" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Mobile number *</label>
                    <input
                      className="form-control"
                      value={form.mobile}
                      onChange={(event) => setForm({ ...form, mobile: event.target.value })}
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      required
                      placeholder="10-digit Indian mobile"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Driving licence number *</label>
                    <input
                      className="form-control"
                      value={form.drivingLicence}
                      onChange={(event) => setForm({ ...form, drivingLicence: event.target.value.toUpperCase() })}
                      required
                      placeholder="MH1220110012345"
                      pattern="[A-Za-z]{2}[0-9]{2}[0-9A-Za-z]{8,15}"
                    />
                    <div className="input-hint">Format: state code + RTO code + 8–15 characters, e.g. MH1220110012345.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="booking-card">
              <div className="d-flex gap-3 align-items-center mb-3">
                <img src={assetUrl(car.images?.[0])} alt={car.modelName} style={{ width: 96, height: 68, objectFit: 'cover', borderRadius: 10 }} />
                <div>
                  <div className="car-brand">{car.brand?.name}</div>
                  <div className="fw-bold">{car.modelName}</div>
                  <div className="small text-muted">
                    {selectedVariant?.name} · {car.fuelType} · {car.transmission}
                  </div>
                </div>
              </div>

              <div className="divider-gold" />

              {quote ? (
                <>
                  <div className="price-line">
                    <span>
                      Rental ({quote.pricing.rentalDays} day{quote.pricing.rentalDays > 1 ? 's' : ''} × {inr(car.pricePerDay)})
                    </span>
                    <span>{inr(quote.pricing.rentalCharges)}</span>
                  </div>
                  {quote.pricing.addonBreakdown.driver ? (
                    <div className="price-line">
                      <span>Chauffeur add-on</span>
                      <span>{inr(quote.pricing.addonBreakdown.driver)}</span>
                    </div>
                  ) : null}
                  {quote.pricing.addonBreakdown.insurance ? (
                    <div className="price-line">
                      <span>Damage protection</span>
                      <span>{inr(quote.pricing.addonBreakdown.insurance)}</span>
                    </div>
                  ) : null}
                  <div className="price-line">
                    <span>Security deposit (refundable)</span>
                    <span>{inr(quote.pricing.securityDeposit)}</span>
                  </div>
                  <div className="price-line total">
                    <span>Total payable</span>
                    <span className="amount">{inr(quote.pricing.totalAmount)}</span>
                  </div>

                  {!quote.available ? (
                    <div className="alert alert-danger small mt-3 mb-0">
                      These dates overlap an existing booking. Try different dates.
                      {quote.conflict ? (
                        <div className="mt-1">
                          Booked {formatDate(quote.conflict.pickupDate)} – {formatDate(quote.conflict.returnDate)}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="text-muted small py-3">Select dates to see the price breakdown.</div>
              )}

              <button type="submit" className="btn btn-gold w-100 mt-3" disabled={submitting || !quote?.available}>
                {submitting ? 'Submitting…' : 'Submit booking request'}
              </button>
              <p className="small text-muted mt-2 mb-0 text-center">
                Final amount is validated on the server. Payment is collected at pickup or online after approval.
              </p>
            </div>

            <div className="panel mt-3 p-3">
              <div className="small">
                <i className="bi bi-info-circle text-gold me-2" />
                Pickup {formatDate(form.pickupDate)} at {form.pickupTime} · Return {formatDate(form.returnDate)}
              </div>
              {user?.state ? <div className="small text-muted mt-1">{user.address}</div> : null}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
