import { googleStats } from "./leadsnap";
import { growthScore, type GrowthScore } from "./growth";

/**
 * One list of facts about a business, built only from data Lokly already has:
 * its saved scans, Google stats (LeadSnap), rank-grid scans and posts.
 * Ask Lokly and Lokly Radar both read from this, so they never disagree and never invent numbers.
 */
export type Kind = "problem" | "opportunity" | "win";
export interface Item {
  key: string;          // stable id, used for the task created by "Fix everything"
  kind: Kind;
  title: string;        // one plain sentence with the real number in it
  fix: string;          // what Lokly (or the owner) does about it
  who: "team" | "owner";
  weight: number;       // higher = more important
}
export interface Signals {
  biz: { id: string; name: string; plan: string };
  growth: GrowthScore | null;
  score: number | null; scoreDelta: number | null;
  reviews: number | null; reviewsDelta: number | null; rating: number | null; unreplied: number | null;
  callsChange: number | null; appearancesChange: number | null;
  rank: { query: string; position: number | null; leader?: { name: string; reviews: number } } | null;
  gridAvg: number | null; gridTop3: number | null; gridKeyword: string | null;
  daysSincePost: number | null;
  scannedAt: string | null;
  items: Item[];
}

const days = (d: string | Date) => Math.floor((Date.now() - new Date(d).getTime()) / 864e5);

export async function signalsFor(sql: any, biz: any): Promise<Signals> {
  const q = async <T = any>(p: Promise<T>, fb: T) => { try { return await p; } catch { return fb; } };
  const reports = await q(sql`SELECT score, data, created_at FROM reports WHERE business_id = ${biz.id} ORDER BY created_at DESC LIMIT 2`, [] as any[]);
  const [latest, prev] = reports;
  const d = latest?.data ?? null;
  const growth: GrowthScore | null = d ? (d.growth ?? growthScore(d.checks ?? [], d.rankings ?? [], d.profile)) : null;
  const gs = biz.leadsnap_id ? await q(googleStats(biz.leadsnap_id), null) : null;
  const [grid] = await q(sql`SELECT keyword, avg, top3 FROM rank_scans WHERE business_id = ${biz.id} ORDER BY created_at DESC LIMIT 1`, [] as any[]);
  const [post] = await q(sql`SELECT max(scheduled_for) AS at FROM posts WHERE business_id = ${biz.id} AND status IN ('scheduled','approved','published') AND scheduled_for <= now()`, [] as any[]);

  const reviews = gs?.reviews?.count ?? d?.profile?.reviews ?? null;
  const prevReviews = prev?.data?.profile?.reviews ?? null;
  const rk = (d?.rankings ?? [])[0] ?? null;
  const s: Signals = {
    biz: { id: biz.id, name: biz.name, plan: biz.plan },
    growth, score: latest?.score ?? null, scoreDelta: latest && prev ? latest.score - prev.score : null,
    reviews, reviewsDelta: reviews != null && prevReviews != null ? reviews - prevReviews : null,
    rating: gs?.reviews?.rating ?? d?.profile?.rating ?? null, unreplied: gs?.reviews?.unreplied ?? null,
    callsChange: gs?.calls?.change_pct ?? null, appearancesChange: gs?.appearances?.change_pct ?? null,
    rank: rk ? { query: rk.query, position: rk.position, leader: rk.leader } : null,
    gridAvg: grid?.avg ?? null, gridTop3: grid?.top3 ?? null, gridKeyword: grid?.keyword ?? null,
    daysSincePost: post?.at ? days(post.at) : null,
    scannedAt: latest?.created_at ? new Date(latest.created_at).toISOString() : null,
    items: [],
  };
  s.items = itemsFrom(s, d?.checks ?? []);
  return s;
}

export function itemsFrom(s: Signals, checks: any[]): Item[] {
  const out: Item[] = [];
  const add = (x: Item) => out.push(x);
  const failed = (id: string) => checks.some(c => c.id === id && c.status === "fail");

  if (s.unreplied) add({ key: "reviews-reply", kind: "problem", weight: 9, who: "team",
    title: `${s.unreplied} Google review${s.unreplied > 1 ? "s are" : " is"} waiting for a reply.`,
    fix: "Reply to every open review in your voice." });
  const lead = s.rank?.leader;
  if (lead && s.reviews != null && lead.reviews - s.reviews >= 10) add({ key: "reviews-gap", kind: "opportunity", weight: 8, who: "owner",
    title: `${lead.name} has ${lead.reviews - s.reviews} more Google reviews than you (${lead.reviews} vs ${s.reviews}).`,
    fix: "Ask happy customers for reviews with your review card and link. We'll send you a ready-to-text message." });
  if (s.rank && s.rank.position !== 1) add({ key: "rank", kind: "problem", weight: 8, who: "team",
    title: s.rank.position ? `You're #${s.rank.position} on Google Maps for “${s.rank.query}”.` : `You're not in the top results on Google Maps for “${s.rank.query}”.`,
    fix: "Tune your Google categories, description and weekly posts for this search." });
  if (s.gridAvg != null && s.gridAvg > 5 && s.gridKeyword) add({ key: "grid", kind: "problem", weight: 6, who: "team",
    title: `Across your area you average #${Math.round(s.gridAvg)} for “${s.gridKeyword}”${s.gridTop3 != null ? `, top 3 in ${s.gridTop3} spots` : ""}.`,
    fix: "Add local content for the neighborhoods where you rank lowest." });
  if (s.daysSincePost != null && s.daysSincePost >= 7) add({ key: "post", kind: "problem", weight: 7, who: "team",
    title: `Nothing has been posted for you in ${s.daysSincePost} days.`, fix: "Post this week's offer to Google and social." });
  if (s.callsChange != null && s.callsChange <= -10) add({ key: "calls-down", kind: "problem", weight: 7, who: "team",
    title: `Calls from Google are down ${Math.abs(s.callsChange)}% vs the previous 30 days.`, fix: "Refresh your offer, photos and hours so you show up for more searches." });
  if (s.callsChange != null && s.callsChange >= 10) add({ key: "calls-up", kind: "win", weight: 3, who: "team",
    title: `Calls from Google are up ${s.callsChange}% vs the previous 30 days.`, fix: "Keep the weekly posts and review replies going." });
  if (s.reviewsDelta != null && s.reviewsDelta > 0) add({ key: "reviews-new", kind: "win", weight: 2, who: "team",
    title: `You got ${s.reviewsDelta} new Google review${s.reviewsDelta > 1 ? "s" : ""} since your last scan.`, fix: "We'll reply to each one." });

  const checkItem = (id: string, key: string, kind: Kind, weight: number, who: Item["who"], title: string, fix: string) =>
    failed(id) && add({ key, kind, weight, who, title, fix });
  checkItem("ai-bots", "ai-bots", "problem", 7, "team", "Your website blocks AI assistants like ChatGPT or Claude from reading it.", "Update your robots.txt so AI assistants can read and recommend you.");
  checkItem("schema", "schema", "opportunity", 6, "team", "Your website has no business schema, so Google and AI assistants guess your details.", "Add structured data with your hours, address and services.");
  checkItem("faq", "faq", "opportunity", 4, "team", "Your website has no FAQ, the text AI assistants quote most.", "Write an FAQ page from your real customer questions.");
  checkItem("gbp-desc", "gbp-desc", "opportunity", 5, "team", "Your Google profile has no description.", "Write a keyword-rich description for your profile.");
  checkItem("gbp-photos", "gbp-photos", "opportunity", 4, "team", "Your Google profile has fewer than 10 photos.", "Add fresh photos to your profile every week.");
  checkItem("gbp-hours", "gbp-hours", "problem", 6, "team", "Your Google profile has no hours, so you miss “open now” searches.", "Set your hours on Google.");
  checkItem("cta", "cta", "problem", 5, "team", "Your website has no clear Order, Book or Call button.", "Add a tap-to-call and order/book button to every page.");
  checkItem("viewport", "viewport", "problem", 5, "team", "Your website isn't set up for phones.", "Make your site mobile friendly.");
  checkItem("has-site", "has-site", "problem", 6, "team", "You don't have a website.", "Build your site with online ordering or booking.");

  return out.sort((a, b) => b.weight - a.weight);
}

/** The three things worth telling an owner this morning: lead with a problem, include an opportunity, end on a win if there is one. */
export function morningThree(items: Item[]): Item[] {
  const pick = (k: Kind) => items.filter(i => i.kind === k);
  const out: Item[] = [];
  const take = (x?: Item) => x && !out.includes(x) && out.push(x);
  take(pick("problem")[0]); take(pick("opportunity")[0]); take(pick("win")[0]);
  for (const x of items) if (out.length < 3) take(x);
  return out.slice(0, 3);
}
