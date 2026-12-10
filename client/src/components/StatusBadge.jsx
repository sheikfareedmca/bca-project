import { statusTone } from '../utils/format';

export default function StatusBadge({ status, icon }) {
  if (!status) return null;
  return (
    <span className={`badge-soft ${statusTone(status)}`}>
      {icon ? <i className={`bi ${icon}`} /> : null}
      {status}
    </span>
  );
}
