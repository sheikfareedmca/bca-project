import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container py-5 text-center" style={{ minHeight: '62vh' }}>
      <div className="eyebrow justify-content-center d-inline-flex">Lost on the highway</div>
      <h1 className="display-title" style={{ fontSize: 'clamp(3rem, 10vw, 6rem)' }}>
        4<span className="text-gold">0</span>4
      </h1>
      <p className="section-lead mx-auto">
        This road does not exist. The page may have moved, or the car may have driven away.
      </p>
      <div className="d-flex gap-2 justify-content-center mt-4">
        <Link to="/" className="btn btn-ink">
          Back home
        </Link>
        <Link to="/cars" className="btn btn-outline-ink">
          Browse cars
        </Link>
      </div>
    </div>
  );
}
