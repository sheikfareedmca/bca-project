import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatCard from '../../components/StatCard.jsx';
import ChartBox from '../../components/ChartBox.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDateTime, inr, inrShort } from '../../utils/format';

export default function SuperAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    superAdminService
      .dashboard()
      .then(({ data: payload }) => setData(payload))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading super admin dashboard" />;
  if (!data) return <div className="panel p-4">Dashboard unavailable.</div>;

  const { stats, charts, recentActivities } = data;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">System overview</h2>
          <p className="dash-sub">Everything in the platform — users, admins, fleet, bookings, money and activity.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/superadmin/reports" className="btn btn-sm btn-gold">
            <i className="bi bi-graph-up-arrow" /> Analytics
          </Link>
          <Link to="/superadmin/admins" className="btn btn-sm btn-outline-ink">
            Manage admins
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Total users" value={stats.totalUsers} icon="bi-people" note={`${stats.newUsersThisMonth} joined this month`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total admins" value={stats.totalAdmins} icon="bi-person-badge" note="Active admin accounts" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Cars" value={stats.totalCars} icon="bi-car-front-fill" note={`${stats.availableCars} available`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Upcoming cars" value={stats.upcomingCars} icon="bi-stars" note={`${stats.totalPreBookings} pre-bookings`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Bookings" value={stats.totalBookings} icon="bi-journal-check" note={`${stats.pendingBookings} pending`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Pending approvals" value={stats.pendingApprovals} icon="bi-hourglass-split" note="Bookings + pre-bookings" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Total revenue" value={inrShort(stats.totalRevenue)} icon="bi-currency-rupee" note="All paid payments" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="This month" value={inrShort(stats.monthlyRevenue)} icon="bi-calendar-month" note="Revenue collected" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Revenue by month</h5>
              <span className="small text-muted">Paid transactions</span>
            </div>
            <div className="panel-body">
              <ChartBox
                labels={charts.revenueSeries.map((item) => item.label)}
                datasets={[{ label: 'Revenue (₹)', data: charts.revenueSeries.map((item) => item.revenue) }]}
              />
            </div>
          </div>

          <div className="row g-4">
            <div className="col-md-6">
              <div className="panel">
                <div className="panel-head">
                  <h5>Booking statuses</h5>
                </div>
                <div className="panel-body">
                  <ChartBox
                    type="doughnut"
                    height={230}
                    labels={charts.bookingsByStatus.map((item) => item.label)}
                    datasets={[{ label: 'Bookings', data: charts.bookingsByStatus.map((item) => item.value) }]}
                  />
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="panel">
                <div className="panel-head">
                  <h5>Revenue by method</h5>
                </div>
                <div className="panel-body">
                  <ChartBox
                    type="doughnut"
                    height={230}
                    labels={charts.revenueByMethod.map((item) => item.label)}
                    datasets={[{ label: 'Revenue', data: charts.revenueByMethod.map((item) => item.value) }]}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Admin performance</h5>
            </div>
            <div className="panel-body">
              {charts.bookingsByAdmin.length ? (
                charts.bookingsByAdmin.map((admin) => (
                  <div className="d-flex justify-content-between align-items-center py-2 border-bottom" key={admin.adminId || admin.name}>
                    <div>
                      <div className="small fw-semibold">{admin.name}</div>
                      <div className="small text-muted">{admin.approvals} approvals</div>
                    </div>
                    <span className="small fw-semibold">{inrShort(admin.revenue)}</span>
                  </div>
                ))
              ) : (
                <p className="small text-muted mb-0">No approvals recorded yet.</p>
              )}
            </div>
          </div>

          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Popular brands</h5>
            </div>
            <div className="panel-body">
              <ChartBox
                type="bar"
                height={200}
                hideLegend
                labels={charts.topBrands.map((brand) => brand.name)}
                datasets={[{ label: 'Bookings', data: charts.topBrands.map((brand) => brand.bookings) }]}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>System activity</h5>
              <Link to="/superadmin/activity-logs" className="small text-gold fw-semibold">
                All logs
              </Link>
            </div>
            <div className="panel-body">
              {recentActivities.length ? (
                recentActivities.slice(0, 6).map((log) => (
                  <div className="d-flex gap-2 py-2 border-bottom" key={log._id}>
                    <i className="bi bi-dot text-gold" />
                    <div>
                      <div className="small">{log.description || log.action}</div>
                      <div className="small text-muted">
                        {log.actorName} · {formatDateTime(log.createdAt)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="small text-muted mb-0">No activity logged yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel mt-4">
        <div className="panel-head">
          <h5>Revenue by payment method</h5>
          <span className="small text-muted">{inr(stats.totalRevenue)} collected overall</span>
        </div>
        <div className="table-wrap">
          <table className="table-icb">
            <thead>
              <tr>
                <th>Method</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {charts.revenueByMethod.map((item) => (
                <tr key={item.label}>
                  <td className="small">{item.label}</td>
                  <td className="small fw-semibold">{inr(item.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
