export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) return null;

  const numbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, start + 4);
  for (let index = start; index <= end; index += 1) numbers.push(index);

  return (
    <div className="pagination-icb">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <i className="bi bi-chevron-left" />
      </button>
      {start > 1 ? (
        <>
          <button type="button" onClick={() => onChange(1)}>
            1
          </button>
          {start > 2 ? <button type="button" disabled>…</button> : null}
        </>
      ) : null}
      {numbers.map((number) => (
        <button
          type="button"
          key={number}
          className={number === page ? 'active' : ''}
          onClick={() => onChange(number)}
        >
          {number}
        </button>
      ))}
      {end < pages ? (
        <>
          {end < pages - 1 ? <button type="button" disabled>…</button> : null}
          <button type="button" onClick={() => onChange(pages)}>
            {pages}
          </button>
        </>
      ) : null}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <i className="bi bi-chevron-right" />
      </button>
    </div>
  );
}
