import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import CarCard from '../../components/CarCard.jsx';
import { CardSkeletons } from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import Modal from '../../components/Modal.jsx';
import { carService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr } from '../../utils/format';

const initialFilters = {
  q: '',
  brand: '',
  bodyType: '',
  fuelType: '',
  transmission: '',
  seats: '',
  availability: '',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
};

export default function Cars() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({
    ...initialFilters,
    q: params.get('q') || '',
    brand: params.get('brand') || '',
    bodyType: params.get('bodyType') || '',
    sort: params.get('sort') || 'newest',
  });
  const [meta, setMeta] = useState(null);
  const [cars, setCars] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const pickup = params.get('pickup');
  const drop = params.get('return');

  useEffect(() => {
    carService
      .meta()
      .then(({ data }) => setMeta(data.meta))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = { active: true };
    setLoading(true);
    const payload = { ...filters, page, limit: 9 };
    Object.keys(payload).forEach((key) => {
      if (payload[key] === '' || payload[key] === null) delete payload[key];
    });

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
  };

  const syncUrl = (next) => {
    const nextParams = new URLSearchParams(params);
    ['q', 'brand', 'bodyType', 'sort'].forEach((key) => {
      if (next[key]) nextParams.set(key, next[key]);
      else nextParams.delete(key);
    });
    setParams(nextParams, { replace: true });
  };

  const applyPreset = (next) => {
    setFilters((current) => ({ ...current, ...next }));
    setPage(1);
    syncUrl({ ...filters, ...next });
    setShowFilters(false);
  };

  const reset = () => {
    setFilters(initialFilters);
    setPage(1);
    setParams(pickup || drop ? new URLSearchParams({ ...(pickup ? { pickup } : {}), ...(drop ? { return: drop } : {}) }) : {}, { replace: true });
  };

  const activeCount = useMemo(
    () =>
      ['brand', 'bodyType', 'fuelType', 'transmission', 'seats', 'availability', 'minPrice', 'maxPrice', 'q'].filter(
        (key) => filters[key]
      ).length,
    [filters]
  );

  const filterBody = (
    <div className="filter-panel">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="mb-0 mt-0">Refine search</h6>
        {activeCount ? (
          <button type="button" className="btn btn-sm btn-outline-ink" onClick={reset}>
            Reset
          </button>
        ) : null}
      </div>

      <h6>Keyword</h6>
      <input
        className="form-control"
        placeholder="Search Swift, Thar, luxury…"
        value={filters.q}
        onChange={(event) => update('q', event.target.value)}
        onBlur={() => syncUrl(filters)}
      />

      <h6>Brand</h6>
      <select className="form-select" value={filters.brand} onChange={(event) => update('brand', event.target.value)}>
        <option value="">All brands</option>
        {(meta?.brands || []).map((brand) => (
          <option key={brand._id} value={brand._id}>
            {brand.name}
          </option>
        ))}
      </select>

      <h6>Body type</h6>
      <select className="form-select" value={filters.bodyType} onChange={(event) => update('bodyType', event.target.value)}>
        <option value="">All categories</option>
        {(meta?.bodyTypes || []).map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      <div className="row g-2">
        <div className="col-6">
          <h6>Fuel</h6>
          <select className="form-select" value={filters.fuelType} onChange={(event) => update('fuelType', event.target.value)}>
            <option value="">Any</option>
            {(meta?.fuelTypes || []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="col-6">
          <h6>Gearbox</h6>
          <select
            className="form-select"
            value={filters.transmission}
            onChange={(event) => update('transmission', event.target.value)}
          >
            <option value="">Any</option>
            {(meta?.transmissions || []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h6>Seats</h6>
      <select className="form-select" value={filters.seats} onChange={(event) => update('seats', event.target.value)}>
        <option value="">Any seating</option>
        {(meta?.seating || [4, 5, 6, 7, 9]).map((seat) => (
          <option key={seat} value={seat}>
            {seat} seats
          </option>
        ))}
      </select>

      <h6>Daily budget (₹)</h6>
      <div className="row g-2">
        <div className="col-6">
          <input
            className="form-control"
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(event) => update('minPrice', event.target.value)}
          />
        </div>
        <div className="col-6">
          <input
            className="form-control"
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(event) => update('maxPrice', event.target.value)}
          />
        </div>
      </div>
      <div className="d-flex justify-content-between mt-2" style={{ fontSize: '.72rem', color: '#6b7280' }}>
        <span>{meta ? inr(meta.priceRange.min) : '₹0'}</span>
        <span>{meta ? inr(meta.priceRange.max) : '₹0'}</span>
      </div>

      <h6>Availability</h6>
      <select
        className="form-select"
        value={filters.availability}
        onChange={(event) => update('availability', event.target.value)}
      >
        <option value="">All cars</option>
        <option value="Available">Available now</option>
        <option value="Booked">Currently on rent</option>
      </select>

      <div className="mt-3">
        <select className="form-select" value={filters.sort} onChange={(event) => update('sort', event.target.value)}>
          <option value="newest">Newest listings</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Top rated</option>
          <option value="popular">Most booked</option>
        </select>
      </div>

      <button type="button" className="btn btn-ink w-100 mt-3" onClick={() => setShowFilters(false)}>
        Show {pagination.total} cars
      </button>
    </div>
  );

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>Fleet</span>
          </div>
          <h1>Our Indian car fleet</h1>
          <p className="mt-3">
            {pagination.total ? `${pagination.total} cars available` : 'Browse cars'} · hatchbacks to luxury SUVs · live
            availability from the booking engine.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          {pickup && drop ? (
            <div className="alert d-flex align-items-center gap-3 flex-wrap" style={{ background: '#fdf8e7', border: '1px solid rgba(212,175,55,.4)' }}>
              <i className="bi bi-calendar-check text-gold fs-5" />
              <div>
                <strong>Showing availability setup for {formatDate(pickup)} — {formatDate(drop)}.</strong>
                <div className="small text-muted">Dates are confirmed on the car page before payment.</div>
              </div>
            </div>
          ) : null}

          <div className="row g-4">
            <div className="col-lg-3 d-none d-lg-block">{filterBody}</div>

            <div className="col-lg-9">
              <div className="results-bar">
                <div>
                  <h2 className="h5 fw-bold mb-1">{loading ? 'Searching fleet…' : `${pagination.total} cars found`}</h2>
                  <div className="small text-muted">
                    {filters.bodyType || 'All body types'} · {filters.fuelType || 'all fuels'} · {filters.transmission || 'all gearboxes'}
                  </div>
                </div>
                <div className="d-flex gap-2 align-items-center">
                  <button type="button" className="btn btn-sm btn-outline-ink d-lg-none" onClick={() => setShowFilters(true)}>
                    <i className="bi bi-sliders" /> Filters {activeCount ? `(${activeCount})` : ''}
                  </button>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: 175 }}
                    value={filters.sort}
                    onChange={(event) => update('sort', event.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="price-asc">Price low → high</option>
                    <option value="price-desc">Price high → low</option>
                    <option value="rating">Top rated</option>
                    <option value="popular">Most booked</option>
                  </select>
                </div>
              </div>

              {!loading && filters.bodyType && (filters.bodyType === 'Luxury SUV' || filters.bodyType === 'Luxury Sedan') ? (
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {['Luxury SUV', 'Luxury Sedan', 'Sports Car', 'Electric Vehicle'].map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`badge-soft ${filters.bodyType === item ? 'primary' : 'secondary'} border-0`}
                      onClick={() => {
                        update('bodyType', item);
                        syncUrl({ ...filters, bodyType: item });
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              ) : null}

              {loading ? (
                <CardSkeletons count={6} />
              ) : cars.length ? (
                <>
                  <div className="row g-4">
                    {cars.map((car) => (
                      <div className="col-md-6 col-xl-4" key={car._id}>
                        <CarCard car={car} />
                      </div>
                    ))}
                  </div>
                  <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
                </>
              ) : (
                <EmptyState
                  icon="bi-car-front"
                  title="No cars matched those filters"
                  message="Try a wider price range, a different body type, or reset the filters to see the full fleet."
                  action={
                    <button type="button" className="btn btn-ink" onClick={reset}>
                      Reset filters
                    </button>
                  }
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <Modal open={showFilters} onClose={() => setShowFilters(false)} title="Filter cars">
        {filterBody}
        <div className="d-flex gap-2 mt-3">
          <button type="button" className="btn btn-outline-ink flex-fill" onClick={reset}>
            Reset
          </button>
          <button type="button" className="btn btn-ink flex-fill" onClick={() => setShowFilters(false)}>
            Apply
          </button>
        </div>
      </Modal>
    </>
  );
}
