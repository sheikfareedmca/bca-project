import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatCard from '../../components/StatCard.jsx';
import ChartBox from '../../components/ChartBox.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { adminService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import ShowroomDashboard from './ShowroomDashboard.jsx';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, inrShort, vehicleName } from '../../utils/format';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const isShowroomOwner = user?.role === 'admin' && Boolean(user?.showroom);

  useEffect(() => {
    if (isShowroomOwner) return;
    adminService
      .dashboard()
      .then(({ data: payload }) => setData(payload))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [isShowroomOwner]);

  // Showroom owners run a dealership, not the rental fleet.
  if (isShowroomOwner) return <ShowroomDashboard />;

  if (loading) return <Spinner label="Loading dashboard" />;
  if (!data) return <div className="panel p-4">Dashboard unavailable.</div>;

  const { stats, charts, recentBookings } = data;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Fleet & booking overview</h2>
          <p className="dash-sub">Live numbers from MongoDB — updated on every booking.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/cars/new" className="btn btn-sm btn-gold">
            <i className="bi bi-plus-lg" /> Add car
          </Link>
          <Link to="/admin/bookings" className="btn btn-sm btn-outline-ink">
            Manage bookings
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Total cars" value={stats.totalCars} icon="bi-car-front-fill" note={`${stats.availableCars} available now`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Booked cars" value={stats.bookedCars} icon="bi-key" note="Currently on rent" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Upcoming cars" value={stats.upcomingCars} icon="bi-stars" note={`${stats.pendingPreBookings} pending requests`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total users" value={stats.totalUsers} icon="bi-people" note="Registered customers" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total bookings" value={stats.totalBookings} icon="bi-journal-check" note={`${stats.bookingsToday} today`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Pending approvals" value={stats.pendingBookings} icon="bi-hourglass-split" note="Awaiting admin action" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Pre-bookings" value={stats.preBookingRequests} icon="bi-bookmark-star" note="All active requests" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total revenue" value={inrShort(stats.totalRevenue)} icon="bi-currency-rupee" note="Payments marked paid" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Revenue trend</h5>
              <span className="small text-muted">Last 6 months · paid payments</span>
            </div>
            <div className="panel-body">
              <ChartBox
                labels={charts.revenueSeries.map((item) => item.label)}
                datasets={[{ label: 'Revenue (₹)', data: charts.revenueSeries.map((item) => item.revenue) }]}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Bookings · last 7 days</h5>
              <Link to="/admin/reports" className="small text-gold fw-semibold">
                Full reports
              </Link>
            </div>
            <div className="panel-body">
              <ChartBox
                type="bar"
                labels={charts.bookingsTrend.map((item) => item.label)}
                datasets={[{ label: 'Bookings', data: charts.bookingsTrend.map((item) => item.bookings) }]}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Booking status split</h5>
            </div>
            <div className="panel-body">
              {charts.statusDistribution.length ? (
                <ChartBox
                  type="doughnut"
                  height={240}
                  labels={charts.statusDistribution.map((item) => item.label)}
                  datasets={[{ label: 'Bookings', data: charts.statusDistribution.map((item) => item.value) }]}
                />
              ) : (
                <p className="small text-muted mb-0">No bookings yet.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Popular cars</h5>
            </div>
            <div className="panel-body">
              {charts.popularCars.length ? (
                charts.popularCars.map((car, index) => (
                  <div className="d-flex justify-content-between align-items-center py-2 border-bottom" key={car.name}>
                    <div className="d-flex gap-2 align-items-center">
                      <span className="badge-soft primary">{index + 1}</span>
                      <span className="small fw-semibold">{car.name}</span>
                    </div>
                    <span className="small text-muted">{car.bookings} trips</span>
                  </div>
                ))
              ) : (
                <p className="small text-muted mb-0">Booking data will appear here.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel mt-4">
        <div className="panel-head">
          <h5>Recent bookings</h5>
          <Link to="/admin/bookings" className="btn btn-sm btn-outline-ink">
            View all
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table-icb">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Car</th>
                <th>Pickup</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((booking) => (
                <tr key={booking._id}>
                  <td className="fw-semibold">{booking.bookingId}</td>
                  <td>
                    <div className="small">{booking.customerName}</div>
                    <div className="small text-muted">{booking.user?.email}</div>
                  </td>
                  <td className="small">{vehicleName(booking.car)}</td>
                  <td className="small">{formatDate(booking.pickupDate)}</td>
                  <td className="small">{inr(booking.totalAmount)}</td>
                  <td>
                    <StatusBadge status={booking.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
