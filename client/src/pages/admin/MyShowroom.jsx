import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { showroomService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { Spinner } from '../../components/Loader.jsx';
import { inr } from '../../utils/format';

const fields = [
  ['name', 'Showroom name'],
  ['contactName', 'Contact person'],
  ['phone', 'Phone (10 digits)'],
  ['email', 'Email'],
  ['address', 'Street address'],
  ['city', 'City'],
  ['state', 'State'],
  ['pincode', 'Pincode'],
  ['openingHours', 'Opening hours'],
];

export default function MyShowroom() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  useEffect(() => {
    showroomService
      .mine()
      .then(({ data: payload }) => {
        setData(payload);
        setForm({
          ...payload.showroom,
          services: (payload.showroom.services || []).join(', '),
        });
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data: payload } = await showroomService.updateMine({
        name: form.name,
        contactName: form.contactName || '',
        phone: form.phone || '',
        email: form.email || '',
        address: form.address || '',
        city: form.city,
        state: form.state,
        pincode: form.pincode || '',
        openingHours: form.openingHours || '',
        description: form.description || '',
        services: String(form.services || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      toast.success('Showroom profile saved.');
      setData((current) => ({ ...current, showroom: payload.showroom }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading showroom" />;

  if (!data) {
    return (
      <div className="panel p-4">
        <h5 className="fw-bold mb-2">No showroom linked</h5>
        <p className="small text-muted mb-0">Ask the super admin to assign this account to your dealership.</p>
      </div>
    );
  }

  const { showroom, summary } = data;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
        <div>
          <h2 className="dash-title">My showroom</h2>
          <p className="dash-sub mb-0">Customers see these details on the public showroom directory.</p>
        </div>
        <Link to="/showrooms" className="btn btn-sm btn-outline-ink">
          <i className="bi bi-box-arrow-up-right" /> Public directory
        </Link>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <form className="panel p-4" onSubmit={submit}>
            <div className="row g-3">
              {fields.map(([key, label]) => (
                <div className={key === 'address' || key === 'name' ? 'col-12' : 'col-md-6'} key={key}>
                  <label className="form-label">{label}</label>
                  <input
                    className="form-control"
                    value={form[key] || ''}
                    onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                    maxLength={key === 'address' ? 400 : 140}
                  />
                </div>
              ))}
              <div className="col-12">
                <label className="form-label">Services offered</label>
                <input
                  className="form-control"
                  value={form.services || ''}
                  onChange={(event) => setForm({ ...form, services: event.target.value })}
                  placeholder="Test drives, Exchange, Finance, RTO assistance"
                />
                <div className="input-hint">Comma separated. Shown on your public showroom card.</div>
              </div>
              <div className="col-12">
                <label className="form-label">About the showroom</label>
                <textarea
                  className="form-control"
                  rows="3"
                  maxLength={600}
                  value={form.description || ''}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Tell customers about your team, delivery experience and offers."
                />
              </div>
            </div>

            <button type="submit" className="btn btn-gold mt-3" disabled={saving}>
              {saving ? 'Saving…' : 'Save showroom profile'}
            </button>
          </form>
        </div>

        <div className="col-lg-4">
          <div className="panel p-4 mb-4">
            <div className="mini-label">Brand</div>
            <div className="fw-semibold mb-2">{showroom.brand?.name}</div>
            <div className="mini-label">Status</div>
            <div className="mb-2">
              <span className={`badge-soft ${showroom.isActive ? 'success' : 'secondary'}`}>{showroom.isActive ? 'Active' : 'Inactive'}</span>{' '}
              <span className={`badge-soft ${showroom.isVerified ? 'primary' : 'secondary'}`}>
                {showroom.isVerified ? 'Verified dealer' : 'Verification pending'}
              </span>
            </div>
            <div className="mini-label">Bookings</div>
            <div className="small text-muted mb-1">{summary.total} orders · {inr(summary.bookingValue)} booking value</div>
            <div className="mini-label">Public link</div>
            <div className="small text-muted">/showrooms · {showroom.slug}</div>
          </div>

          <div className="panel p-4">
            <h6 className="fw-bold">Things to do</h6>
            <ul className="list-unstyled small text-muted mb-0">
              <li className="py-1">
                <i className="bi bi-check2-circle text-gold me-2" /> Confirm new orders within 24 hours.
              </li>
              <li className="py-1">
                <i className="bi bi-check2-circle text-gold me-2" /> Keep your phone number reachable for customers.
              </li>
              <li className="py-1">
                <i className="bi bi-check2-circle text-gold me-2" /> Add services to build trust on the directory.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
