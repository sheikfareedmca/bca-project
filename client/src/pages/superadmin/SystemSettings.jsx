import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import { Spinner } from '../../components/Loader.jsx';
import { superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';

export default function SystemSettings() {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    superAdminService
      .settings()
      .then(({ data }) => setForm(data.settings))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateNested = (section, key, value) =>
    setForm((current) => ({ ...current, [section]: { ...current[section], [key]: value } }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await superAdminService.updateSettings(form);
      setForm(data.settings);
      toast.success('Settings saved.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <Spinner label="Loading settings" />;

  return (
    <form onSubmit={submit}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">System settings</h2>
          <p className="dash-sub">Policies, pricing defaults and notifications used across the platform.</p>
        </div>
        <button type="submit" className="btn btn-sm btn-gold" disabled={saving}>
          {saving ? 'Saving…' : 'Save all settings'}
        </button>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Website identity</h5>
            </div>
            <div className="panel-body">
              <div className="mb-3">
                <label className="form-label">Website name</label>
                <input className="form-control" value={form.siteName || ''} onChange={(event) => update('siteName', event.target.value)} />
              </div>
              <div className="mb-3">
                <label className="form-label">Tagline</label>
                <input className="form-control" value={form.tagline || ''} onChange={(event) => update('tagline', event.target.value)} />
              </div>
              <div className="mb-3">
                <label className="form-label">Logo URL</label>
                <input className="form-control" value={form.logo || ''} onChange={(event) => update('logo', event.target.value)} placeholder="/uploads/logo.png" />
                <div className="input-hint">Upload a logo through the brand form or paste a path/URL.</div>
              </div>
              <div className="mb-3">
                <label className="form-label">Address</label>
                <textarea className="form-control" rows="2" value={form.address || ''} onChange={(event) => update('address', event.target.value)} />
              </div>
              <div className="row g-2">
                <div className="col-md-6">
                  <label className="form-label">Contact email</label>
                  <input className="form-control" value={form.contactEmail || ''} onChange={(event) => update('contactEmail', event.target.value)} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Contact phone</label>
                  <input className="form-control" value={form.contactPhone || ''} onChange={(event) => update('contactPhone', event.target.value)} />
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Notifications</h5>
            </div>
            <div className="panel-body">
              {[
                ['email', 'Email notifications'],
                ['sms', 'SMS notifications'],
                ['whatsapp', 'WhatsApp notifications'],
              ].map(([key, label]) => (
                <div className="form-check mb-2" key={key}>
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id={`notif-${key}`}
                    checked={Boolean(form.notifications?.[key])}
                    onChange={(event) => updateNested('notifications', key, event.target.checked)}
                  />
                  <label className="form-check-label small" htmlFor={`notif-${key}`}>
                    {label}
                  </label>
                </div>
              ))}
              <div className="input-hint">Delivery requires an email/SMS provider to be configured on the server.</div>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Pricing defaults</h5>
            </div>
            <div className="panel-body">
              <div className="mb-3">
                <label className="form-label">Default security deposit (₹)</label>
                <input type="number" min="0" className="form-control" value={form.securityDeposit || 0} onChange={(event) => update('securityDeposit', Number(event.target.value))} />
              </div>
              <div className="row g-2">
                <div className="col-md-6">
                  <label className="form-label">Chauffeur per day (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.rentalPricing?.driverPerDay || 0}
                    onChange={(event) => updateNested('rentalPricing', 'driverPerDay', Number(event.target.value))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Damage protection per day (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.rentalPricing?.insurancePerDay || 0}
                    onChange={(event) => updateNested('rentalPricing', 'insurancePerDay', Number(event.target.value))}
                  />
                </div>
              </div>
              <div className="input-hint">Add-on prices are applied server-side when calculating bookings.</div>
            </div>
          </div>

          <div className="panel mb-4">
            <div className="panel-head">
              <h5>Booking & cancellation policy</h5>
            </div>
            <div className="panel-body">
              <div className="mb-3">
                <label className="form-label">Booking policy</label>
                <textarea className="form-control" rows="4" value={form.bookingPolicies || ''} onChange={(event) => update('bookingPolicies', event.target.value)} />
              </div>
              <div>
                <label className="form-label">Cancellation policy</label>
                <textarea className="form-control" rows="4" value={form.cancellationPolicies || ''} onChange={(event) => update('cancellationPolicies', event.target.value)} />
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h5>Social links</h5>
            </div>
            <div className="panel-body">
              {[
                ['instagram', 'Instagram'],
                ['facebook', 'Facebook'],
                ['x', 'X (Twitter)'],
              ].map(([key, label]) => (
                <div className="mb-2" key={key}>
                  <label className="form-label">{label}</label>
                  <input
                    className="form-control"
                    value={form.social?.[key] || ''}
                    onChange={(event) => updateNested('social', key, event.target.value)}
                    placeholder={`https://${key}.com/indiancarbooking`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-end mt-4">
        <button type="submit" className="btn btn-gold" disabled={saving}>
          {saving ? 'Saving…' : 'Save all settings'}
        </button>
      </div>
    </form>
  );
}
