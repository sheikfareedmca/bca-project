import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { carService, carOrderService, showroomService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/Loader.jsx';
import { assetUrl, inr } from '../../utils/format';

const CarViewer3D = lazy(() => import('../../components/CarViewer3D.jsx'));

const accessoryLabels = {
  none: 'No accessories',
  basic: 'Basic protection pack',
  premium: 'Premium styling pack',
};

export default function BuyCarDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [meta, setMeta] = useState({ states: [], colours: [] });
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [galleryTab, setGalleryTab] = useState('photos');
  const [variantId, setVariantId] = useState('');
  const [config, setConfig] = useState({ colour: '', deliveryState: 'Delhi', deliveryCity: '', insurance: true, accessories: 'none' });
  const [form, setForm] = useState({ customerName: '', mobile: '', email: '' });
  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showrooms, setShowrooms] = useState([]);
  const [showroomId, setShowroomId] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([carService.get(id), carOrderService.meta()])
      .then(([carRes, metaRes]) => {
        const payload = carRes.data;
        const options = metaRes.data.meta || { states: [], colours: [] };
        setData(payload);
        setMeta(options);
        setVariantId(payload.variants?.[0]?._id || '');

        const colours = payload.car.colors?.length ? payload.car.colors : options.colours;
        const userState = user?.state && options.states.includes(user.state) ? user.state : 'Delhi';
        setConfig((current) => ({
          ...current,
          colour: colours[0] || '',
          deliveryState: userState,
          deliveryCity: user?.city || '',
        }));
        setForm({
          customerName: user?.name || '',
          mobile: user?.mobile || '',
          email: user?.email || '',
        });
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id, user]);

  useEffect(() => {
    if (!data || !config.deliveryState) return undefined;
    let active = true;
    setQuoting(true);
    const timer = setTimeout(() => {
      carOrderService
        .quote({
          carId: id,
          variantId: variantId || undefined,
          deliveryState: config.deliveryState,
          insurance: config.insurance,
          accessories: config.accessories,
        })
        .then(({ data: payload }) => active && setQuote(payload))
        .catch(() => active && setQuote(null))
        .finally(() => active && setQuoting(false));
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, data, variantId, config.deliveryState, config.insurance, config.accessories]);

  useEffect(() => {
    const brandSlug = data?.car?.brand?.slug;
    if (!brandSlug) return;
    showroomService
      .list({ brand: brandSlug, state: config.deliveryState })
      .then(({ data: payload }) => setShowrooms(payload.showrooms || []))
      .catch(() => setShowrooms([]));
  }, [data, config.deliveryState]);

  useEffect(() => {
    if (!showrooms.length) {
      setShowroomId('');
      return;
    }
    setShowroomId((current) => {
      if (showrooms.some((item) => item._id === current)) return current;
      const city = (config.deliveryCity || '').trim().toLowerCase();
      const local = showrooms.find((item) => item.city.toLowerCase() === city);
      return (local || showrooms[0])._id;
    });
  }, [showrooms, config.deliveryCity]);

  const submit = async (event) => {
    event.preventDefault();
    if (!user) {
      toast.info('Sign in to place your new-car order.');
      navigate('/login', { state: { from: `/buy/${id}` } });
      return;
    }
    setSubmitting(true);
    try {
      const { data: payload } = await carOrderService.create({
        carId: id,
        variantId: variantId || undefined,
        colour: config.colour,
        customerName: form.customerName,
        mobile: form.mobile,
        email: form.email,
        deliveryState: config.deliveryState,
        deliveryCity: config.deliveryCity,
        showroomId: showroomId || undefined,
        insurance: config.insurance,
        accessories: config.accessories,
      });
      toast.success(`Order ${payload.order.orderId} placed. Our sales team will call you shortly.`);
      navigate('/user/purchases');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading car" />;
  if (!data) {
    return (
      <div className="container py-5">
        <div className="empty-state">
          <i className="bi bi-car-front" />
          <h5>Car not found</h5>
          <Link to="/buy" className="btn btn-ink mt-3">
            Back to new cars
          </Link>
        </div>
      </div>
    );
  }

  const { car, variants = [], related = [] } = data;
  const images = car.images?.length ? car.images : ['/static/cars/suv.jpg'];
  const colours = car.colors?.length ? car.colors : meta.colours;
  const activeVariant = variants.find((item) => item._id === variantId);
  const pricing = quote?.pricing;

  const specs = [
    { label: 'Engine / battery', value: car.engineCapacity || '—' },
    { label: 'Mileage / range', value: car.mileage || '—' },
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
            <Link to="/buy">Buy a new car</Link> <i className="bi bi-chevron-right" />
            <span>{car.modelName}</span>
          </div>
          <div className="d-flex justify-content-between align-items-end flex-wrap gap-3">
            <div>
              <span className="eyebrow light">{car.brand?.name}</span>
              <h1>{car.modelName}</h1>
              <p className="mt-2">
                New car · {car.manufacturingYear} · {car.bodyType} · {car.fuelType} · {car.transmission}
              </p>
            </div>
            <div>
              <div className="mini-label text-white-50">Starting ex-showroom</div>
              <div className="h3 fw-bold text-gold mb-0">{inr(car.exShowroomPrice)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="detail-tabs" role="tablist" aria-label="Car media">
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryTab === 'photos'}
                  className={galleryTab === 'photos' ? 'active' : ''}
                  onClick={() => setGalleryTab('photos')}
                >
                  <i className="bi bi-images" /> Photos
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryTab === '3d'}
                  className={galleryTab === '3d' ? 'active' : ''}
                  onClick={() => setGalleryTab('3d')}
                >
                  <i className="bi bi-badge-3d" /> 3D · 360° &amp; inside
                </button>
              </div>

              {galleryTab === '3d' ? (
                <Suspense fallback={<div className="viewer3d-skeleton" />}>
                  <CarViewer3D
                    modelName={`${car.brand?.name || ''} ${car.modelName}`.trim()}
                    colour={config.colour}
                    colours={colours}
                    onColourChange={(value) => setConfig((current) => ({ ...current, colour: value }))}
                  />
                </Suspense>
              ) : (
                <>
                  <div className="detail-gallery">
                    <img src={assetUrl(images[activeImage])} alt={`${car.modelName} view ${activeImage + 1}`} />
                    <button type="button" className="viewer3d-launch" onClick={() => setGalleryTab('3d')}>
                      <i className="bi bi-badge-3d" /> Explore in 3D
                    </button>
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
                </>
              )}

              <div className="d-flex flex-wrap gap-2 mt-3">
                {car.brand?.officialWebsite ? (
                  <a href={car.brand.officialWebsite} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-ink">
                    <i className="bi bi-box-arrow-up-right" /> Official {car.brand.name} showroom
                  </a>
                ) : null}
                <Link to="/showrooms" className="btn btn-sm btn-outline-ink">
                  <i className="bi bi-shop" /> All official showrooms
                </Link>
                <Link to={`/cars/${car._id}`} className="btn btn-sm btn-outline-ink">
                  <i className="bi bi-calendar-check" /> Rent this model instead
                </Link>
              </div>

              <div className="mt-4">
                <h2 className="h5 fw-bold mb-3">Specifications</h2>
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
            </div>

            <div className="col-lg-5">
              <form className="booking-card" onSubmit={submit}>
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="mini-label">Est. on-road price</div>
                    <div className="display-title" style={{ fontSize: '1.9rem' }}>
                      {pricing ? inr(pricing.onRoadPrice) : quoting ? 'Calculating…' : '—'}
                    </div>
                    <div className="small text-muted">
                      Ex-showroom {inr(pricing?.exShowroomPrice || car.exShowroomPrice)} + RTO + insurance
                    </div>
                  </div>
                  <span className="badge-soft success">On sale</span>
                </div>

                <div className="divider-gold" />

                <div className="mb-3">
                  <label className="form-label">Variant</label>
                  <select className="form-select" value={variantId} onChange={(event) => setVariantId(event.target.value)}>
                    <option value="">Base model</option>
                    {variants.map((variant) => (
                      <option key={variant._id} value={variant._id}>
                        {variant.name} — {inr(variant.exShowroomPrice || car.exShowroomPrice)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Colour</label>
                  <div className="d-flex flex-wrap gap-2">
                    {colours.map((colour) => (
                      <button
                        key={colour}
                        type="button"
                        className={`badge-soft ${config.colour === colour ? 'primary' : 'secondary'} border-0`}
                        onClick={() => setConfig({ ...config, colour })}
                      >
                        {colour}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label">Delivery state</label>
                    <select
                      className="form-select"
                      value={config.deliveryState}
                      onChange={(event) => setConfig({ ...config, deliveryState: event.target.value })}
                    >
                      {meta.states.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Delivery city</label>
                    <input
                      className="form-control"
                      value={config.deliveryCity}
                      onChange={(event) => setConfig({ ...config, deliveryCity: event.target.value })}
                      placeholder="Bengaluru"
                      required
                    />
                  </div>
                </div>

                <div className="mb-3 mt-3">
                  <label className="form-label">Preferred showroom</label>
                  {showrooms.length ? (
                    <select className="form-select" value={showroomId} onChange={(event) => setShowroomId(event.target.value)}>
                      {showrooms.map((showroom) => (
                        <option key={showroom._id} value={showroom._id}>
                          {showroom.name} — {showroom.city}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="small text-muted">
                      No partner showroom in this state yet — we will assign the nearest authorised dealer for you.
                    </div>
                  )}
                </div>

                <div className="mb-3 mt-3">
                  <label className="form-label">Accessories</label>
                  <select
                    className="form-select"
                    value={config.accessories}
                    onChange={(event) => setConfig({ ...config, accessories: event.target.value })}
                  >
                    {(meta.accessories || Object.keys(accessoryLabels)).map((item) =>
                      typeof item === 'string' ? (
                        <option key={item} value={item}>
                          {accessoryLabels[item]}
                        </option>
                      ) : (
                        <option key={item.value} value={item.value}>
                          {item.label} — {inr(item.price)}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="form-check mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="insurance"
                    checked={config.insurance}
                    onChange={(event) => setConfig({ ...config, insurance: event.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="insurance">
                    Include comprehensive insurance (recommended)
                  </label>
                </div>

                {pricing ? (
                  <div className="p-3 rounded-3 mb-3" style={{ background: '#faf8f2' }}>
                    <div className="price-line">
                      <span>Ex-showroom ({activeVariant?.name || 'Base'})</span>
                      <span>{inr(pricing.exShowroomPrice)}</span>
                    </div>
                    <div className="price-line">
                      <span>RTO / road tax ({Math.round(pricing.rtoRate * 100)}%)</span>
                      <span>{inr(pricing.registrationCharges)}</span>
                    </div>
                    <div className="price-line">
                      <span>Insurance</span>
                      <span>{inr(pricing.insuranceCharges)}</span>
                    </div>
                    <div className="price-line">
                      <span>Accessories</span>
                      <span>{inr(pricing.accessoriesCharges)}</span>
                    </div>
                    <div className="price-line">
                      <span>Handling & logistics</span>
                      <span>{inr(pricing.handlingCharges)}</span>
                    </div>
                    <div className="price-line total">
                      <span>On-road price</span>
                      <span className="amount">{inr(pricing.onRoadPrice)}</span>
                    </div>
                    <div className="small text-muted mt-2">
                      Booking amount today: <strong>{inr(pricing.bookingAmount)}</strong> (adjusted in the final bill)
                    </div>
                  </div>
                ) : null}

                <div className="row g-2">
                  <div className="col-12">
                    <label className="form-label">Full name</label>
                    <input
                      className="form-control"
                      value={form.customerName}
                      onChange={(event) => setForm({ ...form, customerName: event.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Mobile</label>
                    <input
                      className="form-control"
                      value={form.mobile}
                      onChange={(event) => setForm({ ...form, mobile: event.target.value.replace(/\D/g, '').slice(0, 10) })}
                      pattern="[6-9][0-9]{9}"
                      placeholder="9876543210"
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-gold w-100 mt-3" disabled={submitting || !config.colour || !pricing}>
                  {submitting ? 'Placing order…' : 'Place order & reserve'} <i className="bi bi-arrow-right" />
                </button>

                <ul className="list-unstyled mt-3 mb-0" style={{ fontSize: '.78rem', color: '#52525b' }}>
                  <li className="py-1">
                    <i className="bi bi-shield-check text-gold me-2" /> No payment is taken online — the showroom confirms
                    stock and shares the payment link.
                  </li>
                  <li className="py-1">
                    <i className="bi bi-truck text-gold me-2" /> Free home delivery within the selected city
                  </li>
                  <li className="py-1">
                    <i className="bi bi-x-circle text-gold me-2" /> Cancel free of charge until the order is allocated
                  </li>
                </ul>
              </form>
            </div>
          </div>

          {related.length ? (
            <div className="mt-5">
              <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                  <span className="eyebrow">More to consider</span>
                  <h2 className="h4 fw-bold mb-0">Other new {car.brand?.name} cars</h2>
                </div>
                <Link to={`/buy?brand=${car.brand?._id}`} className="btn btn-sm btn-outline-ink">
                  View brand
                </Link>
              </div>
              <div className="row g-4">
                {related.map((item) => (
                  <div className="col-md-4" key={item._id}>
                    <div className="panel h-100">
                      <img src={assetUrl(item.images?.[0])} alt={item.modelName} style={{ width: '100%', height: 170, objectFit: 'cover' }} />
                      <div className="p-3">
                        <div className="car-brand">{item.brand?.name}</div>
                        <h3 className="h6 fw-bold">{item.modelName}</h3>
                        <div className="small text-muted mb-2">{inr(item.exShowroomPrice)} ex-showroom</div>
                        <Link to={`/buy/${item._id}`} className="btn btn-sm btn-outline-ink w-100">
                          View & buy
                        </Link>
                      </div>
                    </div>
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
