import type { Check } from "./checks";
import type { Ranking } from "./places";

/**
 * Local Growth Score: one 0-100 number plus sub-scores, built only from what the
 * grader actually measured. A sub-score with nothing measured is null (shown as "—"),
 * never guessed.
 */
export type Pillar = "google" | "reviews" | "website" | "maps" | "ai" | "social";
export interface GrowthScore {
  overall: number | null;
  pillars: Record<Pillar, number | null>;
  reasons: { pillar: Pillar; text: string }[];
}

export const PILLAR_LABEL: Record<Pillar, string> = {
  google: "Google profile", reviews: "Reviews", website: "Website", maps: "Maps ranking", ai: "AI search", social: "Social",
};

// Signals that decide whether ChatGPT, Claude, Perplexity and Gemini can read, trust and quote a business.
const AI_IDS = ["ai-bots", "ssr", "schema", "faq", "words", "about", "robots", "gbp-desc", "gbp-reviews", "gbp-site"];
const REVIEW_IDS = ["gbp-reviews", "gbp-rating"];
const SOCIAL_IDS = ["social", "og-title", "og-desc", "og-image"];

function pct(checks: Check[]) {
  const s = checks.filter(c => c.status !== "unknown");
  const max = s.reduce((a, c) => a + c.weight, 0);
  if (!max) return null;
  return Math.round((s.filter(c => c.status === "pass").reduce((a, c) => a + c.weight, 0) / max) * 100);
}

function rankPct(rankings: Ranking[]) {
  if (!rankings.length) return null;
  const pts = rankings.map(r => r.position == null ? 0 : r.position <= 3 ? 100 : r.position <= 5 ? 70 : r.position <= 10 ? 40 : 15);
  return Math.round(pts.reduce((a, b) => a + b, 0) / pts.length);
}

export function growthScore(checks: Check[], rankings: Ranking[], profile?: { reviews?: number; rating?: number | null } | null): GrowthScore {
  const by = (ids: string[]) => checks.filter(c => ids.includes(c.id));
  const pillars: Record<Pillar, number | null> = {
    google: pct(checks.filter(c => c.section === "local" && !REVIEW_IDS.includes(c.id))),
    reviews: pct(by(REVIEW_IDS)),
    website: pct(checks.filter(c => c.section !== "local" && c.id !== "ai-bots" && !SOCIAL_IDS.includes(c.id))),
    maps: rankPct(rankings),
    ai: pct(by(AI_IDS)),
    social: pct(by(SOCIAL_IDS)),
  };
  const vals = Object.values(pillars).filter((v): v is number => v != null);
  const overall = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;

  const failed = (id: string) => checks.find(c => c.id === id)?.status === "fail";
  const reasons: GrowthScore["reasons"] = [];
  const add = (pillar: Pillar, text: string) => reasons.push({ pillar, text });

  if (failed("gbp")) add("google", "You don't have a Google Business Profile we could find, so you're missing from Maps.");
  for (const r of rankings) {
    if (r.position === 1) continue;
    const ahead = r.position ? r.position - 1 : r.top.length;
    if (ahead > 0) add("maps", r.position ? `${ahead} competitor${ahead > 1 ? "s" : ""} outrank you for “${r.query}”.` : `You're not in the top ${r.top.length} for “${r.query}”.`);
    break;
  }
  const lead = rankings.find(r => r.position !== 1 && r.leader)?.leader;
  if (lead && profile && lead.reviews - (profile.reviews ?? 0) >= 10) add("reviews", `${lead.name} has ${lead.reviews - (profile.reviews ?? 0)} more Google reviews than you (${lead.reviews} vs ${profile.reviews ?? 0}).`);
  else if (failed("gbp-reviews") && profile) add("reviews", `You have ${profile.reviews ?? 0} Google reviews. Businesses that win the map usually have 50+.`);
  if (failed("gbp-rating") && profile?.rating) add("reviews", `Your rating is ${profile.rating} stars. Many customers filter out anything under 4.5.`);
  if (failed("ai-bots")) add("ai", `Your website blocks AI crawlers (${checks.find(c => c.id === "ai-bots")?.found?.replace(/^Blocked: /, "")}), so those assistants can't read or recommend you.`);
  if (failed("schema")) add("ai", "Your website has no business schema, so Google and AI assistants have to guess your hours, address and services.");
  if (failed("ssr")) add("ai", "Your website looks empty to crawlers that don't run JavaScript, including most AI assistants.");
  if (failed("faq")) add("ai", "There's no FAQ on your site, which is the text AI assistants most often quote.");
  if (failed("has-site")) add("website", "You don't have a website, so customers can't order or book from you directly.");
  if (failed("cta")) add("website", "Your website has no clear Order, Book or Call button.");
  if (failed("viewport")) add("website", "Your website isn't set up for phones, where most local searches happen.");
  if (failed("gbp-hours")) add("google", "Your Google profile has no hours, so you drop out of “open now” searches.");
  if (failed("gbp-photos")) add("google", "Your Google profile has fewer than 10 photos.");
  if (failed("gbp-desc")) add("google", "Your Google profile has no description.");
  if (failed("social")) add("social", "Your website doesn't link to any social profiles.");

  // At most two reasons per area so one weak spot doesn't crowd out the rest.
  const seen: Partial<Record<Pillar, number>> = {};
  const picked = reasons.filter(x => (seen[x.pillar] = (seen[x.pillar] ?? 0) + 1) <= 2);
  return { overall, pillars, reasons: picked.slice(0, 5) };
}
