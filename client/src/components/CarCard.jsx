import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { assetUrl, inr } from '../utils/format';

const availabilityClass = (status) => {
  if (status === 'Booked') return 'booked';
  if (status === 'Available') return '';
  return 'off';
};

export default function CarCard({ car }) {
  const brand = car.brand?.name || 'Indian Car';
  const image = assetUrl(car.images?.[0]);
  const bookable = car.status === 'current' && car.availabilityStatus !== 'Discontinued' && car.availabilityStatus !== 'Maintenance';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4 }}
      className="h-100"
    >
      <article className="car-card">
        <div className="car-media">
          <Link to={`/cars/${car._id}`} aria-label={`View ${brand} ${car.modelName}`}>
            <img src={image} alt={`${brand} ${car.modelName}`} loading="lazy" />
          </Link>
          <span className="car-badge">{car.bodyType}</span>
          <span className={`car-availability ${availabilityClass(car.availabilityStatus)}`}>{car.availabilityStatus}</span>
        </div>
        <div className="car-body">
          <span className="car-brand">{brand}</span>
          <h3 className="car-title">
            <Link to={`/cars/${car._id}`}>{car.modelName}</Link>
          </h3>
          <div className="car-variant-line">
            {car.manufacturingYear} · {car.fuelType} · {car.transmission}
          </div>

          <div className="car-specs">
            <span>
              <i className="bi bi-people" /> {car.seatingCapacity} seats
            </span>
            <span>
              <i className="bi bi-speedometer2" /> {car.mileage || '—'}
            </span>
            <span>
              <i className="bi bi-gear" /> {car.transmission}
            </span>
          </div>

          <div className="car-price-row">
            <div className="car-price">
              {inr(car.rentalPricePerDay)}
              <small> / day</small>
            </div>
            <span className="badge-soft secondary">{car.category || car.bodyType}</span>
          </div>

          <div className="car-actions">
            <Link to={`/cars/${car._id}`} className="btn btn-sm btn-outline-ink">
              Details
            </Link>
            {bookable ? (
              <Link to={`/cars/${car._id}/book`} className="btn btn-sm btn-gold">
                Book now
              </Link>
            ) : (
              <button type="button" className="btn btn-sm btn-outline-ink" disabled>
                Unavailable
              </button>
            )}
          </div>
          {car.availabilityStatus === 'Booked' && car.status === 'current' ? (
            <div className="mt-2 small text-muted">On rent now — advance booking open</div>
          ) : null}
        </div>
      </article>
    </motion.div>
  );
}
