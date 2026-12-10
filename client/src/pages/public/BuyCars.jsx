import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';

import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { CardSkeletons } from '../../components/Loader.jsx';
import { carService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, inr, inrShort } from '../../utils/format';

const budgetOptions = [
  { label: 'Any budget', value: '', min: '', max: '' },
  { label: 'Under ₹10 lakh', value: 'under-10', max: 1000000 },
  { label: '₹10 – 20 lakh', value: '10-20', min: 1000000, max: 2000000 },
  { label: '₹20 – 40 lakh', value: '20-40', min: 2000000, max: 4000000 },
  { label: '₹40 lakh – 1 crore', value: '40-100', min: 4000000, max: 10000000 },
  { label: 'Above ₹1 crore', value: 'above-1cr', min: 10000000 },
];

export default function BuyCars() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState(null);
  const [cars, setCars] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: params.get('q') || '',
    brand: params.get('brand') || '',
    bodyType: params.get('bodyType') || '',
    fuelType: params.get('fuelType') || '',
    budget: params.get('budget') || '',
    sort: params.get('sort') || 'budget-asc',
  });

  useEffect(() => {
    carService
      .meta()
      .then(({ data }) => setMeta(data.meta))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = { active: true };
    const budget = budgetOptions.find((item) => item.value === filters.budget);
    const payload = {
      forSale: 'true',
      status: 'current',
      sort: filters.sort,
      page,
      limit: 9,
    };
    ['q', 'brand', 'bodyType', 'fuelType'].forEach((key) => {
      if (filters[key]) payload[key] = filters[key];
    });
    if (budget?.min) payload.minBudget = budget.min;
    if (budget?.max) payload.maxBudget = budget.max;

    setLoading(true);
    carService
      .list(payload)
      .then(({ data }) => {
        if (!controller.active) return;
        setCars(data.cars || []);
        setPagination({ page: data.page || 1, pages: data.pages || 1, total: data.total || 0 });
      })
      .catch((error) => controller.active && toast.error(getErrorMessage(error)))
      .finally(() => controller.active && setLoading(false));

    return () => {
      controller.active = false;
    };
  }, [filters, page]);

  const update = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>Buy a new car</span>
          </div>
          <span className="eyebrow light">New car showroom</span>
          <h1>Buy a brand-new car, delivered across India</h1>
          <p className="mt-3">
            {pagination.total ? `${pagination.total} new cars on sale` : 'Browse new cars'} · transparent ex-showroom
            prices, on-road estimate in your state, and a direct link to the official brand showroom.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="panel mb-4 p-3">
            <div className="row g-2 align-items-end">
              <div className="col-md-3">
                <label className="form-label">Search</label>
                <input
                  className="form-control"
                  placeholder="Creta, Swift, electric…"
                  value={filters.q}
                  onChange={(event) => update('q', event.target.value)}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label">Brand</label>
                <select className="form-select" value={filters.brand} onChange={(event) => update('brand', event.target.value)}>
                  <option value="">All brands</option>
                  {(meta?.brands || []).map((brand) => (
                    <option key={brand._id} value={brand._id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label">Body type</label>
                <select className="form-select" value={filters.bodyType} onChange={(event) => update('bodyType', event.target.value)}>
                  <option value="">All types</option>
                  {(meta?.bodyTypes || []).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label">Fuel</label>
                <select className="form-select" value={filters.fuelType} onChange={(event) => update('fuelType', event.target.value)}>
                  <option value="">Any fuel</option>
                  {(meta?.fuelTypes || []).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label">Budget</label>
                <select className="form-select" value={filters.budget} onChange={(event) => update('budget', event.target.value)}>
                  {budgetOptions.map((item) => (
                    <option key={item.value || 'any'} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-1">
                <Link to="/showrooms" className="btn btn-outline-ink w-100" title="Official showrooms">
                  <i className="bi bi-shop" />
                </Link>
              </div>
            </div>
          </div>

          <div className="results-bar">
            <div>
              <h2 className="h5 fw-bold mb-1">{loading ? 'Loading new cars…' : `${pagination.total} new cars`}</h2>
              <div className="small text-muted">
                Prices are ex-showroom · on-road price includes {filters.budget ? 'your budget filter' : 'state RTO, insurance and handling'}
              </div>
            </div>
            <select
              className="form-select form-select-sm"
              style={{ width: 190 }}
              value={filters.sort}
              onChange={(event) => update('sort', event.target.value)}
            >
              <option value="budget-asc">Price: low to high</option>
              <option value="budget-desc">Price: high to low</option>
              <option value="newest">Newest arrivals</option>
              <option value="rating">Top rated</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>

          {loading ? (
            <CardSkeletons count={6} />
          ) : cars.length ? (
            <>
              <div className="row g-4">
                {cars.map((car) => (
                  <div className="col-md-6 col-xl-4" key={car._id}>
                    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="h-100">
                      <article className="car-card h-100">
                        <div className="car-media">
                          <Link to={`/buy/${car._id}`} aria-label={`Buy ${car.brand?.name} ${car.modelName}`}>
                            <img src={assetUrl(car.images?.[0])} alt={`${car.brand?.name} ${car.modelName}`} loading="lazy" />
                          </Link>
                          <span className="car-badge">{car.bodyType}</span>
                          <span className="car-availability">{car.fuelType}</span>
                        </div>
                        <div className="car-body">
                          <span className="car-brand">{car.brand?.name}</span>
                          <h3 className="car-title">
                            <Link to={`/buy/${car._id}`}>{car.modelName}</Link>
                          </h3>
                          <div className="car-variant-line">
                            {car.manufacturingYear} · {car.transmission} · {car.seatingCapacity} seats
                          </div>

                          <div className="car-price-row">
                            <div>
                              <div className="car-price">
                                {inrShort(car.exShowroomPrice)}
                                <small> onwards</small>
                              </div>
                              <div className="small text-muted">ex-showroom · {inr(car.exShowroomPrice)}</div>
                            </div>
                          </div>

                          <div className="car-actions">
                            <Link to={`/buy/${car._id}`} className="btn btn-sm btn-ink">
                              Buy this car
                            </Link>
                            {car.brand?.officialWebsite ? (
                              <a
                                href={car.brand.officialWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-ink"
                              >
                                Showroom <i className="bi bi-box-arrow-up-right" />
                              </a>
                            ) : (
                              <Link to="/showrooms" className="btn btn-sm btn-outline-ink">
                                Showrooms
                              </Link>
                            )}
                          </div>
                        </div>
                      </article>
                    </motion.div>
                  </div>
                ))}
              </div>
              <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
            </>
          ) : (
            <EmptyState
              icon="bi-bag-x"
              title="No new cars matched those filters"
              message="Try a wider budget, another body type, or clear the filters to see every new car on sale."
              action={
                <button
                  type="button"
                  className="btn btn-ink"
                  onClick={() => {
                    setFilters({ q: '', brand: '', bodyType: '', fuelType: '', budget: '', sort: 'budget-asc' });
                    setPage(1);
                    setParams(new URLSearchParams(), { replace: true });
                  }}
                >
                  Clear filters
                </button>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
