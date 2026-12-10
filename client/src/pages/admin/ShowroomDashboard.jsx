import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { showroomService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, inrShort, vehicleName } from '../../utils/format';

export default function ShowroomDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    showroomService
      .mine()
      .then(({ data: payload }) => setData(payload))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading showroom" />;

  if (!data) {
    return (
      <div className="panel p-4">
        <h5 className="fw-bold mb-2">No showroom linked yet</h5>
        <p className="small text-muted mb-0">{error || 'Ask the super admin to link this admin account to your dealership.'}</p>
      </div>
    );
  }

  const { showroom, summary, recentOrders = [] } = data;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
        <div>
          <h2 className="dash-title">Showroom dashboard</h2>
          <p className="dash-sub mb-0">
            {showroom.name} · {showroom.brand?.name} · {showroom.city}, {showroom.state}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/admin/orders" className="btn btn-sm btn-gold">
            <i className="bi bi-bag-check" /> Sales orders
          </Link>
          <Link to="/admin/showroom" className="btn btn-sm btn-outline-ink">
            <i className="bi bi-shop" /> Showroom profile
          </Link>
        </div>
      </div>

      {!showroom.isActive ? (
        <div className="alert alert-warning small">
          <i className="bi bi-exclamation-triangle me-2" />
          This showroom is inactive, so customers cannot choose it on the buy page. Contact the super admin to reactivate it.
        </div>
      ) : null}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="New orders" value={summary.Pending} icon="bi-inbox" note={`${summary.total} orders in total`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Confirmed" value={summary.Confirmed} icon="bi-check2-circle" note="Awaiting allocation" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Allocated" value={summary.Allocated} icon="bi-truck" note="Ready for delivery" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Delivered" value={summary.Delivered} icon="bi-key" note={`${inrShort(summary.deliveredValue)} delivered value`} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="On-road value" value={inrShort(summary.onRoadValue)} icon="bi-currency-rupee" note="Excludes cancelled orders" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Booking amount" value={inrShort(summary.bookingValue)} icon="bi-wallet2" note="To collect at confirmation" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Cancelled" value={summary.Cancelled} icon="bi-x-circle" note="Not counted in value" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Verified dealer" value={showroom.isVerified ? 'Yes' : 'No'} icon="bi-patch-check" note={showroom.isVerified ? 'Listed on the public directory' : 'Pending verification'} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h5>Latest orders for your showroom</h5>
          <Link to="/admin/orders" className="btn btn-sm btn-outline-ink">
            View all
          </Link>
        </div>

        {recentOrders.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Car</th>
                  <th>Delivery</th>
                  <th>On-road</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <div className="fw-semibold small">{order.orderId}</div>
                      <div className="small text-muted">{formatDate(order.createdAt)}</div>
                    </td>
                    <td className="small">
                      {order.customerName}
                      <div className="text-muted">{order.mobile}</div>
                    </td>
                    <td className="small">
                      {vehicleName(order.car)}
                      <div className="text-muted">{order.colour}</div>
                    </td>
                    <td className="small">
                      {order.deliveryCity}
                      <div className="text-muted">{order.deliveryState}</div>
                    </td>
                    <td className="small fw-semibold">{inr(order.onRoadPrice)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="bi-bag"
            title="No orders yet"
            message="Orders placed for your brand in your state are routed to this showroom automatically."
          />
        )}
      </div>
    </div>
  );
}
