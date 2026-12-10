import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import Modal from '../../components/Modal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { adminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, initials, vehicleName } from '../../utils/format';

export default function ManageCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 12 };
    if (search) params.q = search;
    if (status) params.status = status;
    adminService
      .customers(params)
      .then(({ data }) => {
        setCustomers(data.customers || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = async (customer) => {
    try {
      const { data } = await adminService.customer(customer._id);
      setDetail(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const setActive = async (customer, changes) => {
    try {
      await adminService.updateCustomerStatus(customer._id, changes);
      toast.success('Customer status updated.');
      load();
      if (detail) openDetail(detail.customer);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Customers</h2>
          <p className="dash-sub">{total} registered users · deactivated users cannot sign in</p>
        </div>
        <div className="d-flex gap-2">
          <input className="form-control form-control-sm" placeholder="Name, email, mobile, city" style={{ width: 230 }} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          <select className="form-select form-select-sm" style={{ width: 140 }} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All customers</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : customers.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Location</th>
                    <th>Bookings</th>
                    <th>Spend</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer._id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="nav-avatar">{initials(customer.name)}</span>
                          <div>
                            <div className="fw-semibold small">{customer.name}</div>
                            <div className="small text-muted">Joined {formatDate(customer.createdAt)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="small">
                        {customer.email}
                        <div className="text-muted">{customer.mobile}</div>
                      </td>
                      <td className="small">
                        {customer.city || '—'}
                        <div className="text-muted">{customer.state || '—'}</div>
                      </td>
                      <td className="small">{customer.totalBookings}</td>
                      <td className="small fw-semibold">{inr(customer.totalSpend)}</td>
                      <td>
                        <span className={`badge-soft ${customer.isBlocked ? 'danger' : customer.isActive ? 'success' : 'secondary'}`}>
                          {customer.isBlocked ? 'Blocked' : customer.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => openDetail(customer)} title="View customer">
                            <i className="bi bi-eye" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-ink"
                            title={customer.isActive ? 'Deactivate' : 'Activate'}
                            onClick={() => setActive(customer, { isActive: !customer.isActive, isBlocked: false })}
                          >
                            <i className={`bi ${customer.isActive ? 'bi-person-dash' : 'bi-person-check'}`} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm btn-outline-ink ${customer.isBlocked ? '' : 'text-danger'}`}
                            title={customer.isBlocked ? 'Unblock' : 'Block'}
                            onClick={() => setActive(customer, { isBlocked: !customer.isBlocked, isActive: customer.isBlocked })}
                          >
                            <i className={`bi ${customer.isBlocked ? 'bi-unlock' : 'bi-slash-circle'}`} />
                          </button>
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
          <EmptyState icon="bi-people" title="No customers found" message="Customers appear here after they register on the public site." />
        )}
      </div>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} wide title={detail ? detail.customer.name : 'Customer'}>
        {detail ? (
          <>
            <div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
              <div>
                <div className="small text-muted">{detail.customer.email}</div>
                <div className="small">{detail.customer.mobile}</div>
                <div className="small text-muted mt-1">
                  {detail.customer.address}, {detail.customer.city}, {detail.customer.state}
                </div>
                <div className="small text-muted">Licence: {detail.customer.drivingLicence || 'Not provided'}</div>
              </div>
              <div className="text-end">
                <div className="mini-label">Bookings</div>
                <div className="h5 fw-bold mb-0">{detail.totals.bookings}</div>
                <div className="small text-muted">{inr(detail.totals.spend)} lifetime</div>
                <div className="small text-muted">{detail.totals.cancelled} cancelled</div>
              </div>
            </div>

            <div className="d-flex gap-2 mb-3">
              <button
                type="button"
                className="btn btn-sm btn-outline-ink"
                onClick={() => setActive(detail.customer, { isActive: !detail.customer.isActive, isBlocked: false })}
              >
                {detail.customer.isActive ? 'Deactivate account' : 'Activate account'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-ink text-danger"
                onClick={() => setActive(detail.customer, { isBlocked: !detail.customer.isBlocked })}
              >
                {detail.customer.isBlocked ? 'Unblock customer' : 'Block customer'}
              </button>
            </div>

            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Car</th>
                    <th>Dates</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.bookings.map((booking) => (
                    <tr key={booking._id}>
                      <td className="small fw-semibold">{booking.bookingId}</td>
                      <td className="small">{vehicleName(booking.car)}</td>
                      <td className="small">
                        {formatDate(booking.pickupDate)} – {formatDate(booking.returnDate)}
                      </td>
                      <td className="small">{inr(booking.totalAmount)}</td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!detail.bookings.length ? <p className="small text-muted mt-3 mb-0">No bookings yet.</p> : null}
          </>
        ) : null}
      </Modal>
    </div>
  );
}
