import { PLANS } from "@/lib/plans";

// Plan picker. Buttons lead to onboarding (/start), where the owner links
// their website and info before checkout.
export function PlanCards({ context, compact }: { context?: { businessName?: string; website?: string | null; placeId?: string | null }; compact?: boolean }) {
  const q = (plan: string) => {
    const p = new URLSearchParams({ plan });
    if (context?.businessName) p.set("name", context.businessName);
    if (context?.website) p.set("website", context.website);
    if (context?.placeId) p.set("place", context.placeId);
    return `/start?${p}`;
  };
  return (
    <>
      <div className="plancard hl" style={{marginBottom:16}}>
        <h3 className="pname">Launch deal</h3>
        <div className="price"><b>$89</b><span> first month</span></div>
        <p className="pnote">Then $25/mo for Google + website management</p>
        <p className="pblurb">We build your website, or fix the one you have, and set up Google, Bing, Apple Maps and AI search. After month one it's $25 a month and we keep both updated. Free NFC review card.</p>
        <a className="btn lime wide" href="/launch">See your Launch deal</a>
      </div>
      <div className={`plans ${compact ? "compact" : ""}`}>
        {PLANS.filter(p => !p.addon && p.id !== "site").map(p => (
          <div key={p.id} className={`plancard ${p.highlight ? "hl" : ""}`}>
            <h3 className="pname">{p.name}</h3>
            <div className="price"><b>${p.price}</b><span>{p.interval === "month" ? " a month" : " one-time"}</span></div>
            {p.id === "site" && <p className="pnote">3 months of management free, then $39/mo</p>}
            {p.id === "local" && <p className="pnote">For shops happy with their website</p>}
            <p className="pblurb">{p.blurb}</p>
            <a className={`btn ${p.highlight ? "lime" : "dark"} wide`} href={q(p.id)}>{p.cta}</a>
          </div>
        ))}
      </div>
      <p className="tiny muted center agree">Month to month, cancel anytime. Rankings are set by Google and aren't guaranteed.</p>
    </>
  );
}
