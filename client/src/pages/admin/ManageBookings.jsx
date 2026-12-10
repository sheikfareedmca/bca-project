import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { bookingService, paymentService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, formatDateTime, inr, vehicleName } from '../../utils/format';

const statuses = ['', 'Pending', 'Approved', 'Confirmed', 'Active', 'Completed', 'Cancelled', 'Rejected'];
const paymentStatuses = ['', 'Unpaid', 'Pending', 'Paid', 'Refunded', 'Failed'];

const nextActions = {
  Pending: [
    { status: 'Approved', label: 'Approve', className: 'btn-gold' },
    { status: 'Rejected', label: 'Reject', className: 'btn-outline-ink text-danger' },
  ],
  Approved: [
    { status: 'Confirmed', label: 'Confirm', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
  Confirmed: [
    { status: 'Active', label: 'Mark active', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
  Active: [
    { status: 'Completed', label: 'Complete', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
};

export default function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ status: '', paymentStatus: '', q: '', from: '', to: '' });
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 12 };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    bookingService
      .list(params)
      .then(({ data }) => {
        setBookings(data.bookings || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const { data } = await bookingService.get(id);
      setDetail(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (booking, status, adminNote) => {
    let note = adminNote;
    if (status === 'Rejected' && note === undefined) {
      note = window.prompt('Reason for rejection:', 'Documents incomplete');
      if (note === null) return;
    }
    if (['Cancelled', 'Rejected'].includes(status) && !window.confirm(`Set booking ${booking.bookingId} to ${status}?`)) return;
    try {
      await bookingService.updateStatus(booking._id, { status, adminNote: note });
      toast.success(`Booking ${status.toLowerCase()}.`);
      load();
      if (detail) openDetail(detail.booking._id);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const confirmPayment = async (payment) => {
    try {
      await paymentService.updateStatus(payment._id, { status: 'Paid' });
      toast.success('Payment marked as received.');
      if (detail) openDetail(detail.booking._id);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (booking) => {
    if (!window.confirm(`Delete closed booking ${booking.bookingId}? This removes its payment records too.`)) return;
    try {
      await bookingService.remove(booking._id);
      toast.success('Booking deleted.');
      setDetail(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Bookings</h2>
          <p className="dash-sub">{total} bookings match this filter · approvals update customer notifications</p>
        </div>
      </div>

      <div className="panel mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-3">
            <input className="form-control form-control-sm" placeholder="Booking ID, name, mobile" value={filters.q} onChange={(event) => { setFilters({ ...filters, q: event.target.value }); setPage(1); }} />
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.status} onChange={(event) => { setFilters({ ...filters, status: event.target.value }); setPage(1); }}>
              {statuses.map((item) => (
                <option key={item || 'all'} value={item}>
                  {item || 'All statuses'}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filters.paymentStatus} onChange={(event) => { setFilters({ ...filters, paymentStatus: event.target.value }); setPage(1); }}>
              {paymentStatuses.map((item) => (
                <option key={item || 'all'} value={item}>
                  {item || 'Any payment'}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <input type="date" className="form-control form-control-sm" value={filters.from} onChange={(event) => { setFilters({ ...filters, from: event.target.value }); setPage(1); }} />
          </div>
          <div className="col-md-2">
            <input type="date" className="form-control form-control-sm" value={filters.to} onChange={(event) => { setFilters({ ...filters, to: event.target.value }); setPage(1); }} />
          </div>
          <div className="col-md-1">
            <button type="button" className="btn btn-sm btn-outline-ink w-100" onClick={() => { setFilters({ status: '', paymentStatus: '', q: '', from: '', to: '' }); setPage(1); }}>
              <i className="bi bi-arrow-counterclockwise" />
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : bookings.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Customer</th>
                    <th>Car</th>
                    <th>Dates</th>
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
                        <button type="button" className="btn p-0 border-0 bg-transparent fw-semibold small text-gold" onClick={() => openDetail(booking._id)}>
                          {booking.bookingId}
                        </button>
                        <div className="small text-muted">{formatDate(booking.createdAt)}</div>
                      </td>
                      <td>
                        <div className="small">{booking.customerName}</div>
                        <div className="small text-muted">{booking.mobile}</div>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img src={assetUrl(booking.car?.images?.[0])} alt="" className="table-thumb" />
                          <div className="small">{vehicleName(booking.car)}</div>
                        </div>
                      </td>
                      <td className="small">
                        {formatDate(booking.pickupDate)}
                        <div className="text-muted">{formatDate(booking.returnDate)}</div>
                      </td>
                      <td className="small fw-semibold">{inr(booking.totalAmount)}</td>
                      <td>
                        <StatusBadge status={booking.paymentStatus} />
                      </td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openDetail(booking._id)} title="View">
                            <i className="bi bi-eye" />
                          </button>
                          {nextActions[booking.status]?.slice(0, 1).map((action) => (
                            <button key={action.status} type="button" className={`btn btn-sm ${action.className}`} onClick={() => changeStatus(booking, action.status)}>
                              {action.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-3">
              <Pagination page={page} pages={pages} onChange={setPage} />
            </div>
          </>
        ) : (
          <EmptyState icon="bi-journal-x" title="No bookings in this filter" message="Try clearing the filters or check back after customers book." />
        )}
      </div>

      <Modal open={Boolean(detail) || detailLoading} onClose={() => setDetail(null)} wide title={detail ? `Booking ${detail.booking.bookingId}` : 'Loading booking'}>
        {detailLoading && !detail ? <TableSkeleton rows={4} /> : null}
        {detail ? (
          <>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <StatusBadge status={detail.booking.status} />
              <StatusBadge status={detail.booking.paymentStatus} />
              <span className="badge-soft secondary">{detail.booking.rentalDays} day(s)</span>
              <button type="button" className="btn btn-sm btn-outline-ink ms-auto" onClick={() => window.open(bookingService.receiptUrl(detail.booking._id), '_blank', 'noopener')}>
                <i className="bi bi-printer" /> Receipt
              </button>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Customer</span>
                  <strong>{detail.booking.customerName}</strong>
                  <div className="small text-muted mt-1">
                    {detail.booking.mobile} · {detail.booking.user?.email}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Car</span>
                  <strong>{vehicleName(detail.booking.car)}</strong>
                  <div className="small text-muted mt-1">{detail.booking.variant?.name || 'Standard'}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Pickup</span>
                  <strong>
                    {formatDate(detail.booking.pickupDate)} · {detail.booking.pickupTime}
                  </strong>
                  <div className="small text-muted mt-1">{detail.booking.pickupLocation}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Return</span>
                  <strong>{formatDate(detail.booking.returnDate)}</strong>
                  <div className="small text-muted mt-1">{detail.booking.dropLocation}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Driving licence</span>
                  <strong>{detail.booking.drivingLicence}</strong>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Created</span>
                  <strong>{formatDateTime(detail.booking.createdAt)}</strong>
                </div>
              </div>
            </div>

            <div className="divider-gold" />

            <div className="row g-3">
              <div className="col-md-6">
                <div className="price-line">
                  <span>Rental charges</span>
                  <span>{inr(detail.booking.rentalCharges)}</span>
                </div>
                <div className="price-line">
                  <span>Additional charges</span>
                  <span>{inr(detail.booking.additionalCharges)}</span>
                </div>
                <div className="price-line">
                  <span>Security deposit</span>
                  <span>{inr(detail.booking.securityDeposit)}</span>
                </div>
                <div className="price-line total">
                  <span>Total</span>
                  <span className="amount">{inr(detail.booking.totalAmount)}</span>
                </div>
              </div>
              <div className="col-md-6">
                <div className="mini-label mb-2">Payments</div>
                {detail.payments.length ? (
                  detail.payments.map((payment) => (
                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom" key={payment._id}>
                      <div>
                        <div className="small fw-semibold">{payment.method}</div>
                        <div className="small text-muted">
                          {payment.paymentId} · {formatDate(payment.paymentDate)}
                        </div>
                      </div>
                      <div className="text-end">
                        <div className="small fw-semibold">{inr(payment.amount)}</div>
                        <StatusBadge status={payment.status} />
                        {payment.status === 'Pending' ? (
                          <button type="button" className="btn btn-sm btn-gold mt-1" onClick={() => confirmPayment(payment)}>
                            Confirm
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="small text-muted mb-0">No payments recorded.</p>
                )}
              </div>
            </div>

            {detail.booking.adminNote ? <div className="alert alert-secondary mt-3 small mb-0">Admin note: {detail.booking.adminNote}</div> : null}

            <div className="divider-gold" />
            <div className="d-flex flex-wrap gap-2">
              {(nextActions[detail.booking.status] || []).map((action) => (
                <button
                  key={action.status}
                  type="button"
                  className={`btn btn-sm ${action.className}`}
                  onClick={() => changeStatus(detail.booking, action.status)}
                >
                  {action.label}
                </button>
              ))}
              {['Cancelled', 'Rejected', 'Completed'].includes(detail.booking.status) ? (
                <button type="button" className="btn btn-sm btn-outline-ink text-danger ms-auto" onClick={() => remove(detail.booking)}>
                  <i className="bi bi-trash" /> Delete record
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
