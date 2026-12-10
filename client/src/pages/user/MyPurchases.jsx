import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { carOrderService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, inr, vehicleName } from '../../utils/format';

const statuses = ['', 'Pending', 'Confirmed', 'Allocated', 'Delivered', 'Cancelled'];

export default function MyPurchases() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    carOrderService
      .mine(status ? { status } : {})
      .then(({ data }) => {
        setOrders(data.orders || []);
        setSummary(data.summary || null);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (order) => {
    const reason = window.prompt(`Cancel order ${order.orderId}? Enter a reason (optional):`, 'Changed my mind');
    if (reason === null) return;
    setBusy(order._id);
    try {
      await carOrderService.cancel(order._id, reason);
      toast.success('Order cancelled.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="dash-title">My new car orders</h2>
          <p className="dash-sub">
            {summary
              ? `${summary.total} orders · ${summary.Pending || 0} awaiting confirmation · ${inr(summary.value)} total on-road value`
              : 'Loading your purchases…'}
          </p>
        </div>
        <Link to="/buy" className="btn btn-gold btn-sm">
          <i className="bi bi-bag-plus" /> Buy another car
        </Link>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {statuses.map((item) => (
          <button
            key={item || 'all'}
            type="button"
            className={`btn btn-sm ${status === item ? 'btn-ink' : 'btn-outline-ink'}`}
            onClick={() => setStatus(item)}
          >
            {item || 'All'}
            {item && summary ? ` (${summary[item] || 0})` : ''}
          </button>
        ))}
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : orders.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Car</th>
                  <th>Configuration</th>
                  <th>On-road price</th>
                  <th>Booking amount</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <div className="fw-semibold small">{order.orderId}</div>
                      <div className="small text-muted">{formatDate(order.createdAt)}</div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <img src={assetUrl(order.car?.images?.[0])} alt="" className="table-thumb" />
                        <div>
                          <div className="fw-semibold small">{vehicleName(order.car)}</div>
                          <div className="small text-muted">{order.variant?.name || 'Base model'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      {order.colour}
                      <div className="text-muted">
                        {order.deliveryCity}, {order.deliveryState}
                      </div>
                    </td>
                    <td className="fw-semibold small">{inr(order.onRoadPrice)}</td>
                    <td className="small">
                      {inr(order.bookingAmount)}
                      <div className="text-muted">
                        <StatusBadge status={order.paymentStatus} />
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={order.status} />
                      {order.expectedDeliveryDate ? (
                        <div className="small text-muted mt-1">By {formatDate(order.expectedDeliveryDate)}</div>
                      ) : null}
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        {order.car?.brand?.officialWebsite ? (
                          <a
                            href={order.car.brand.officialWebsite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-ink"
                            title="Official showroom"
                          >
                            <i className="bi bi-shop" />
                          </a>
                        ) : null}
                        {['Pending', 'Confirmed'].includes(order.status) ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-ink text-danger"
                            title="Cancel order"
                            onClick={() => cancel(order)}
                            disabled={busy === order._id}
                          >
                            <i className="bi bi-x-lg" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="bi-bag-x"
            title="No new car orders yet"
            message="Pick a brand-new car, choose your colour and state, and reserve it with a booking amount at your nearest showroom."
            action={
              <Link to="/buy" className="btn btn-sm btn-gold">
                Browse new cars
              </Link>
            }
          />
        )}
      </div>

      <div className="panel mt-4 p-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-8">
            <h3 className="h6 fw-bold mb-1">Prefer to visit a showroom?</h3>
            <p className="small text-muted mb-0">
              Every brand page links to the manufacturer&apos;s official showroom locator, where you can book a test drive
              or check current offers in your city.
            </p>
          </div>
          <div className="col-md-4 text-md-end">
            <Link to="/showrooms" className="btn btn-outline-ink">
              <i className="bi bi-shop" /> Official showrooms
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
