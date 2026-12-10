import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { carOrderService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { assetUrl, formatDate, formatDateTime, inr, toInputDate, vehicleName } from '../../utils/format';

const statuses = ['', 'Pending', 'Confirmed', 'Allocated', 'Delivered', 'Cancelled'];

const nextActions = {
  Pending: [
    { status: 'Confirmed', label: 'Confirm order', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
  Confirmed: [
    { status: 'Allocated', label: 'Mark allocated', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
  Allocated: [
    { status: 'Delivered', label: 'Mark delivered', className: 'btn-gold' },
    { status: 'Cancelled', label: 'Cancel', className: 'btn-outline-ink text-danger' },
  ],
};

export default function ManageCarOrders() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ status: '', q: '' });
  const [detail, setDetail] = useState(null);
  const [note, setNote] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 10 };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    carOrderService
      .list(params)
      .then(({ data }) => {
        setOrders(data.orders || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
        setSummary(data.summary || null);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = (order) => {
    setDetail(order);
    setNote(order.adminNote || '');
    setDeliveryDate(toInputDate(order.expectedDeliveryDate));
  };

  const changeStatus = async (order, status) => {
    if (['Cancelled'].includes(status) && !window.confirm(`Cancel order ${order.orderId}?`)) return;
    setBusy(true);
    try {
      const { data } = await carOrderService.updateStatus(order._id, {
        status,
        adminNote: note || undefined,
        expectedDeliveryDate: deliveryDate || undefined,
      });
      toast.success(`Order ${status.toLowerCase()}.`);
      setDetail(data.order);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">New car orders</h2>
          <p className="dash-sub">
            {total} orders · {summary ? `${summary.Pending || 0} pending · ${inr(summary.value)} on-road value` : 'Loading…'}
          </p>
        </div>
      </div>

      <div className="panel mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-5">
            <input
              className="form-control form-control-sm"
              placeholder="Order ID, customer, mobile, city"
              value={filters.q}
              onChange={(event) => {
                setFilters({ ...filters, q: event.target.value });
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={filters.status}
              onChange={(event) => {
                setFilters({ ...filters, status: event.target.value });
                setPage(1);
              }}
            >
              {statuses.map((item) => (
                <option key={item || 'all'} value={item}>
                  {item || 'All statuses'}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-ink w-100"
              onClick={() => {
                setFilters({ status: '', q: '' });
                setPage(1);
              }}
            >
              <i className="bi bi-arrow-counterclockwise" /> Reset
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : orders.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Car</th>
                    <th>Delivery</th>
                    <th>Showroom</th>
                    <th>On-road</th>
                    <th>Booking</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <button
                          type="button"
                          className="btn p-0 border-0 bg-transparent fw-semibold small text-gold"
                          onClick={() => openDetail(order)}
                        >
                          {order.orderId}
                        </button>
                        <div className="small text-muted">{formatDate(order.createdAt)}</div>
                      </td>
                      <td>
                        <div className="small">{order.customerName}</div>
                        <div className="small text-muted">{order.mobile}</div>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img src={assetUrl(order.car?.images?.[0])} alt="" className="table-thumb" />
                          <div>
                            <div className="small">{vehicleName(order.car)}</div>
                            <div className="small text-muted">
                              {order.colour} · {order.variant?.name || 'Base'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="small">
                        {order.deliveryCity}
                        <div className="text-muted">{order.deliveryState}</div>
                      </td>
                      <td className="small">
                        {order.showroom ? (
                          <>
                            {order.showroom.name}
                            <div className="text-muted">{order.showroom.city}</div>
                          </>
                        ) : (
                          <span className="text-muted">Unassigned</span>
                        )}
                      </td>
                      <td className="small fw-semibold">{inr(order.onRoadPrice)}</td>
                      <td className="small">
                        {inr(order.bookingAmount)}
                        <div className="mt-1">
                          <StatusBadge status={order.paymentStatus} />
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="text-end">
                        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openDetail(order)} title="View order">
                          <i className="bi bi-eye" />
                        </button>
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
          <EmptyState icon="bi-bag-x" title="No new car orders in this filter" message="Orders placed from the buy-a-car pages appear here." />
        )}
      </div>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} wide title={detail ? `Order ${detail.orderId}` : 'Order'}>
        {detail ? (
          <>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.paymentStatus} />
              <span className="badge-soft secondary">{detail.colour}</span>
              <span className="badge-soft secondary">{detail.variant?.name || 'Base model'}</span>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Customer</span>
                  <strong>{detail.customerName}</strong>
                  <div className="small text-muted mt-1">
                    {detail.mobile} · {detail.email}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Car</span>
                  <strong>{vehicleName(detail.car)}</strong>
                  <div className="small text-muted mt-1">{detail.car?.bodyType}</div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Delivery</span>
                  <strong>
                    {detail.deliveryCity}, {detail.deliveryState}
                  </strong>
                  <div className="small text-muted mt-1">
                    {detail.expectedDeliveryDate ? `Expected by ${formatDate(detail.expectedDeliveryDate)}` : 'Delivery date not set'}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Showroom</span>
                  <strong>{detail.showroom?.name || 'Auto-assigned at confirmation'}</strong>
                  <div className="small text-muted mt-1">
                    {detail.showroom ? `${detail.showroom.city}, ${detail.showroom.state}${detail.showroom.phone ? ` · ${detail.showroom.phone}` : ''}` : 'No partner showroom in this state'}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="spec-item">
                  <span>Placed</span>
                  <strong>{formatDateTime(detail.createdAt)}</strong>
                  <div className="small text-muted mt-1">{detail.confirmedAt ? `Confirmed ${formatDate(detail.confirmedAt)}` : 'Awaiting confirmation'}</div>
                </div>
              </div>
            </div>

            <div className="divider-gold" />

            <div className="row g-3">
              <div className="col-md-6">
                <div className="price-line">
                  <span>Ex-showroom</span>
                  <span>{inr(detail.exShowroomPrice)}</span>
                </div>
                <div className="price-line">
                  <span>RTO / registration</span>
                  <span>{inr(detail.registrationCharges)}</span>
                </div>
                <div className="price-line">
                  <span>Insurance</span>
                  <span>{inr(detail.insuranceCharges)}</span>
                </div>
                <div className="price-line">
                  <span>Accessories</span>
                  <span>{inr(detail.accessoriesCharges)}</span>
                </div>
                <div className="price-line">
                  <span>Handling & logistics</span>
                  <span>{inr(detail.handlingCharges)}</span>
                </div>
                <div className="price-line total">
                  <span>On-road price</span>
                  <span className="amount">{inr(detail.onRoadPrice)}</span>
                </div>
                <div className="small text-muted mt-2">Booking amount: {inr(detail.bookingAmount)}</div>
              </div>

              <div className="col-md-6">
                <label className="form-label">Internal note</label>
                <textarea className="form-control" rows="3" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Stock status, RTO paperwork, delivery slot…" />
                <label className="form-label mt-3">Expected delivery date</label>
                <input type="date" className="form-control" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} />
                {detail.car?.brand?.officialWebsite ? (
                  <a
                    href={detail.car.brand.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="small d-inline-flex align-items-center gap-1 mt-3"
                  >
                    <i className="bi bi-box-arrow-up-right" /> {detail.car.brand.name} official showroom
                  </a>
                ) : null}
              </div>
            </div>

            {detail.adminNote ? <div className="alert alert-secondary mt-3 small mb-0">Note: {detail.adminNote}</div> : null}

            <div className="divider-gold" />
            <div className="d-flex flex-wrap gap-2">
              {(nextActions[detail.status] || []).map((action) => (
                <button
                  key={action.status}
                  type="button"
                  className={`btn btn-sm ${action.className}`}
                  onClick={() => changeStatus(detail, action.status)}
                  disabled={busy}
                >
                  {action.label}
                </button>
              ))}
              {!nextActions[detail.status] ? <span className="small text-muted">This order is closed.</span> : null}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
