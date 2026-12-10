import { useState } from 'react';
import { Link } from 'react-router-dom';

const faqs = [
  {
    q: 'Who can rent a self-drive car in India?',
    a: 'Any Indian resident aged 21 or above with a valid Indian driving licence can book a self-drive car. You must carry the original licence at pickup. Chauffeur-driven bookings are available for all age groups.',
  },
  {
    q: 'What documents are required at pickup?',
    a: 'Your original driving licence, a government photo ID (Aadhaar or passport) and the booking confirmation. For out-of-state travel we also share the vehicle documents and permit copies.',
  },
  {
    q: 'How is the rental amount calculated?',
    a: 'Rental days are counted from pickup date to return date. Total = (daily rate × days) + refundable security deposit + any selected add-ons such as a driver or insurance. The server always recalculates the final amount before saving a booking.',
  },
  {
    q: 'Is the security deposit refundable?',
    a: 'Yes. The deposit is fully refundable after the vehicle is returned and inspected, typically within 3–5 working days. It is held against tolls, fuel shortage, traffic fines or damage.',
  },
  {
    q: 'What happens if I cancel a booking?',
    a: 'Cancellation is free up to 48 hours before pickup. Within 48 hours, 50% of rental charges are retained. The security deposit is returned in full. Cancellations are managed from My Bookings.',
  },
  {
    q: 'How does pre-booking an upcoming car work?',
    a: 'Choose a model with pre-booking open and submit a request along with your preferred city and variant. Our team reviews and approves allotment. After launch, an admin converts approved requests into a regular booking after confirming availability.',
  },
  {
    q: 'Which payment methods are accepted?',
    a: 'Cash at pickup, cash on return (where enabled), UPI and an online payment gateway (Razorpay). Card numbers, CVV, UPI PINs and banking passwords are never stored on our servers.',
  },
  {
    q: 'Can I take the car to another state?',
    a: 'Yes, with prior notice in the booking notes so we can arrange the necessary permits. Interstate travel without intimation may invalidate insurance coverage.',
  },
  {
    q: 'What about fuel and tolls?',
    a: 'Cars are handed over with a full tank and must be returned full. Fuel, tolls, parking and state permits are borne by the customer unless a chauffeur package is selected.',
  },
  {
    q: 'Is insurance included?',
    a: 'Every car carries statutory insurance. You can add our optional damage protection add-on during checkout, which reduces your liability for minor damage.',
  },
];

export default function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb-icb">
            <Link to="/">Home</Link> <i className="bi bi-chevron-right" /> <span>FAQ</span>
          </div>
          <h1>Questions, answered</h1>
          <p className="mt-3">Everything about documents, deposits, cancellations and pre-bookings — before you get behind the wheel.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-4">
              <span className="eyebrow">Support</span>
              <h2 className="display-title">Need something specific?</h2>
              <p className="section-lead mt-3">
                Our team handles outstation permits, corporate billing, monthly rentals and launch pre-bookings. Reach out
                and we will plan it with you.
              </p>
              <Link to="/contact" className="btn btn-ink mt-2">
                Contact support
              </Link>
            </div>
            <div className="col-lg-8">
              <div className="panel">
                {faqs.map((faq, index) => (
                  <div key={faq.q} style={{ borderBottom: index === faqs.length - 1 ? 'none' : '1px solid rgba(17,17,17,.07)' }}>
                    <button
                      type="button"
                      className="w-100 d-flex justify-content-between align-items-center gap-3 text-start border-0 bg-transparent px-4 py-3"
                      onClick={() => setOpen(open === index ? -1 : index)}
                      aria-expanded={open === index}
                    >
                      <span className="fw-semibold" style={{ fontSize: '.92rem' }}>
                        {faq.q}
                      </span>
                      <i className={`bi ${open === index ? 'bi-dash-lg' : 'bi-plus-lg'} text-gold`} />
                    </button>
                    {open === index ? <div className="px-4 pb-4 small text-muted">{faq.a}</div> : null}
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
