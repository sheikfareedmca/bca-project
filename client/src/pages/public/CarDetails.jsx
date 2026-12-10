import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { carService, bookingService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/Loader.jsx';
import CarCard from '../../components/CarCard.jsx';
import { addDaysISO, assetUrl, formatDate, inr, inrShort, todayISO, vehicleName } from '../../utils/format';

export default function CarDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [variantId, setVariantId] = useState('');
  const [dates, setDates] = useState({
    pickupDate: params.get('pickup') || todayISO(),
    returnDate: params.get('return') || addDaysISO(3),
  });
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setLoading(true);
    carService
      .get(id)
      .then(({ data: payload }) => {
        setData(payload);
        setVariantId(payload.variants?.[0]?._id || '');
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id]);

  const checkAvailability = async () => {
    if (!dates.pickupDate || !dates.returnDate) {
      toast.info('Select pickup and return dates.');
      return null;
    }
    setChecking(true);
    try {
      const { data: payload } = await bookingService.checkAvailability({
        carId: id,
        variantId: variantId || undefined,
        pickupDate: dates.pickupDate,
        returnDate: dates.returnDate,
      });
      setCheckResult(payload);
      if (payload.available) toast.success(`Available — ${payload.pricing.rentalDays} day rental calculated.`);
      else toast.warning('This car is booked for the selected dates.');
      return payload;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return null;
    } finally {
      setChecking(false);
    }
  };

  const goToBooking = async () => {
    if (!user) {
      toast.info('Please sign in to complete your booking.');
      navigate('/login', { state: { from: `/cars/${id}/book` } });
      return;
    }
    const result = checkResult || (await checkAvailability());
    if (!result || !result.available) return;
    const query = new URLSearchParams({
      variant: variantId,
      pickup: dates.pickupDate,
      return: dates.returnDate,
    });
    navigate(`/cars/${id}/book?${query.toString()}`);
  };

  if (loading) return <Spinner label="Loading car" />;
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

  const { car, variants = [], related = [] } = data;
  const images = car.images?.length ? car.images : ['/static/cars/suv.jpg'];
  const activeVariant = variants.find((item) => item._id === variantId);
  const pricePerDay = activeVariant ? activeVariant.pricePerDay : car.rentalPricePerDay;
  const bookable = car.status === 'current' && !['Maintenance', 'Discontinued'].includes(car.availabilityStatus);

  const specs = [
    { label: 'Engine', value: car.engineCapacity || '—' },
    { label: 'Mileage / Range', value: car.mileage || '—' },
    { label: 'Power', value: car.power || '—' },
    { label: 'Fuel', value: car.fuelType },
    { label: 'Transmission', value: car.transmission },
    { label: 'Seating', value: `${car.seatingCapacity} seats` },
    { label: 'Model year', value: car.manufacturingYear },
    { label: 'Body type', value: car.bodyType },
  ];

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" />
            <Link to="/cars">Fleet</Link> <i className="bi bi-chevron-right" />
            <span>{car.modelName}</span>
          </div>
          <div className="d-flex justify-content-between align-items-end flex-wrap gap-3">
            <div>
              <span className="eyebrow light">{car.brand?.name}</span>
              <h1>{car.modelName}</h1>
              <p className="mt-2">
                {car.manufacturingYear} · {car.bodyType} · {car.fuelType} · {car.transmission}
              </p>
            </div>
            <div className="d-flex gap-2">
              <span className="badge-soft primary">{car.availabilityStatus}</span>
              <span className="badge-soft secondary">
                <i className="bi bi-star-fill text-gold" /> {car.rating}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="detail-gallery">
                <img src={assetUrl(images[activeImage])} alt={`${vehicleName(car)} view ${activeImage + 1}`} />
              </div>
              {images.length > 1 ? (
                <div className="thumb-row">
                  {images.map((image, index) => (
                    <img
                      key={`${image}-${index}`}
                      src={assetUrl(image)}
                      alt={`${car.modelName} thumbnail ${index + 1}`}
                      className={index === activeImage ? 'active' : ''}
                      onClick={() => setActiveImage(index)}
                    />
                  ))}
                </div>
              ) : null}

              <div className="mt-4">
                <h2 className="h5 fw-bold mb-3">Technical specifications</h2>
                <div className="row g-2">
                  {specs.map((spec) => (
                    <div className="col-6 col-md-3" key={spec.label}>
                      <div className="spec-item">
                        <span>{spec.label}</span>
                        <strong>{spec.value}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <h2 className="h5 fw-bold mb-3">About this car</h2>
                <p>{car.description}</p>
              </div>

              <div className="mt-4">
                <h2 className="h5 fw-bold mb-3">Features & comfort</h2>
                <ul className="feature-list">
                  {(car.features || []).map((feature) => (
                    <li key={feature}>
                      <i className="bi bi-check2-circle" /> {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4">
                <h2 className="h5 fw-bold mb-3">Available variants</h2>
                <div className="row g-2">
                  {variants.map((variant) => (
                    <div className="col-md-4" key={variant._id}>
                      <button
                        type="button"
                        className={`w-100 text-start p-3 rounded-3 border ${
                          variantId === variant._id ? 'border-warning bg-light' : 'bg-white'
                        }`}
                        onClick={() => setVariantId(variant._id)}
                        style={{ borderColor: variantId === variant._id ? '#d4af37' : undefined }}
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <strong className="small">{variant.name}</strong>
                          {variantId === variant._id ? <i className="bi bi-check-circle-fill text-gold" /> : null}
                        </div>
                        <div className="small text-muted">
                          {variant.fuelType} · {variant.transmission}
                        </div>
                        <div className="fw-bold mt-1">{inr(variant.pricePerDay)}<span className="fw-normal text-muted small"> /day</span></div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="booking-card">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="mini-label">Starting from</div>
                    <div className="d-flex align-items-baseline gap-1">
                      <span className="display-title" style={{ fontSize: '2rem' }}>
                        {inr(pricePerDay)}
                      </span>
                      <span className="text-muted small">/ day</span>
                    </div>
                  </div>
                  <span className={`badge-soft ${car.availabilityStatus === 'Available' ? 'success' : 'warning'}`}>
                    {car.availabilityStatus}
                  </span>
                </div>

                <div className="divider-gold" />

                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label">Pickup date</label>
                    <input
                      type="date"
                      className="form-control"
                      min={todayISO()}
                      value={dates.pickupDate}
                      onChange={(event) => {
                        setDates({ ...dates, pickupDate: event.target.value });
                        setCheckResult(null);
                      }}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Return date</label>
                    <input
                      type="date"
                      className="form-control"
                      min={dates.pickupDate || todayISO()}
                      value={dates.returnDate}
                      onChange={(event) => {
                        setDates({ ...dates, returnDate: event.target.value });
                        setCheckResult(null);
                      }}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="form-label">Variant</label>
                  <select className="form-select" value={variantId} onChange={(event) => setVariantId(event.target.value)}>
                    {variants.map((variant) => (
                      <option key={variant._id} value={variant._id}>
                        {variant.name} — {inr(variant.pricePerDay)}/day
                      </option>
                    ))}
                  </select>
                </div>

                {checkResult ? (
                  <div className="mt-3 p-3 rounded-3" style={{ background: checkResult.available ? '#f2fbf5' : '#fdf2f2' }}>
                    {checkResult.available ? (
                      <>
                        <div className="small fw-bold text-success mb-2">
                          <i className="bi bi-check-circle-fill" /> Available for {checkResult.pricing.rentalDays} day(s)
                        </div>
                        <div className="price-line">
                          <span>Rental ({checkResult.pricing.rentalDays} × {inr(checkResult.pricing.rentalDays ? checkResult.pricing.rentalCharges / checkResult.pricing.rentalDays : 0)})</span>
                          <span>{inr(checkResult.pricing.rentalCharges)}</span>
                        </div>
                        <div className="price-line">
                          <span>Refundable deposit</span>
                          <span>{inr(checkResult.pricing.securityDeposit)}</span>
                        </div>
                        <div className="price-line total">
                          <span>Total</span>
                          <span className="amount">{inr(checkResult.pricing.totalAmount)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="small text-danger">
                        <i className="bi bi-exclamation-triangle-fill" /> Already booked for these dates — try other dates.
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="d-grid gap-2 mt-3">
                  <button type="button" className="btn btn-gold" onClick={goToBooking} disabled={!bookable || checking}>
                    {checking ? 'Checking…' : 'Book this car'} <i className="bi bi-arrow-right" />
                  </button>
                  <Link to={`/buy/${car._id}`} className="btn btn-ink">
                    <i className="bi bi-bag-check" /> Buy a new one — {inrShort(car.exShowroomPrice)}
                  </Link>
                  <button type="button" className="btn btn-outline-ink" onClick={checkAvailability} disabled={checking}>
                    {checking ? 'Checking availability…' : 'Check availability & price'}
                  </button>
                </div>

                <ul className="list-unstyled mt-3 mb-0" style={{ fontSize: '.78rem', color: '#52525b' }}>
                  <li className="py-1">
                    <i className="bi bi-shield-check text-gold me-2" /> Security deposit {inr(car.securityDeposit)} — refundable after return
                  </li>
                  <li className="py-1">
                    <i className="bi bi-person-badge text-gold me-2" /> Valid Indian driving licence required at pickup
                  </li>
                  <li className="py-1">
                    <i className="bi bi-fuel-pump text-gold me-2" /> Fuel charges are borne by the customer
                  </li>
                  <li className="py-1">
                    <i className="bi bi-x-circle text-gold me-2" /> Free cancellation up to 48 hours before pickup
                  </li>
                </ul>

                {car.brand?.officialWebsite ? (
                  <a
                    href={car.brand.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="small d-inline-flex align-items-center gap-1 mt-1"
                  >
                    <i className="bi bi-box-arrow-up-right" /> Official {car.brand.name} showroom
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          {related.length ? (
            <div className="mt-5">
              <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                  <span className="eyebrow">Similar cars</span>
                  <h2 className="h4 fw-bold mb-0">More from {car.brand?.name}</h2>
                </div>
                <Link to={`/cars?brand=${car.brand?._id}`} className="btn btn-sm btn-outline-ink">
                  View brand
                </Link>
              </div>
              <div className="row g-4">
                {related.map((item) => (
                  <div className="col-md-4" key={item._id}>
                    <CarCard car={item} />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
