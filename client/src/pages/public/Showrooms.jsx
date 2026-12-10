import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { brandService, showroomService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { CardSkeletons } from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { initials } from '../../utils/format';

export default function Showrooms() {
  const [brands, setBrands] = useState([]);
  const [showrooms, setShowrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dealerSearch, setDealerSearch] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    Promise.all([brandService.list({ active: 'true' }), showroomService.list()])
      .then(([brandRes, showroomRes]) => {
        setBrands(brandRes.data.brands || []);
        setShowrooms(showroomRes.data.showrooms || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(query) || (brand.country || '').toLowerCase().includes(query));
  }, [brands, search]);

  const cities = useMemo(() => [...new Set(showrooms.map((showroom) => showroom.city))].sort(), [showrooms]);

  const filteredShowrooms = useMemo(() => {
    const query = dealerSearch.trim().toLowerCase();
    return showrooms.filter((showroom) => {
      if (city && showroom.city !== city) return false;
      if (!query) return true;
      return [showroom.name, showroom.city, showroom.state, showroom.brand?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [showrooms, dealerSearch, city]);

  const withWebsite = brands.filter((brand) => brand.officialWebsite).length;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>Official showrooms</span>
          </div>
          <span className="eyebrow light">Authorised network</span>
          <h1>Official car showrooms & brand websites</h1>
          <p className="mt-3">
            {loading
              ? 'Loading showrooms…'
              : `${filteredShowrooms.length} partner dealer showrooms · ${withWebsite} official brand links`}{' '}
            · place an order with a dealer here, or visit the manufacturer&apos;s own site for test drives and offers.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
            <div>
              <span className="eyebrow">Dealer network</span>
              <h2 className="h4 fw-bold mb-0">Showroom partners on our platform</h2>
            </div>
            <Link to="/buy" className="btn btn-sm btn-gold">
              <i className="bi bi-bag-check" /> Buy a new car
            </Link>
          </div>

          <div className="panel mb-4 p-3 d-flex flex-wrap gap-2 align-items-center">
            <div className="flex-grow-1" style={{ minWidth: 240 }}>
              <input
                className="form-control"
                placeholder="Search showroom, brand or city, e.g. Whitefield, Hyundai…"
                value={dealerSearch}
                onChange={(event) => setDealerSearch(event.target.value)}
              />
            </div>
            <div style={{ minWidth: 180 }}>
              <select className="form-select" value={city} onChange={(event) => setCity(event.target.value)}>
                <option value="">All cities</option>
                {cities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <CardSkeletons count={3} />
          ) : filteredShowrooms.length ? (
            <div className="row g-4 mb-5">
              {filteredShowrooms.map((showroom) => (
                <div className="col-md-6 col-xl-4" key={showroom._id}>
                  <div className="panel h-100 p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="d-flex align-items-center gap-3">
                        {showroom.brand?.logo ? (
                          <img src={showroom.brand.logo} alt={`${showroom.brand.name} logo`} style={{ width: 40, height: 40, objectFit: 'contain' }} />
                        ) : (
                          <span className="brand-badge" style={{ background: '#111', color: '#d4af37' }}>
                            {initials(showroom.brand?.name || showroom.name)}
                          </span>
                        )}
                        <div>
                          <div className="small text-muted">{showroom.brand?.name}</div>
                          <h3 className="h6 fw-bold mb-0">{showroom.name}</h3>
                        </div>
                      </div>
                      {showroom.isVerified ? <span className="badge-soft primary">Verified</span> : null}
                    </div>

                    <div className="small text-muted mt-3">
                      <div>
                        <i className="bi bi-geo-alt text-gold me-2" />
                        {showroom.city}, {showroom.state}
                      </div>
                      {showroom.phone ? (
                        <div className="mt-1">
                          <i className="bi bi-telephone text-gold me-2" />
                          {showroom.phone}
                        </div>
                      ) : null}
                      <div className="mt-1">
                        <i className="bi bi-clock text-gold me-2" />
                        {showroom.openingHours}
                      </div>
                    </div>

                    {showroom.services?.length ? (
                      <div className="d-flex flex-wrap gap-1 mt-3">
                        {showroom.services.slice(0, 3).map((service) => (
                          <span className="badge-soft secondary" key={service}>
                            {service}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="d-flex flex-wrap gap-2 mt-auto pt-3">
                      <Link to={`/buy?brand=${showroom.brand?.slug}`} className="btn btn-sm btn-gold">
                        View models <i className="bi bi-arrow-right" />
                      </Link>
                      {showroom.phone ? (
                        <a href={`tel:+91${showroom.phone}`} className="btn btn-sm btn-outline-ink">
                          <i className="bi bi-telephone" /> Call
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="bi-shop"
              title="No partner showroom matched"
              message="Try another city or clear the search — or use the official brand links below."
            />
          )}

          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <span className="eyebrow">Manufacturer network</span>
              <h2 className="h4 fw-bold mb-0">Official brand websites & showroom locators</h2>
            </div>
            <div style={{ minWidth: 260 }}>
              <input
                className="form-control form-control-sm"
                placeholder="Search a brand, e.g. Maruti, Hyundai, BMW…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <CardSkeletons count={6} />
          ) : filtered.length ? (
            <div className="row g-4">
              {filtered.map((brand) => (
                <div className="col-md-6 col-xl-4" key={brand._id}>
                  <div className="panel h-100 p-4 d-flex flex-column">
                    <div className="d-flex align-items-center gap-3">
                      {brand.logo ? (
                        <img src={brand.logo} alt={`${brand.name} logo`} style={{ width: 46, height: 46, objectFit: 'contain' }} />
                      ) : (
                        <span className="brand-badge" style={{ background: '#111', color: '#d4af37' }}>
                          {initials(brand.name)}
                        </span>
                      )}
                      <div>
                        <h3 className="h6 fw-bold mb-0">{brand.name}</h3>
                        <div className="small text-muted">
                          {brand.country} · {brand.carCount || 0} models
                        </div>
                      </div>
                    </div>

                    <p className="small text-muted mt-3 flex-grow-1">{brand.description || 'Official brand showroom network in India.'}</p>

                    <div className="d-flex flex-wrap gap-2">
                      {brand.officialWebsite ? (
                        <a href={brand.officialWebsite} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-gold">
                          Official showroom <i className="bi bi-box-arrow-up-right" />
                        </a>
                      ) : (
                        <span className="badge-soft secondary">Website coming soon</span>
                      )}
                      <Link to={`/buy?brand=${brand.slug}`} className="btn btn-sm btn-outline-ink">
                        Models
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="bi-shop" title="No brand matched your search" message="Try a shorter name such as Maruti, Tata or Kia." />
          )}

          <div className="alert mt-4" style={{ background: '#fdf8e7', border: '1px solid rgba(212,175,55,.4)' }}>
            <div className="small">
              <i className="bi bi-info-circle text-gold me-2" />
              Partner showrooms handle your order directly — they confirm stock, collect the booking amount and deliver your car.
              Brand links open the manufacturer&apos;s official website in a new tab. Prices on this site are indicative
              ex-showroom estimates; the dealer confirms the final on-road price, offers and delivery date.
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
