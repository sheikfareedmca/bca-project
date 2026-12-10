import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';

import { settingsService, carService } from '../../services';
import CarCard from '../../components/CarCard.jsx';
import { CardSkeletons } from '../../components/Loader.jsx';
import { addDaysISO, assetUrl, formatDate, inr, todayISO } from '../../utils/format';

gsap.registerPlugin(ScrollTrigger);

const categories = [
  { label: 'Hatchback', image: '/static/cars/hatchback.jpg', query: 'Hatchback' },
  { label: 'Sedan', image: '/static/cars/sedan.jpg', query: 'Sedan' },
  { label: 'Compact SUV', image: '/static/cars/compact-suv.jpg', query: 'Compact SUV' },
  { label: 'SUV', image: '/static/cars/suv.jpg', query: 'SUV' },
  { label: 'MUV / MPV', image: '/static/cars/mpv.jpg', query: 'MUV / MPV' },
  { label: 'Luxury', image: '/static/cars/luxury.jpg', query: 'Luxury SUV' },
  { label: 'Electric', image: '/static/cars/ev.jpg', query: 'Electric Vehicle' },
  { label: 'Sports', image: '/static/cars/luxury.jpg', query: 'Sports Car' },
];

const features = [
  { icon: 'bi-shield-check', title: 'Verified, insured fleet', text: 'Every car is inspected, sanitised and insured with roadside assistance before it reaches you.' },
  { icon: 'bi-geo-alt', title: 'Pan-India network', text: 'Pickup and drop across all 28 states and 8 union territories, including hill stations and metro cities.' },
  { icon: 'bi-currency-rupee', title: 'Transparent rupee pricing', text: 'Daily rental, refundable deposit and add-ons shown upfront. No hidden charges at pickup.' },
  { icon: 'bi-clock-history', title: 'Instant availability check', text: 'Our booking engine blocks overlapping reservations so the car you choose is actually free.' },
  { icon: 'bi-headset', title: 'Human support, 24×7', text: 'Real people on call for extensions, route changes and emergency assistance on the road.' },
  { icon: 'bi-stars', title: 'Pre-book launches', text: 'Reserve upcoming Indian-market models with a token amount and track approval in your dashboard.' },
];

export default function Home() {
  const [data, setData] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState({ pickupDate: todayISO(), returnDate: addDaysISO(3), bodyType: '' });
  const heroRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    settingsService
      .homeStats()
      .then(({ data: stats }) => {
        if (!active) return;
        setData(stats);
        setFeatured(stats.featuredCars || []);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));

    carService
      .list({ featured: 'true', limit: 8 })
      .then(({ data: cars }) => {
        if (active && cars.cars?.length) setFeatured(cars.cars);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading) return undefined;
    const context = gsap.context(() => {
      gsap.from('.hero-eyebrow, .hero-title, .hero-copy, .hero-actions, .hero-search', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
      });
      gsap.from('.hero-chip', { y: 14, opacity: 0, duration: 0.6, stagger: 0.08, delay: 0.5, ease: 'power2.out' });
      gsap.utils.toArray('.reveal').forEach((element) => {
        gsap.from(element, {
          y: 34,
          opacity: 0,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        });
      });
      gsap.to('.hero-media', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });
    }, heroRef);
    return () => context.revert();
  }, [loading]);

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.bodyType) params.set('bodyType', search.bodyType);
    if (search.pickupDate) params.set('pickup', search.pickupDate);
    if (search.returnDate) params.set('return', search.returnDate);
    navigate(`/cars?${params.toString()}`);
  };

  const stats = data?.stats || {};

  return (
    <div ref={heroRef}>
      <section className="hero">
        <div className="hero-media" style={{ backgroundImage: 'url(/static/cars/hero.jpg)' }} />
        <div className="hero-overlay" />
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow light hero-eyebrow">Buy new cars · Rent premium cars · Pan-India</span>
            <h1 className="hero-title">
              Drive the finest
              <br />
              <span className="gold">Indian roads.</span>
            </h1>
            <p className="hero-copy mt-3">
              From a Swift in Mumbai to a Range Rover in Leh — book verified self-drive and chauffeur-driven cars across
              every Indian state, with transparent rupee pricing and instant availability.
            </p>

            <div className="hero-actions d-flex flex-wrap gap-2 mt-4">
              <Link to="/buy" className="btn btn-gold">
                Buy a new car <i className="bi bi-bag-check" />
              </Link>
              <Link to="/cars" className="btn btn-outline-light-gold">
                Rent a car <i className="bi bi-arrow-right" />
              </Link>
              <Link to="/showrooms" className="btn btn-outline-light-gold">
                Official showrooms
              </Link>
            </div>

            <form className="hero-search" onSubmit={submitSearch}>
              <div className="row g-3 align-items-end">
                <div className="col-6 col-lg-3">
                  <div className="field-label">Pickup date</div>
                  <input
                    type="date"
                    className="form-control"
                    min={todayISO()}
                    value={search.pickupDate}
                    onChange={(event) => setSearch({ ...search, pickupDate: event.target.value })}
                  />
                </div>
                <div className="col-6 col-lg-3">
                  <div className="field-label">Return date</div>
                  <input
                    type="date"
                    className="form-control"
                    min={search.pickupDate || todayISO()}
                    value={search.returnDate}
                    onChange={(event) => setSearch({ ...search, returnDate: event.target.value })}
                  />
                </div>
                <div className="col-12 col-lg-4">
                  <div className="field-label">Body type</div>
                  <select
                    className="form-select"
                    value={search.bodyType}
                    onChange={(event) => setSearch({ ...search, bodyType: event.target.value })}
                  >
                    <option value="">All categories</option>
                    {['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MUV / MPV', 'Luxury SUV', 'Electric Vehicle', 'Sports Car'].map(
                      (item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="col-12 col-lg-2">
                  <button type="submit" className="btn btn-ink w-100">
                    <i className="bi bi-search" /> Search
                  </button>
                </div>
              </div>
            </form>

            <div className="hero-chips mt-4">
              <span className="hero-chip">
                <i className="bi bi-patch-check-fill" /> {stats.cars || 100}+ models
              </span>
              <span className="hero-chip">
                <i className="bi bi-shield-lock-fill" /> Secure booking
              </span>
              <span className="hero-chip">
                <i className="bi bi-cash-coin" /> Deposit refundable
              </span>
              <span className="hero-chip">
                <i className="bi bi-ev-station-fill" /> EV ready
              </span>
            </div>
          </div>
        </div>
        <div className="hero-scroll d-none d-lg-flex">
          Scroll <span />
        </div>
      </section>

      <section className="stats-strip">
        <div className="container">
          <div className="row g-4">
            {[
              { value: stats.cars, label: 'Cars in fleet', suffix: '+' },
              { value: stats.brands, label: 'Indian brands' },
              { value: stats.upcoming, label: 'Upcoming launches' },
              { value: stats.bookings, label: 'Bookings handled' },
              { value: 36, label: 'States & UTs' },
            ].map((item, index) => (
              <div className="col-6 col-md-4 col-lg" key={item.label}>
                <div className="stat-hero">
                  <strong>
                    {loading ? '—' : Number(item.value || 0).toLocaleString('en-IN')}
                    <em>{item.suffix || ''}</em>
                  </strong>
                  <span>{item.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow">Signature fleet</span>
              <h2 className="display-title">Handpicked for the Indian road</h2>
              <p className="section-lead mt-2">
                Hatchbacks for the city, SUVs for the mountains and electric flagships for the future — every listing is
                live from our MongoDB-backed fleet.
              </p>
            </div>
            <Link to="/cars" className="btn btn-outline-ink">
              View all cars <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          {loading ? (
            <CardSkeletons count={3} />
          ) : (
            <Swiper
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={24}
              slidesPerView={1}
              navigation
              pagination={{ clickable: true }}
              autoplay={{ delay: 4200, disableOnInteraction: false }}
              breakpoints={{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }}
              style={{ paddingBottom: 44 }}
            >
              {(featured.length ? featured : []).map((car) => (
                <SwiperSlide key={car._id}>
                  <CarCard car={car} />
                </SwiperSlide>
              ))}
            </Swiper>
          )}
        </div>
      </section>

      <section className="section bg-paper">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow">Browse by category</span>
              <h2 className="display-title">Find your shape of travel</h2>
            </div>
            <Link to="/cars" className="btn btn-outline-ink">
              All categories
            </Link>
          </div>
          <div className="row g-3">
            {categories.map((category) => (
              <div className="col-6 col-lg-3" key={category.label}>
                <motion.div whileHover={{ y: -4 }}>
                  <Link to={`/cars?bodyType=${encodeURIComponent(category.query)}`} className="category-tile">
                    <img src={category.image} alt={category.label} loading="lazy" />
                    <span className="cat-count">{category.label === 'Luxury' ? 'Premium' : 'Browse'}</span>
                    <span className="cat-label">
                      {category.label} <i className="bi bi-arrow-right-short" />
                    </span>
                  </Link>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-5 align-items-start">
            <div className="col-lg-4 reveal">
              <span className="eyebrow">Why book with us</span>
              <h2 className="display-title">
                Rental, refined for
                <br />
                Indian realities.
              </h2>
              <p className="section-lead mt-3">
                Indian roads, tolls, fuel norms and state permits are unique. Our operations are built around them — so you
                only think about the drive.
              </p>
              <div className="gold-rule my-4" />
              <div className="d-flex gap-4">
                <div>
                  <div className="mini-label">Support</div>
                  <div className="fw-bold">24 × 7</div>
                </div>
                <div>
                  <div className="mini-label">Deposit</div>
                  <div className="fw-bold">Refundable</div>
                </div>
                <div>
                  <div className="mini-label">Cancellation</div>
                  <div className="fw-bold">48 hrs free</div>
                </div>
              </div>
            </div>
            <div className="col-lg-8">
              <div className="row g-4">
                {features.map((feature) => (
                  <div className="col-md-6" key={feature.title}>
                    <div className="feature-card">
                      <div className="feature-icon">
                        <i className={`bi ${feature.icon}`} />
                      </div>
                      <h5>{feature.title}</h5>
                      <p>{feature.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-paper">
        <div className="container">
          <div className="section-head reveal">
            <div>
              <span className="eyebrow">Arriving in India</span>
              <h2 className="display-title">Pre-book the next launch</h2>
              <p className="section-lead mt-2">
                Reserve upcoming Indian-market models with a token amount. Our team confirms allotment and converts your
                request into a booking on launch day.
              </p>
            </div>
            <Link to="/upcoming-cars" className="btn btn-outline-ink">
              All upcoming cars
            </Link>
          </div>

          <div className="row g-4">
            {(data?.upcomingCars || []).slice(0, 3).map((car) => (
              <div className="col-md-4" key={car._id}>
                <div className="upcoming-card">
                  <div className="upcoming-media">
                    <img src={assetUrl(car.image)} alt={car.modelName} loading="lazy" />
                    <span className="tag">{car.preBookingStatus}</span>
                  </div>
                  <div className="upcoming-body">
                    <span className="car-brand">{car.brand?.name}</span>
                    <h3 className="car-title">{car.modelName}</h3>
                    <div className="upcoming-meta">
                      <div>
                        Expected launch
                        <strong>{formatDate(car.expectedLaunchDate)}</strong>
                      </div>
                      <div>
                        Expected price
                        <strong>{inr(car.expectedPrice)}</strong>
                      </div>
                    </div>
                    <Link to="/upcoming-cars" className="btn btn-sm btn-ink mt-auto">
                      View & pre-book
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-4 reveal">
            <div className="col-lg-3 col-md-6">
              <div className="step-card">
                <div className="step-no">01</div>
                <h5 className="fw-bold">Choose your car</h5>
                <p className="small text-muted mb-0">Filter by brand, body type, fuel or budget across 130+ Indian models.</p>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="step-card">
                <div className="step-no">02</div>
                <h5 className="fw-bold">Check availability</h5>
                <p className="small text-muted mb-0">Pick dates and locations — the engine verifies the car is free and blocks overlap.</p>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="step-card">
                <div className="step-no">03</div>
                <h5 className="fw-bold">Confirm with approval</h5>
                <p className="small text-muted mb-0">Submit your booking, our admin verifies documents and confirms the reservation.</p>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="step-card">
                <div className="step-no">04</div>
                <h5 className="fw-bold">Pick up and drive</h5>
                <p className="small text-muted mb-0">Carry your licence, pay by cash, UPI or online, and the road is yours.</p>
              </div>
            </div>
          </div>

          <div className="cta-banner mt-5 reveal">
            <div className="row align-items-center g-4">
              <div className="col-lg-8">
                <span className="eyebrow light">Need a car today?</span>
                <h2>Premium cars, Indian prices, zero paperwork surprises.</h2>
                <p className="mb-0 mt-2">
                  Create your account in under a minute and book a verified car for tomorrow morning.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <Link to="/register" className="btn btn-gold">
                  Start booking <i className="bi bi-arrow-right" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
