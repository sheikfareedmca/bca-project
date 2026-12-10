import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import StatusBadge from '../../components/StatusBadge.jsx';
import Modal from '../../components/Modal.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { bookingService, paymentService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, formatDateTime, inr, vehicleName } from '../../utils/format';

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
    return null;
  });

const steps = ['Pending', 'Approved', 'Confirmed', 'Active', 'Completed'];

export default function BookingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    bookingService
      .get(id)
      .then(({ data }) => {
        setBooking(data.booking);
        setPayments(data.payments || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const payOffline = async () => {
    setProcessing(true);
    try {
      await paymentService.create({ bookingId: booking._id, method, transactionId: transactionId || undefined });
      toast.success('Payment recorded. Our team will confirm it shortly.');
      setPayOpen(false);
      setTransactionId('');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setProcessing(false);
    }
  };

  const payOnline = async () => {
    setProcessing(true);
    try {
      const { data } = await paymentService.razorpayOrder(booking._id);
      const ready = await loadRazorpay();
      if (!ready) throw new Error('Could not load the payment gateway.');

      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'Indian Car Booking',
        description: `Booking ${booking.bookingId}`,
        order_id: data.order.id,
        prefill: { name: booking.customerName, contact: booking.mobile },
        theme: { color: '#111111' },
        handler: async (response) => {
          try {
            await paymentService.razorpayVerify({ ...response, bookingId: booking._id });
            toast.success('Payment successful.');
            setPayOpen(false);
            load();
          } catch (error) {
            toast.error(getErrorMessage(error));
          }
        },
      });
      checkout.open();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setProcessing(false);
    }
  };

  const cancelBooking = async () => {
    const reason = window.prompt(`Cancel booking ${booking.bookingId}? Enter a reason:`, 'Plans changed');
    if (reason === null) return;
    try {
      await bookingService.cancel(booking._id, reason);
      toast.success('Booking cancelled.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <Spinner label="Loading booking" />;
  if (!booking) {
    return (
      <div className="empty-state">
        <i className="bi bi-journal-x" />
        <h5>Booking not found</h5>
        <Link to="/user/bookings" className="btn btn-ink mt-3">
          Back to bookings
        </Link>
      </div>
    );
  }

  const activeStep = booking.status === 'Cancelled' || booking.status === 'Rejected' ? -1 : steps.indexOf(booking.status);
  const paidAmount = payments.filter((item) => item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0);
  const canPay = booking.paymentStatus !== 'Paid' && !['Cancelled', 'Rejected'].includes(booking.status);
  const canCancel = ['Pending', 'Approved', 'Confirmed'].includes(booking.status);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <button type="button" className="btn btn-sm btn-outline-ink mb-3" onClick={() => navigate('/user/bookings')}>
            <i className="bi bi-arrow-left" /> All bookings
          </button>
          <h2 className="dash-title">Booking {booking.bookingId}</h2>
          <p className="dash-sub">
            Created {formatDateTime(booking.createdAt)} · {vehicleName(booking.car)}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
          <button
            type="button"
            className="btn btn-sm btn-outline-ink"
            onClick={() => window.open(bookingService.receiptUrl(booking._id), '_blank', 'noopener')}
          >
            <i className="bi bi-printer" /> Receipt
          </button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Trip summary</h5>
              <Link to={`/cars/${booking.car?._id}`} className="small text-gold fw-semibold">
                View car
              </Link>
            </div>
            <div className="panel-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="spec-item">
                    <span>Pickup</span>
                    <strong>{formatDate(booking.pickupDate)} · {booking.pickupTime}</strong>
                    <div className="small text-muted mt-1">{booking.pickupLocation}</div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="spec-item">
                    <span>Return</span>
                    <strong>{formatDate(booking.returnDate)}</strong>
                    <div className="small text-muted mt-1">{booking.dropLocation}</div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Car</span>
                    <strong>{vehicleName(booking.car)}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Variant</span>
                    <strong>{booking.variant?.name || 'Standard'}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Duration</span>
                    <strong>{booking.rentalDays} day(s)</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Customer</span>
                    <strong>{booking.customerName}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Mobile</span>
                    <strong>{booking.mobile}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="spec-item">
                    <span>Driving licence</span>
                    <strong>{booking.drivingLicence}</strong>
                  </div>
                </div>
              </div>

              {booking.adminNote ? (
                <div className="alert mt-3 mb-0" style={{ background: '#fdf8e7', border: '1px solid rgba(212,175,55,.35)' }}>
                  <strong className="small">Admin note:</strong> <span className="small">{booking.adminNote}</span>
                </div>
              ) : null}
              {booking.cancellationReason ? (
                <div className="alert alert-secondary mt-3 mb-0 small">Cancellation reason: {booking.cancellationReason}</div>
              ) : null}
            </div>
          </div>

          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Payment breakdown</h5>
              {canPay ? (
                <button type="button" className="btn btn-sm btn-gold" onClick={() => setPayOpen(true)}>
                  Pay now
                </button>
              ) : null}
            </div>
            <div className="panel-body">
              <div className="price-line">
                <span>Rental charges ({booking.rentalDays} × {inr(booking.pricePerDay)})</span>
                <span>{inr(booking.rentalCharges)}</span>
              </div>
              <div className="price-line">
                <span>Additional charges</span>
                <span>{inr(booking.additionalCharges)}</span>
              </div>
              <div className="price-line">
                <span>Security deposit (refundable)</span>
                <span>{inr(booking.securityDeposit)}</span>
              </div>
              <div className="price-line total">
                <span>Total payable</span>
                <span className="amount">{inr(booking.totalAmount)}</span>
              </div>
              <div className="d-flex justify-content-between mt-2 small text-muted">
                <span>Paid so far</span>
                <span>{inr(paidAmount)}</span>
              </div>

              {payments.length ? (
                <div className="table-wrap mt-3">
                  <table className="table-icb">
                    <thead>
                      <tr>
                        <th>Payment</th>
                        <th>Method</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((payment) => (
                        <tr key={payment._id}>
                          <td className="small">{payment.paymentId}</td>
                          <td className="small">{payment.method}</td>
                          <td className="small">{inr(payment.amount)}</td>
                          <td>
                            <StatusBadge status={payment.status} />
                          </td>
                          <td className="small text-muted">{formatDate(payment.paymentDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="small text-muted mt-3 mb-0">No payments recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Booking progress</h5>
            </div>
            <div className="panel-body">
              {activeStep === -1 ? (
                <div className="alert alert-danger small">
                  This booking was {booking.status.toLowerCase()}. You can create a new booking anytime.
                </div>
              ) : (
                <ul className="timeline">
                  {steps.map((step, index) => (
                    <li key={step} className={index <= activeStep ? 'done' : ''}>
                      <h6>{step}</h6>
                      <span>
                        {index < activeStep
                          ? 'Completed'
                          : index === activeStep
                          ? 'Current stage'
                          : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="d-grid gap-2 mt-3">
                {canPay ? (
                  <button type="button" className="btn btn-gold" onClick={() => setPayOpen(true)}>
                    <i className="bi bi-credit-card" /> Make a payment
                  </button>
                ) : null}
                {canCancel ? (
                  <button type="button" className="btn btn-outline-ink text-danger" onClick={cancelBooking}>
                    Cancel this booking
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline-ink"
                  onClick={() => window.open(bookingService.receiptUrl(booking._id), '_blank', 'noopener')}
                >
                  <i className="bi bi-download" /> Download receipt
                </button>
              </div>
            </div>
          </div>

          <div className="panel p-3">
            <div className="mini-label mb-2">Need help?</div>
            <p className="small text-muted mb-2">
              Call our rental desk at +91 98765 43210 with booking ID {booking.bookingId}.
            </p>
            <Link to="/contact" className="btn btn-sm btn-outline-ink w-100">
              Contact support
            </Link>
          </div>
        </div>
      </div>

      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={`Pay for ${booking.bookingId}`}
        footer={
          <>
            <button type="button" className="btn btn-outline-ink" onClick={() => setPayOpen(false)}>
              Cancel
            </button>
            {method === 'Online (Razorpay)' ? (
              <button type="button" className="btn btn-gold" onClick={payOnline} disabled={processing}>
                {processing ? 'Opening gateway…' : 'Pay online'}
              </button>
            ) : (
              <button type="button" className="btn btn-gold" onClick={payOffline} disabled={processing}>
                {processing ? 'Recording…' : 'Record payment'}
              </button>
            )}
          </>
        }
      >
        <div className="mb-3 p-3 rounded-3" style={{ background: '#faf7ee' }}>
          <div className="d-flex justify-content-between">
            <span className="small text-muted">Outstanding balance</span>
            <strong>{inr(Math.max(0, booking.totalAmount - paidAmount))}</strong>
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label">Payment method</label>
          <select className="form-select" value={method} onChange={(event) => setMethod(event.target.value)}>
            <option>Cash on Pickup</option>
            <option>Cash on Return</option>
            <option>UPI</option>
            <option>Online (Razorpay)</option>
          </select>
        </div>
        {method === 'UPI' ? (
          <div className="mb-3">
            <label className="form-label">UPI transaction reference</label>
            <input className="form-control" value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="12-digit UPI reference" />
            <div className="input-hint">Pay to indiancarbooking@upi, then enter the reference for verification.</div>
          </div>
        ) : null}
        {method === 'Online (Razorpay)' ? (
          <p className="small text-muted mb-0">
            You will be redirected to Razorpay&apos;s secure checkout. Card numbers and UPI PINs are never stored on our
            servers.
          </p>
        ) : (
          <p className="small text-muted mb-0">
            Cash and UPI payments are marked pending until our team confirms receipt, usually at pickup.
          </p>
        )}
      </Modal>
    </div>
  );
}
