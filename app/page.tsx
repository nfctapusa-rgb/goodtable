import { SearchHero } from "./ui";

// Real Lokly clients, shown as storefronts on one block. Awning colors are
// ours, not their brand marks.
const BLOCK = [
  { name: "Fire Grill", kind: "Hibachi", awn: "#E5402F", sign: "#FFD23F", ink: "#142133" },
  { name: "Main St. Cuts", kind: "Barbershop", awn: "#142133", sign: "#FFFFFF", ink: "#142133" },
  { name: "Slice House", kind: "Pizza", awn: "#2F6B4F", sign: "#FFFFFF", ink: "#2F6B4F" },
  { name: "Your shop", kind: "Here", awn: "#FFD23F", sign: "#FFFFFF", ink: "#142133", you: true },
  { name: "Corner Jewelry", kind: "Jewelry repair", awn: "#22324A", sign: "#FFD23F", ink: "#142133" },
];

// Named results, same numbers as the /demo/ pitch decks. Google Business
// Profile data, Oct 13 - Nov 30, 2026 vs the same-length period before.
const RESULTS: { label: string; jump: number; what: string; bars: [string, number][]; facts: string[] }[] = [
  { label: "Flamebachi · 225 W 7th St, Downtown LA", jump: 56, what: "Google appearances",
    bars: [["Before", 15667], ["With Lokly", 24397]],
    facts: ["24,397 Google appearances, up from 15,667", "240 direction requests, up from 154", "128 website clicks, up from 92 (+39%)"] },
  { label: "Corleone Pizza · 310 W 7th St, Downtown LA", jump: 64, what: "website clicks from Google",
    bars: [["Before", 50], ["With Lokly", 82]],
    facts: ["82 website clicks from Google, up from 50", "10,841 Google appearances, up from 8,958 (+21%)", "212 customer actions, up from 170 (+25%)"] },
];

const SERVICES: [string, string][] = [
  ["Google Business Profile management", "Weekly posts, a reply to every review, fresh photos, and a monthly email with your numbers."],
  ["Website builds", "A fast site on your own domain, built from your Google profile. Or we fix the one you have."],
  ["NFC Google review cards", "Customers tap their phone and your review page opens."],
  ["NFC and digital menus", "A free online menu, plus tap cards for every table."],
  ["Zip-code postcard mailers", "Postcards to the homes around you, with a tracked QR code."],
];

const SEKURE_LINK = "sms:+13233320577?&body=Hi%2C%20I%27d%20like%20the%20free%20card-processing%20rate%20check.";
// TODO: swap in the Lendavo (Credit Suite) referral link.
const LENDAVO_LINK = "#lendavo-link-coming";

const WEEK: [string, string][] = [
  ["Mon", "Your weekly offer goes up on Google"],
  ["Tue", "New reviews get a personal reply"],
  ["Wed", "Fresh photos added to your profile"],
  ["Thu", "New reviews get a personal reply"],
  ["Fri", "Weekend post: hours, specials, what's new"],
  ["Sat", "New reviews get a personal reply"],
  ["Sun", "Quiet. Hours stay accurate."],
];

export default function Home() {
  return (
    <>
      <section className="sh-hero">
        <div className="wrap">
          <a href="/launch" className="promo"><b>Launch deal</b><span>Website + Google setup for $89, then $25/mo. <u>See your plan</u></span></a>
          <h1 className="sh-title">Get found. Get paid. Get funded.</h1>
          <p className="sh-lead">We help local shops get found on Google, get paid for less, and get funded. Your website and Google profile, done for you every week. No call center, no long contract.</p>
          <SearchHero cta="Check my business" />
          <p className="sh-note">Free report in about a minute. No sign-up.</p>
        </div>
        <div className="street" aria-label="Storefronts of businesses that work with Lokly">
          <div className="block">
            {BLOCK.map(s => (
              <div key={s.name} className={`shop ${s.you ? "you" : ""}`} style={{ ["--awn" as string]: s.awn, ["--sign" as string]: s.sign, ["--sink" as string]: s.ink }}>
                {s.you && <span className="pin" aria-hidden="true" />}
                <div className="sign"><b>{s.name}</b></div>
                <div className="awning" aria-hidden="true" />
                <div className="front"><span className="window" /><span className="door" /><span className="window" /></div>
                <small>{s.kind}</small>
              </div>
            ))}
          </div>
          <div className="curb" aria-hidden="true" />
        </div>
      </section>

      <section className="wrap sh-results">
        <h2 className="sh-h2">Real numbers from shops we manage.</h2>
        <p className="sh-sub">Two takeout spots on 7th Street in Downtown LA. Google's own data, Oct 13 to Nov 30, 2026, compared with the same stretch before we started. <a href="/results">See all results</a>.</p>
        <div className="res-grid">
          {RESULTS.map(r => (
            <article key={r.label} className="res">
              <p className="res-kind">{r.label}</p>
              <p className="res-big"><b>+{r.jump}%</b> <span>{r.what}</span></p>
              <div className="res-bars" aria-label={`${r.what}: ${r.bars.map(([m, v]) => `${m} ${v.toLocaleString()}`).join(", ")}`}>
                {r.bars.map(([m, v], i) => <div key={m}><i style={{ height: `${(v / Math.max(...r.bars.map(x => x[1]))) * 100}%` }} className={i === r.bars.length - 1 ? "on" : ""} /><small>{m}</small></div>)}
              </div>
              <ul className="res-facts">{r.facts.map(f => <li key={f}>{f}</li>)}</ul>
            </article>
          ))}
        </div>
        <p className="sh-fine">Source: Google Business Profile performance data. Google decides rankings. Every business is different, so results aren't guaranteed.</p>
      </section>

      <section className="sh-week">
        <div className="wrap">
          <h2 className="sh-h2">A week on your Google profile.</h2>
          <p className="sh-sub">This is the Google Management plan. You keep running the shop; we keep your profile active and accurate.</p>
          <ol className="cal">
            {WEEK.map(([d, t]) => <li key={d}><b>{d}</b><span>{t}</span></li>)}
          </ol>
        </div>
      </section>

      <section className="wrap sh-plans">
        <h2 className="sh-h2">Pick what you need.</h2>
        <dl className="menu">
          <div className="pop"><dt>Launch deal</dt><dd className="pr">$89, then $25/mo</dd><dd className="ds"><span className="tag">Most shops start here</span> First month: we build your website, or fix the one you have, and set up your Google profile. After that it's <b>$25 a month</b> and we keep both updated. <b>Free NFC review card</b>. <a href="/launch">See your plan</a></dd></div>
          <div><dt>Google management</dt><dd className="pr">$25 a month</dd><dd className="ds">Already have a site you like? Review replies, weekly posts and offers, fresh photos, and a monthly email with your numbers. Free NFC review card.</dd></div>
          <div><dt>Lokly Pro</dt><dd className="pr">$99 a month</dd><dd className="ds">Management plus your website, online ordering, a live analytics dashboard and our marketing tools.</dd></div>
        </dl>
        <p className="sh-fine">Month to month. Cancel anytime. <a href="/pricing">See everything included</a></p>
      </section>

      <section className="wrap sh-plans">
        <h2 className="sh-h2">Everything we do.</h2>
        <dl className="menu">
          {SERVICES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd className="ds">{d}</dd></div>)}
        </dl>
        <p className="sh-fine"><a href="/pricing">Prices and add-ons</a> · <a href="/menu">Free menu</a> · <a href="/mailers">Postcards</a></p>
      </section>

      <section className="wrap sh-results" id="payments-funding">
        <h2 className="sh-h2">Payments &amp; funding.</h2>
        <p className="sh-sub">Two free checks for shop owners, through partners we trust.</p>
        <div className="res-grid">
          <article className="res">
            <p className="res-kind">Get paid for less</p>
            <p className="res-big"><b>$250</b> <span>if our partner beats your rate and you switch</span></p>
            <ul className="res-facts"><li>Free card-processing rate check</li><li>Send us one recent statement</li><li>No switch, no cost</li></ul>
            <a className="btn dark" href={SEKURE_LINK}>Check my rate</a>
          </article>
          <article className="res">
            <p className="res-kind">Get funded</p>
            <p className="res-big"><b>Free</b> <span>funding blueprint + D&amp;B business credit report</span></p>
            <ul className="res-facts"><li>See what funding you qualify for</li><li>Your Dun &amp; Bradstreet business credit report</li><li>No cost to check</li></ul>
            <a className="btn dark" href={LENDAVO_LINK}>Get my blueprint</a>
          </article>
        </div>
        <p className="sh-fine">Lokly earns a referral commission from these partners, at no extra cost to you.</p>
      </section>

      <section className="sh-end">
        <div className="wrap">
          <h2 className="sh-title sm">A real person, not a call center.</h2>
          <p className="sh-lead">We set everything up for you, wherever you are, and you can text us anytime your hours or specials change.</p>
          <SearchHero cta="Check my business" />
        </div>
      </section>
    </>
  );
}
