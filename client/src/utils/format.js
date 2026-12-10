export const inr = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export const inrPlain = (value) => new Intl.NumberFormat('en-IN').format(Number(value || 0));

export const inrShort = (value) => {
  const amount = Number(value || 0);
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDateShort = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const toInputDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const addDaysISO = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + Number(days || 0));
  return date.toISOString().slice(0, 10);
};

export const assetUrl = (path, fallback = '/static/cars/suv.jpg') => {
  if (!path) return fallback;
  return path;
};

export const statusTone = (status = '') => {
  const map = {
    Available: 'success',
    Booked: 'warning',
    Maintenance: 'secondary',
    Discontinued: 'dark',
    Pending: 'warning',
    Approved: 'info',
    Confirmed: 'primary',
    Active: 'success',
    Completed: 'dark',
    Cancelled: 'danger',
    Rejected: 'danger',
    Converted: 'primary',
    Paid: 'success',
    Unpaid: 'secondary',
    Failed: 'danger',
    Refunded: 'info',
    Open: 'success',
    Closed: 'secondary',
    'Coming Soon': 'info',
  };
  return map[status] || 'secondary';
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

export const vehicleName = (car) => {
  if (!car) return '—';
  const brand = car.brand && car.brand.name ? `${car.brand.name} ` : '';
  return `${brand}${car.modelName || ''}`.trim();
};

export const rentalDays = (pickup, drop) => {
  if (!pickup || !drop) return 0;
  const start = new Date(pickup);
  const end = new Date(drop);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((end - start) / (24 * 60 * 60 * 1000)));
};

export const rangeLabel = (from, to) =>
  from || to ? `${formatDate(from)} — ${formatDate(to)}` : 'All time';
