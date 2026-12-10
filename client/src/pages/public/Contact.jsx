import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { settingsService } from '../../services';

export default function Contact() {
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', mobile: '', subject: 'Booking enquiry', message: '' });

  useEffect(() => {
    settingsService
      .public()
      .then(({ data }) => setSettings(data.settings))
      .catch(() => {});
  }, []);

  const submit = (event) => {
    event.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.error('Name, email and message are required.');
      return;
    }
    const body = `Name: ${form.name}\nEmail: ${form.email}\nMobile: ${form.mobile}\n\n${form.message}`;
    const mailto = `mailto:${settings?.contactEmail || 'support@indiancarbooking.in'}?subject=${encodeURIComponent(
      form.subject
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    toast.success('Opening your email app with the enquiry pre-filled.');
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>Contact</span>
          </div>
          <h1>We are a call away</h1>
          <p className="mt-3">Booking help, corporate accounts, long-term rentals or launch pre-bookings — talk to the team that runs the fleet.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-5">
              <span className="eyebrow">Get in touch</span>
              <h2 className="display-title">Rental desk, Hyderabad</h2>
              <p className="mt-3">
                Our operations team answers calls between 7 AM and 11 PM IST, every day. Email enquiries are answered
                within one business day.
              </p>

              <div className="mt-4 d-flex flex-column gap-3">
                {[
                  { icon: 'bi-geo-alt', label: 'Head office', value: settings?.address || 'Cyber Tower, Hitech City, Hyderabad 500081' },
                  { icon: 'bi-telephone', label: 'Phone', value: settings?.contactPhone || '+91 98765 43210' },
                  { icon: 'bi-envelope', label: 'Email', value: settings?.contactEmail || 'support@indiancarbooking.in' },
                  { icon: 'bi-clock', label: 'Hours', value: '7:00 AM – 11:00 PM IST, all days' },
                ].map((item) => (
                  <div className="d-flex gap-3 align-items-start" key={item.label}>
                    <div className="feature-icon mb-0" style={{ width: 44, height: 44, fontSize: '1.05rem' }}>
                      <i className={`bi ${item.icon}`} />
                    </div>
                    <div>
                      <div className="mini-label">{item.label}</div>
                      <div className="fw-semibold small">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-7">
              <div className="panel p-4">
                <h3 className="h5 fw-bold mb-1">Send an enquiry</h3>
                <p className="small text-muted mb-4">This form opens your email app with all details pre-filled.</p>
                <form onSubmit={submit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Full name *</label>
                      <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-control" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Mobile</label>
                      <input
                        className="form-control"
                        value={form.mobile}
                        onChange={(event) => setForm({ ...form, mobile: event.target.value })}
                        placeholder="10-digit Indian mobile"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Subject</label>
                      <select className="form-select" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}>
                        <option>Booking enquiry</option>
                        <option>Existing booking support</option>
                        <option>Corporate / long-term rental</option>
                        <option>Pre-booking an upcoming car</option>
                        <option>Feedback</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label">Message *</label>
                      <textarea
                        className="form-control"
                        rows="5"
                        value={form.message}
                        onChange={(event) => setForm({ ...form, message: event.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-gold mt-3">
                    Send enquiry <i className="bi bi-send" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
