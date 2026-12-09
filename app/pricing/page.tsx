import { PlanCards } from "../plancards";
import { FEATURES, MAILERS, type Avail } from "@/lib/plans";
import { MARKETING_TOOLS, STATUS_LABEL } from "@/lib/tools";

export const metadata = { title: "Pricing | Lokly", description: "Launch deal: website + Google setup for $89, then $25/mo. Google Business Profile management $25/mo. Lokly Pro $99/mo." };

const FAQ = [
  ["What do I have to do?", "Send us your website, Google profile and any ordering links, and approve your offers. We handle the rest. If something changes, like hours or a special, just text us."],
  ["Is there a contract?", "No. Monthly plans are month to month and you can cancel anytime."],
  ["How does online ordering work on Pro?", "Link your existing DoorDash, Uber Eats or booking page for no extra fee, or connect your point-of-sale so customers order directly on your site. Direct online orders through your POS carry a 5% Lokly fee."],
  ["Can you guarantee I'll rank #1?", "No one can honestly guarantee Google rankings, and we don't. Google decides rankings. We do the work that helps: an active, accurate profile, review replies, and a site built with local SEO best practices."],
  ["What's the free review card?", "When you sign up for Google Management or Pro, we mail you a tap-to-review NFC card. Customers tap it with their phone and your Google review page opens. One card per business; more are available if you want one for every register."],
  ["Does it work for my type of business?", "Yes. Restaurants, barbers and salons, jewelers, auto shops, retail, home services, fitness and more."],
];

const Mark = ({ v }: { v: Avail }) => v === "yes" ? <span className="fx yes" aria-label="Included">✓</span> : v === "soon" ? <span className="fx soon">Coming soon</span> : <span className="fx no" aria-label="Not included">–</span>;

export default function Pricing() {
  return (
    <>
      <section className="pr-hero">
        <div className="wrap">
          <h1 className="sh-title">One monthly price. We handle the marketing.</h1>
          <p className="sh-lead">Send us your links, and we run your Google profile, website and marketing. No contracts.</p>
          <PlanCards />
        </div>
      </section>

      <section className="wrap pr-how">
        <h2 className="sh-h2">How it works</h2>
        <ol className="steps3">
          <li><b>Send us your links</b><span>Your website, Google profile, ordering or booking links, and logo. Takes two minutes.</span></li>
          <li><b>We set it up</b><span>We optimize your profile and, on Pro, build your website. You approve before anything goes live.</span></li>
          <li><b>We run it every week</b><span>Reviews answered, posts and offers published, photos updated, and a report every month.</span></li>
        </ol>
      </section>

      <section className="wrap pr-table">
        <h2 className="sh-h2">What's included</h2>
        <div className="ftable" role="table" aria-label="Plan comparison">
          <div className="frow fhead" role="row"><span role="columnheader">Feature</span><span role="columnheader">Management<small>$25/mo</small></span><span role="columnheader">Pro<small>$99/mo</small></span></div>
          {FEATURES.map(g => (
            <div key={g.group} role="rowgroup">
              <div className="fgroup" role="row"><span role="cell">{g.group}</span></div>
              {g.rows.map(([t, d, a, b]) => (
                <div key={t} className="frow" role="row">
                  <span role="cell"><b>{t}</b><small>{d}</small></span>
                  <span role="cell"><Mark v={a} /></span>
                  <span role="cell"><Mark v={b} /></span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <h2 className="sh-h2 addons-h">Marketing tools</h2>
        <p className="sh-sub">Turn on what you need. "Done for you" means our team runs it today while we finish the automation.</p>
        <div className="mtools">
          {MARKETING_TOOLS.map(t => (
            <div key={t.id} className="mtool">
              <span className={`st ${t.status}`}>{STATUS_LABEL[t.status]}</span>
              <b>{t.name}</b>
              <p>{t.desc}</p>
              <small>{t.included === "local" ? "Included in every plan" : t.included === "pro" ? "Included in Pro" : `Add-on, ${t.price}`}</small>
            </div>
          ))}
        </div>
        <h2 className="sh-h2 addons-h">Add-ons</h2>
        <dl className="menu">
          <div><dt>Lokly Ads</dt><dd className="pr">$149 a month</dd><dd className="ds">We make and run your ads on Instagram, Facebook and Google, pause what isn't working, and send you a monthly results report. Your ad budget is paid directly to the ad platforms. <a href="/start?plan=ads">Add Lokly Ads</a></dd></div>
          <div><dt>NFC review &amp; menu cards</dt><dd className="pr">$13.99 each</dd><dd className="ds">Tap-to-review cards for your counter and tap-to-menu cards for your tables. One review card is free with every plan.</dd></div>
          <div><dt>Postcard mailers</dt><dd className="pr">from ${MAILERS[0].price}</dd><dd className="ds">{MAILERS.map(m => `${m.qty.toLocaleString()} homes $${m.price}`).join(", ")}. Design, printing, postage and a tracked QR code. <a href="/mailers">Design your postcard</a></dd></div>
        </dl>
        <p className="sh-fine">Launch deal: $89 for the first month covers your website build or fix and Google profile setup. Then $25 a month for Google + website management. Cancel anytime.</p>
      </section>

      <section className="wrap narrow pr-faq">
        <h2 className="sh-h2">Questions</h2>
        {FAQ.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p className="muted">{a}</p></details>)}
      </section>

      <section className="sh-end">
        <div className="wrap">
          <h2 className="sh-title sm">See where you stand first.</h2>
          <p className="sh-lead">Get a free report on your Google profile and website in about a minute.</p>
          <a href="/grader" className="btn lime lg">Get my free report</a>
        </div>
      </section>
    </>
  );
}
