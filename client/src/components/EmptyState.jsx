export default function EmptyState({ icon = 'bi-inbox', title, message, action }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} />
      <h5>{title}</h5>
      {message ? <p className="mt-2">{message}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
