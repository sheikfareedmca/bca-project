import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import StatCard from '../../components/StatCard.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { paymentService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, inrShort } from '../../utils/format';

export default function ManagePayments() {
  const [payments, setPayments] = useState([]);
  const [totals, setTotals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', method: '', q: '' });

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    paymentService
      .list(params)
      .then(({ data }) => {
        setPayments(data.payments || []);
        setTotals(data.totals || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const setStatus = async (payment, status) => {
    if (status === 'Refunded' && !window.confirm(`Refund ${inr(payment.amount)} for ${payment.paymentId}?`)) return;
    try {
      await paymentService.updateStatus(payment._id, { status });
      toast.success(`Payment marked ${status.toLowerCase()}.`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const paidTotal = totals.find((item) => item._id === 'Paid')?.total || 0;
  const pendingTotal = totals.find((item) => item._id === 'Pending')?.total || 0;
  const refundedTotal = totals.find((item) => item._id === 'Refunded')?.total || 0;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Payments & transactions</h2>
          <p className="dash-sub">Cash, UPI and gateway payments recorded against bookings.</p>
        </div>
        <div className="d-flex gap-2">
          <input className="form-control form-control-sm" placeholder="Payment ID or transaction" style={{ width: 210 }} value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} />
          <select className="form-select form-select-sm" style={{ width: 140 }} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="">All statuses</option>
            <option>Paid</option>
            <option>Pending</option>
            <option>Failed</option>
            <option>Refunded</option>
          </select>
          <select className="form-select form-select-sm" style={{ width: 165 }} value={filters.method} onChange={(event) => setFilters({ ...filters, method: event.target.value })}>
            <option value="">All methods</option>
            <option>Cash on Pickup</option>
            <option>Cash on Return</option>
            <option>UPI</option>
            <option>Online (Razorpay)</option>
          </select>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Collected" value={inrShort(paidTotal)} icon="bi-check2-circle" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Pending" value={inrShort(pendingTotal)} icon="bi-hourglass-split" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Refunded" value={inrShort(refundedTotal)} icon="bi-arrow-counterclockwise" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Transactions" value={payments.length} icon="bi-receipt" />
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : payments.length ? (
          <div className="table-wrap">
            <table className="table-icb">
              <thead>
                <tr>
                  <th>Payment</th>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="small fw-semibold">
                      {payment.paymentId}
                      <div className="small text-muted">{payment.transactionId || '—'}</div>
                    </td>
                    <td className="small">{payment.booking?.bookingId || '—'}</td>
                    <td className="small">
                      {payment.user?.name}
                      <div className="text-muted">{payment.user?.mobile}</div>
                    </td>
                    <td className="small">{payment.method}</td>
                    <td className="small fw-semibold">{inr(payment.amount)}</td>
                    <td className="small text-muted">{formatDate(payment.paymentDate)}</td>
                    <td>
                      <StatusBadge status={payment.status} />
                    </td>
                    <td className="text-end">
                      {payment.status === 'Pending' ? (
                        <div className="d-flex gap-1 justify-content-end">
                          <button type="button" className="btn btn-sm btn-gold" onClick={() => setStatus(payment, 'Paid')}>
                            Mark paid
                          </button>
                          <button type="button" className="btn btn-sm btn-outline-ink text-danger" onClick={() => setStatus(payment, 'Failed')}>
                            Fail
                          </button>
                        </div>
                      ) : null}
                      {payment.status === 'Paid' ? (
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => setStatus(payment, 'Refunded')}>
                          Refund
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="bi-credit-card" title="No payments found" message="Payments appear here when customers pay for bookings." />
        )}
      </div>
    </div>
  );
}
