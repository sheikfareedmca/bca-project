import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { bookingService, preBookingService, notificationService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime, inr, vehicleName } from '../../utils/format';

export default function UserDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [preBookings, setPreBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([bookingService.myBookings(), preBookingService.mine(), notificationService.mine()])
      .then(([bookingRes, preRes, noticeRes]) => {
        setBookings(bookingRes.data.bookings || []);
        setSummary(bookingRes.data.summary || null);
        setPreBookings(preRes.data.preBookings || []);
        setNotifications(noticeRes.data.notifications || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your dashboard" />;

  const activeBookings = bookings.filter((booking) => ['Approved', 'Confirmed', 'Active'].includes(booking.status));
  const upcomingPreBookings = preBookings.filter((item) => ['Pending', 'Approved'].includes(item.status));

  return (
    <div>
      <div className="panel p-4 mb-4" style={{ background: 'linear-gradient(115deg,#111 10%,#1d1d1d 60%,#2a2213)' }}>
        <div className="row align-items-center g-3">
          <div className="col-md-8">
            <span className="eyebrow light">Welcome back</span>
            <h2 style={{ color: '#fff', fontSize: '1.7rem', fontWeight: 800, marginBottom: 4 }}>{user?.name}</h2>
            <p className="mb-0" style={{ color: 'rgba(255,255,255,.65)', fontSize: '.88rem' }}>
              {summary?.total || 0} bookings · {summary?.preBookings || 0} pre-bookings · Member since{' '}
              {formatDate(user?.createdAt)}
            </p>
          </div>
          <div className="col-md-4 text-md-end">
            <Link to="/cars" className="btn btn-gold btn-sm">
              Book another car <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-2">
          <StatCard label="Total bookings" value={summary?.total || 0} icon="bi-journal-text" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard label="Active" value={summary?.Active || 0} icon="bi-car-front" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard label="Pending" value={summary?.Pending || 0} icon="bi-hourglass-split" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard label="Completed" value={summary?.Completed || 0} icon="bi-check2-circle" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard label="Cancelled" value={summary?.Cancelled || 0} icon="bi-x-circle" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard label="Pre-bookings" value={summary?.preBookings || 0} icon="bi-bookmark-star" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Upcoming & active trips</h5>
              <Link to="/user/bookings" className="btn btn-sm btn-outline-ink">
                All bookings
              </Link>
            </div>
            {activeBookings.length ? (
              <div className="table-wrap">
                <table className="table-icb">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Car</th>
                      <th>Pickup</th>
                      <th>Return</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBookings.slice(0, 5).map((booking) => (
                      <tr key={booking._id}>
                        <td>
                          <Link to={`/user/bookings/${booking._id}`} className="fw-semibold text-gold">
                            {booking.bookingId}
                          </Link>
                        </td>
                        <td>{vehicleName(booking.car)}</td>
                        <td>{formatDate(booking.pickupDate)}</td>
                        <td>{formatDate(booking.returnDate)}</td>
                        <td>{inr(booking.totalAmount)}</td>
                        <td>
                          <StatusBadge status={booking.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon="bi-calendar-x"
                title="No active bookings"
                message="Your next road trip is one click away."
                action={
                  <Link to="/cars" className="btn btn-sm btn-gold">
                    Browse the fleet
                  </Link>
                }
              />
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Recent booking history</h5>
              <Link to="/user/bookings" className="small text-gold fw-semibold">
                View all
              </Link>
            </div>
            {bookings.length ? (
              <div className="table-wrap">
                <table className="table-icb">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Car</th>
                      <th>Dates</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0, 6).map((booking) => (
                      <tr key={booking._id}>
                        <td>
                          <Link to={`/user/bookings/${booking._id}`} className="fw-semibold">
                            {booking.bookingId}
                          </Link>
                        </td>
                        <td>{vehicleName(booking.car)}</td>
                        <td className="small text-muted">
                          {formatDate(booking.pickupDate)} – {formatDate(booking.returnDate)}
                        </td>
                        <td>{inr(booking.totalAmount)}</td>
                        <td>
                          <StatusBadge status={booking.paymentStatus} />
                        </td>
                        <td>
                          <StatusBadge status={booking.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="bi-clock-history" title="No booking history yet" />
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Upcoming pre-bookings</h5>
              <Link to="/upcoming-cars" className="small text-gold fw-semibold">
                Browse
              </Link>
            </div>
            <div className="panel-body">
              {upcomingPreBookings.length ? (
                upcomingPreBookings.map((item) => (
                  <div className="d-flex gap-3 pb-3 mb-3 border-bottom" key={item._id}>
                    <div className="notice-icon">
                      <i className="bi bi-bookmark-star" />
                    </div>
                    <div className="flex-grow-1">
                      <div className="fw-semibold small">
                        {item.upcomingCar?.brand?.name} {item.upcomingCar?.modelName}
                      </div>
                      <div className="small text-muted">
                        {item.preBookingId} · {formatDate(item.upcomingCar?.expectedLaunchDate)}
                      </div>
                      <div className="mt-1">
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="small text-muted mb-0">No active pre-booking requests.</p>
              )}
              <Link to="/user/pre-bookings" className="btn btn-sm btn-outline-ink w-100 mt-1">
                Manage pre-bookings
              </Link>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Notifications</h5>
              <Link to="/user/notifications" className="small text-gold fw-semibold">
                All
              </Link>
            </div>
            <div className="panel-body">
              {notifications.length ? (
                notifications.slice(0, 4).map((notice) => (
                  <div className={`notice-item ${notice.isRead ? '' : 'unread'}`} key={notice._id}>
                    <div className="notice-icon">
                      <i className="bi bi-bell" />
                    </div>
                    <div>
                      <h6>{notice.title}</h6>
                      <p>{notice.message}</p>
                      <span className="notice-time">{formatDateTime(notice.createdAt)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="small text-muted mb-0">No notifications yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
