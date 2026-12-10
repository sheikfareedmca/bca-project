import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { preBookingService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, formatDateTime, inr } from '../../utils/format';

export default function MyPreBookings() {
  const [preBookings, setPreBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    preBookingService
      .mine()
      .then(({ data }) => setPreBookings(data.preBookings || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (item) => {
    const reason = window.prompt(`Cancel pre-booking ${item.preBookingId}? Enter a reason:`, 'No longer needed');
    if (reason === null) return;
    try {
      await preBookingService.cancel(item._id, reason);
      toast.success('Pre-booking cancelled.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <Spinner label="Loading pre-bookings" />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="dash-title">My pre-bookings</h2>
          <p className="dash-sub">Track your place in the queue for upcoming Indian launches.</p>
        </div>
        <Link to="/upcoming-cars" className="btn btn-gold btn-sm">
          <i className="bi bi-stars" /> Explore upcoming cars
        </Link>
      </div>

      {preBookings.length ? (
        <div className="row g-4">
          {preBookings.map((item) => (
            <div className="col-md-6" key={item._id}>
              <div className="panel h-100">
                <div className="panel-body">
                  <div className="d-flex gap-3">
                    <img
                      src={assetUrl(item.upcomingCar?.image)}
                      alt={item.upcomingCar?.modelName}
                      style={{ width: 118, height: 84, objectFit: 'cover', borderRadius: 12 }}
                    />
                    <div className="flex-grow-1">
                      <div className="car-brand">{item.upcomingCar?.brand?.name}</div>
                      <h3 className="car-title" style={{ fontSize: '1.05rem' }}>
                        {item.upcomingCar?.modelName}
                      </h3>
                      <div className="small text-muted">
                        {item.preferredVariant} · {item.upcomingCar?.fuelType} · {item.upcomingCar?.transmission}
                      </div>
                      <div className="mt-2">
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  </div>

                  <div className="row g-2 mt-3">
                    <div className="col-6">
                      <div className="spec-item">
                        <span>Pre-booking ID</span>
                        <strong style={{ fontSize: '.8rem' }}>{item.preBookingId}</strong>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="spec-item">
                        <span>Token amount</span>
                        <strong>{inr(item.tokenAmount)}</strong>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="spec-item">
                        <span>Expected launch</span>
                        <strong>{formatDate(item.upcomingCar?.expectedLaunchDate)}</strong>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="spec-item">
                        <span>Requested on</span>
                        <strong>{formatDate(item.createdAt)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="small text-muted mt-3">
                    <i className="bi bi-geo-alt me-1 text-gold" /> {item.city}, {item.state}
                    {item.adminNote ? (
                      <div className="mt-2 p-2 rounded" style={{ background: '#faf7ee' }}>
                        <strong>Note:</strong> {item.adminNote}
                      </div>
                    ) : null}
                    <div className="mt-2">Submitted {formatDateTime(item.createdAt)}</div>
                  </div>

                  <div className="d-flex gap-2 mt-3">
                    {item.booking ? (
                      <Link to={`/user/bookings/${item.booking}`} className="btn btn-sm btn-ink flex-fill">
                        View converted booking
                      </Link>
                    ) : null}
                    {['Pending', 'Approved'].includes(item.status) ? (
                      <button type="button" className="btn btn-sm btn-outline-ink text-danger flex-fill" onClick={() => cancel(item)}>
                        Cancel request
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState
            icon="bi-bookmark-star"
            title="No pre-bookings yet"
            message="When a new Indian model is announced, reserve your place with a token amount."
            action={
              <Link to="/upcoming-cars" className="btn btn-sm btn-gold">
                See upcoming cars
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
