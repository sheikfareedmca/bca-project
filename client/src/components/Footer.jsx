import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { settings } = useAuth();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="brand-mark mb-3">
              <span className="brand-badge" style={{ boxShadow: 'inset 0 0 0 1px rgba(212,175,55,.5)' }}>
                IC
              </span>
              <span>
                <span className="brand-name d-block" style={{ color: '#fff' }}>
                  {settings.siteName || 'INDIAN CAR BOOKING'}
                </span>
                <span className="brand-sub">New car sales & rentals · India</span>
              </span>
            </div>
            <p style={{ color: 'rgba(255,255,255,.62)', fontSize: '.87rem', maxWidth: 330 }}>
              Buy a brand-new car with transparent ex-showroom and on-road pricing, or rent a verified self-drive and
              chauffeur-driven car across every Indian state. Official showroom links for every brand.
            </p>
            <div className="d-flex gap-2 mt-3">
              <span className="footer-badge">GST compliant</span>
              <span className="footer-badge">Verified fleet</span>
            </div>
          </div>

          <div className="col-6 col-lg-2">
            <h6>Explore</h6>
            <Link to="/buy">Buy a new car</Link>
            <br />
            <Link to="/showrooms">Official showrooms</Link>
            <br />
            <Link to="/cars">Rental fleet</Link>
            <br />
            <Link to="/upcoming-cars">Upcoming cars</Link>
            <br />
            <Link to="/cars?bodyType=Electric%20Vehicle">Electric fleet</Link>
            <br />
            <Link to="/cars?bodyType=Luxury%20SUV">Luxury SUVs</Link>
            <br />
            <Link to="/faq">FAQ</Link>
          </div>

          <div className="col-6 col-lg-3">
            <h6>Company</h6>
            <Link to="/about">About us</Link>
            <br />
            <Link to="/contact">Contact</Link>
            <br />
            <Link to="/login">Customer login</Link>
            <br />
            <Link to="/admin/login">Admin login</Link>
            <br />
            <Link to="/superadmin/login">Super admin login</Link>
          </div>

          <div className="col-lg-3">
            <h6>Reach us</h6>
            <p style={{ color: 'rgba(255,255,255,.65)', fontSize: '.86rem', marginBottom: 8 }}>
              <i className="bi bi-geo-alt me-2 text-gold" />
              2nd Floor, Cyber Tower, Hitech City, Hyderabad 500081
            </p>
            <p style={{ color: 'rgba(255,255,255,.65)', fontSize: '.86rem', marginBottom: 8 }}>
              <i className="bi bi-telephone me-2 text-gold" />
              +91 98765 43210
            </p>
            <p style={{ color: 'rgba(255,255,255,.65)', fontSize: '.86rem', marginBottom: 0 }}>
              <i className="bi bi-envelope me-2 text-gold" />
              support@indiancarbooking.in
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Indian Car Booking Management System. All prices in Indian Rupees.</span>
          <span>Built with MongoDB · Express · React · Node.js</span>
        </div>
      </div>
    </footer>
  );
}
