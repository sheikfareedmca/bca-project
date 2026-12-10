import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import StatCard from '../../components/StatCard.jsx';
import ChartBox from '../../components/ChartBox.jsx';
import { Spinner } from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { adminService, superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDate, inr, inrShort } from '../../utils/format';

const reports = [
  { key: 'daily', label: 'Daily bookings' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'availability', label: 'Availability' },
  { key: 'popular', label: 'Popular cars' },
  { key: 'prebooking', label: 'Pre-bookings' },
  { key: 'customer', label: 'Customer analytics' },
];

const fmt = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDate(value);
  return String(value);
};

const columnsFor = (type) => {
  switch (type) {
    case 'availability':
      return [
        ['car', 'Car'],
        ['bodyType', 'Body'],
        ['availability', 'Availability'],
        ['status', 'Status'],
        ['pricePerDay', 'Price/day'],
        ['totalBookings', 'Completed trips'],
      ];
    case 'popular':
      return [
        ['car', 'Car'],
        ['bookings', 'Bookings'],
        ['revenue', 'Revenue'],
      ];
    case 'prebooking':
      return [
        ['car', 'Model'],
        ['expectedLaunchDate', 'Launch'],
        ['expectedPrice', 'Expected price'],
        ['preBookingStatus', 'Pre-booking'],
        ['requests', 'Requests'],
        ['approved', 'Approved'],
        ['converted', 'Converted'],
      ];
    case 'customer':
      return [
        ['name', 'Customer'],
        ['email', 'Email'],
        ['location', 'Location'],
        ['bookings', 'Bookings'],
        ['spend', 'Spend'],
        ['joined', 'Joined'],
      ];
    default:
      return [
        ['bookingId', 'Booking'],
        ['customer', 'Customer'],
        ['car', 'Car'],
        ['pickupDate', 'Pickup'],
        ['returnDate', 'Return'],
        ['amount', 'Amount'],
        ['status', 'Status'],
        ['paymentStatus', 'Payment'],
      ];
  }
};

export default function AdminReports({ superAdmin = false }) {
  const [type, setType] = useState('monthly');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const service = superAdmin ? superAdminService : adminService;
    const params = { type };
    if (from) params.from = from;
    if (to) params.to = to;
    service
      .reports(params)
      .then(({ data }) => setReport(data.report))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [type, from, to, superAdmin]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const summaryEntries = report ? Object.entries(report.summary || {}) : [];
  const series = report?.series || [];
  const hasSeries = series.some((item) => item.value !== undefined || item.bookings !== undefined || item.revenue !== undefined);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Reports & analytics</h2>
          <p className="dash-sub">Live aggregations from bookings, payments and the fleet catalogue.</p>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label mb-1">From</label>
            <input type="date" className="form-control form-control-sm" value={from} onChange={(event) => setFrom(event.target.value)} />
          </div>
          <div>
            <label className="form-label mb-1">To</label>
            <input type="date" className="form-control form-control-sm" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => { setFrom(''); setTo(''); }}>
            <i className="bi bi-arrow-counterclockwise" /> Reset
          </button>
          <button type="button" className="btn btn-sm btn-ink" onClick={() => window.print()}>
            <i className="bi bi-printer" /> Print
          </button>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-4">
        {reports.map((item) => (
          <button key={item.key} type="button" className={`btn btn-sm ${type === item.key ? 'btn-ink' : 'btn-outline-ink'}`} onClick={() => setType(item.key)}>
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Building report" />
      ) : !report ? (
        <EmptyState icon="bi-bar-chart" title="No report data" />
      ) : (
        <>
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
            <h3 className="h5 fw-bold mb-0">{report.title}</h3>
            <span className="small text-muted">
              {formatDate(report.range.from)} – {formatDate(report.range.to)}
            </span>
          </div>

          <div className="row g-3 mb-4">
            {summaryEntries.slice(0, 6).map(([key, value]) => (
              <div className="col-6 col-lg-2" key={key}>
                <StatCard
                  label={key.replace(/([A-Z])/g, ' $1')}
                  value={key.toLowerCase().includes('revenue') || key.toLowerCase().includes('spend') || key === 'averageBookingValue' ? inrShort(value) : Number(value).toLocaleString('en-IN')}
                  icon="bi-graph-up"
                />
              </div>
            ))}
          </div>

          {hasSeries ? (
            <div className="panel mb-4">
              <div className="panel-head">
                <h5>Trend</h5>
                <span className="small text-muted">Generated from live collections</span>
              </div>
              <div className="panel-body">
                <ChartBox
                  type={series.length > 10 ? 'line' : 'bar'}
                  labels={series.map((item) => item.label)}
                  datasets={
                    series[0]?.revenue !== undefined
                      ? [{ label: 'Revenue (₹)', data: series.map((item) => item.revenue) }]
                      : series[0]?.bookings !== undefined
                      ? [
                          { label: 'Bookings', data: series.map((item) => item.bookings) },
                          { label: 'Cancelled', data: series.map((item) => item.cancelled || 0) },
                        ]
                      : [{ label: 'Count', data: series.map((item) => item.value || 0) }]
                  }
                />
              </div>
            </div>
          ) : null}

          <div className="panel">
            <div className="panel-head">
              <h5>{report.rows.length} record(s)</h5>
              <span className="small text-muted">Latest 100 rows</span>
            </div>
            {report.rows.length ? (
              <div className="table-wrap">
                <table className="table-icb">
                  <thead>
                    <tr>
                      {columnsFor(type).map(([key, label]) => (
                        <th key={key}>{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, index) => (
                      <tr key={row.id || row.bookingId || index}>
                        {columnsFor(type).map(([key]) => (
                          <td className="small" key={key}>
                            {['amount', 'revenue', 'pricePerDay', 'expectedPrice', 'spend'].includes(key)
                              ? inr(row[key])
                              : fmt(row[key])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="bi-inbox" title="No records in this range" message="Try a wider date range." />
            )}
          </div>
        </>
      )}
    </div>
  );
}
