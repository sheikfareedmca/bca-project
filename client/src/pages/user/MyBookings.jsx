import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { bookingService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, inr, vehicleName } from '../../utils/format';

const tabs = ['All', 'Pending', 'Approved', 'Confirmed', 'Active', 'Completed', 'Cancelled', 'Rejected'];

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [tab, setTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    bookingService
      .myBookings(tab === 'All' ? {} : { status: tab })
      .then(({ data }) => {
        setBookings(data.bookings || []);
        setSummary(data.summary || null);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking) => {
    const reason = window.prompt(`Cancel booking ${booking.bookingId}? Enter a reason (optional):`, 'Plans changed');
    if (reason === null) return;
    setBusy(booking._id);
    try {
      await bookingService.cancel(booking._id, reason);
      toast.success('Booking cancelled.');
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
          <h2 className="dash-title">My bookings</h2>
          <p className="dash-sub">
            {summary ? `${summary.total} total · ${summary.Active || 0} active · ${inr(summary.revenue)} lifetime value` : 'Loading summary…'}
          </p>
        </div>
        <Link to="/cars" className="btn btn-gold btn-sm">
          <i className="bi bi-plus-lg" /> New booking
        </Link>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            className={`btn btn-sm ${tab === item ? 'btn-ink' : 'btn-outline-ink'}`}
            onClick={() => setTab(item)}
          >
            {item}
            {item !== 'All' && summary ? ` (${summary[item] || 0})` : ''}
          </button>
        ))}
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : bookings.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Car</th>
                  <th>Trip dates</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <Link to={`/user/bookings/${booking._id}`} className="fw-semibold">
                        {booking.bookingId}
                      </Link>
                      <div className="small text-muted">{formatDate(booking.createdAt)}</div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <img src={assetUrl(booking.car?.images?.[0])} alt="" className="table-thumb" />
                        <div>
                          <div className="fw-semibold small">{vehicleName(booking.car)}</div>
                          <div className="small text-muted">{booking.variant?.name || 'Standard'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      {formatDate(booking.pickupDate)}
                      <div className="text-muted">to {formatDate(booking.returnDate)}</div>
                    </td>
                    <td className="fw-semibold">{inr(booking.totalAmount)}</td>
                    <td>
                      <StatusBadge status={booking.paymentStatus} />
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <Link to={`/user/bookings/${booking._id}`} className="btn btn-sm btn-outline-ink" title="View details">
                          <i className="bi bi-eye" />
                        </Link>
                        {['Pending', 'Approved', 'Confirmed'].includes(booking.status) ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-ink text-danger"
                            title="Cancel booking"
                            onClick={() => cancel(booking)}
                            disabled={busy === booking._id}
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
            icon="bi-calendar-x"
            title={`No ${tab === 'All' ? '' : tab.toLowerCase()} bookings`}
            message="Book a car to see it here with live status, payment and receipts."
            action={
              <Link to="/cars" className="btn btn-sm btn-gold">
                Browse cars
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
