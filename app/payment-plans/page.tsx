// Customer payment plans: referral to our financing partner (unnamed until approved).
const FINANCING_LINK = "https://join.withcherry.com/demo-book?cref=WJAM99JG";

export const metadata = {
  title: "Patient payment plans for practices | Lokly",
  description: "For dental, med spa, vet and other health practices: patients split treatment into monthly payments, you get paid up front. Book a free demo through Lokly.",
};

const STEPS: [string, string][] = [
  ["Book a free demo", "A short call with our financing partner. See if it fits your practice."],
  ["Patients apply in minutes", "At the front desk or online. Most get an answer right away."],
  ["You get paid up front", "Patients pay over time. You don't wait for it."],
];

const FITS = ["Dental and orthodontics", "Med spas and aesthetics", "Plastic surgery and dermatology", "Veterinary clinics", "Chiropractic and physical therapy", "Vision and hearing care"];

export default function PaymentPlans() {
  return (
    <>
      <section className="sh-hero">
        <div className="wrap">
          <h1 className="sh-title">Let patients pay over time.</h1>
          <p className="sh-lead">For health and wellness practices. Patients split treatment into monthly payments. You get paid up front. Free to set up.</p>
          <a className="btn lime lg" href={FINANCING_LINK} target="_blank" rel="noopener sponsored">Book a free demo</a>
          <p className="sh-note">No cost to you to check. No long contract.</p>
        </div>
      </section>

      <section className="wrap sh-plans">
        <h2 className="sh-h2">How it works.</h2>
        <dl className="menu">
          {STEPS.map(([t, d], i) => <div key={t}><dt>{i + 1}. {t}</dt><dd className="ds">{d}</dd></div>)}
        </dl>
      </section>

      <section className="wrap sh-plans">
        <h2 className="sh-h2">Who it's for.</h2>
        <p className="sh-sub">Health and wellness practices only. Retail shops, restaurants and other businesses don't qualify.</p>
        <dl className="menu">
          {FITS.map(f => <div key={f}><dt>{f}</dt></div>)}
        </dl>
      </section>

      <section className="sh-end">
        <div className="wrap">
          <h2 className="sh-title sm">Questions? Text us.</h2>
          <p className="sh-lead">A real person, not a call center. (323) 332-0577</p>
          <a className="btn lime lg" href={FINANCING_LINK} target="_blank" rel="noopener sponsored">Book a free demo</a>
          <p className="sh-fine" style={{ marginTop: 24 }}>Approval and terms are set by our financing partner, not Lokly. Lokly may earn a referral commission, at no extra cost to you.</p>
        </div>
      </section>
    </>
  );
}
