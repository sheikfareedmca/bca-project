import { Link } from 'react-router-dom';

const values = [
  { icon: 'bi-shield-check', title: 'Safety first', text: 'Every vehicle is serviced on schedule, insured and inspected before every handover.' },
  { icon: 'bi-currency-rupee', title: 'Honest pricing', text: 'Daily rates, deposits and add-ons in rupees — validated on the server, never in the browser.' },
  { icon: 'bi-globe-asia-australia', title: 'Truly pan-India', text: 'Delhi to Kochi, Guwahati to Goa. Operations mapped to Indian states, tolls and permits.' },
  { icon: 'bi-lightning-charge', title: 'Modern platform', text: 'A MERN stack booking engine with role-based dashboards for customers, admins and owners.' },
];

export default function About() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>About us</span>
          </div>
          <h1>Built for the Indian road trip</h1>
          <p className="mt-3">
            Indian Car Booking is a premium car rental management system designed around how India actually travels — long
            weekend drives, family pilgrimages, hill-station holidays and business trips across state lines.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <span className="eyebrow">Our story</span>
              <h2 className="display-title">A rental desk that understands India</h2>
              <p className="mt-3">
                We started with a simple observation: renting a car in India often means phone calls, unclear deposits and
                vehicles that are not what was promised. Our platform replaces that with live fleet data, verified
                availability and dashboards that keep customers, branch admins and the owner on the same page.
              </p>
              <p>
                Every listing in our catalogue is stored in MongoDB and served through a REST API. That means admin teams
                can add a brand, model, variant or an upcoming launch without a single line of code being changed.
              </p>
              <div className="d-flex flex-wrap gap-3 mt-4">
                <Link to="/cars" className="btn btn-ink">
                  Browse the fleet
                </Link>
                <Link to="/contact" className="btn btn-outline-ink">
                  Talk to our team
                </Link>
              </div>
            </div>
            <div className="col-lg-6">
              <img src="/static/cars/hero.jpg" alt="Premium car on an Indian highway" className="img-fluid rounded-4 shadow" />
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-paper">
        <div className="container">
          <div className="text-center mb-5">
            <span className="eyebrow">What we stand for</span>
            <h2 className="display-title">Four things we never compromise</h2>
          </div>
          <div className="row g-4">
            {values.map((value) => (
              <div className="col-md-6 col-lg-3" key={value.title}>
                <div className="feature-card h-100">
                  <div className="feature-icon">
                    <i className={`bi ${value.icon}`} />
                  </div>
                  <h5>{value.title}</h5>
                  <p>{value.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-4">
              <span className="eyebrow">Coverage</span>
              <h2 className="display-title">28 states. 8 union territories.</h2>
              <p className="section-lead mt-3">
                Our pickup network spans major airports, railway stations and city centres. Choose your state at booking
                and our team arranges the handover point.
              </p>
            </div>
            <div className="col-lg-8">
              <div className="row g-2">
                {[
                  'Maharashtra',
                  'Delhi',
                  'Karnataka',
                  'Tamil Nadu',
                  'Kerala',
                  'Gujarat',
                  'Rajasthan',
                  'Telangana',
                  'West Bengal',
                  'Punjab',
                  'Uttar Pradesh',
                  'Goa',
                  'Himachal Pradesh',
                  'Uttarakhand',
                  'Jammu & Kashmir',
                  'Ladakh',
                  'Odisha',
                  'Assam',
                ].map((state) => (
                  <div className="col-6 col-md-4" key={state}>
                    <div className="spec-item">
                      <strong>{state}</strong>
                      <span>Pickup available</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
