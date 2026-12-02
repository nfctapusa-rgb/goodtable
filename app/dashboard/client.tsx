"use client";
import { useState } from "react";

export function RescanButton({ businessId }: { businessId: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button className="btn lime sm" disabled={busy} onClick={async () => {
        setBusy(true); setErr(null);
        const r = await fetch("/api/rescan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId }) });
        if (r.ok) location.reload(); else { setErr((await r.json()).error); setBusy(false); }
      }}>{busy ? "Scanning…" : "Scan again"}</button>
      {err && <em className="bad">{err}</em>}
    </>
  );
}

export function BizSwitcher({ list, current }: { list: { id: string; name: string }[]; current: string }) {
  return (
    <div className="switcher">
      <a href="/" className="logo"><span className="mark" />Lokly</a>
      <select value={current} onChange={e => e.target.value === "new" ? (location.href = "/grader") : (location.href = `/dashboard?b=${e.target.value}`)}>
        {list.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        <option value="new">+ Add a business</option>
      </select>
    </div>
  );
}

type Step = { key: string; title: string; fix: string; who: "team" | "owner"; kind: string };
export function AskLokly({ businessId, hasScan, autoFix }: { businessId: string; hasScan: boolean; autoFix?: boolean }) {
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState<"plan" | "fix" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ goal: string; summary: string; steps: Step[]; wins: string[] } | null>(null);
  const [fixed, setFixed] = useState<number | null>(null);
  const call = async (body: object) => {
    const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessId, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error ?? "Something went wrong.");
    return j;
  };
  async function ask(g: string) {
    setBusy("plan"); setErr(null); setFixed(null);
    try { setPlan(await call({ goal: g })); } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }
  async function fix() {
    setBusy("fix"); setErr(null);
    try { const j = await call({ action: "fix", goal: plan?.goal, keys: plan?.steps.map(s => s.key) }); setFixed(j.added); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }
  const IDEAS = ["I need 20 more customers this month", "Get more Google reviews", "Show up when people ask ChatGPT"];
  return (
    <div className="card ask" id="ask">
      <b className="ask-t">Ask Lokly to grow your business</b>
      <p className="muted small">Tell us what you want to accomplish. We'll build a plan from your real numbers.</p>
      {!hasScan ? <p className="small">Run a scan first (below) so Lokly has your numbers.</p> : (
        <form onSubmit={e => { e.preventDefault(); if (goal.trim()) ask(goal.trim()); }} className="ask-f">
          <input value={goal} onChange={e => setGoal(e.target.value)} maxLength={300} placeholder="What do you want to accomplish?" aria-label="Your goal" />
          <button className="btn dark sm" disabled={!!busy || !goal.trim()}>{busy === "plan" ? "Thinking…" : "Ask"}</button>
        </form>)}
      {hasScan && !plan && <div className="ask-ideas">{IDEAS.map(i => <button key={i} className="chip" disabled={!!busy} onClick={() => { setGoal(i); ask(i); }}>{i}</button>)}</div>}
      {autoFix && !plan && hasScan && <p className="small"><button className="link" onClick={() => ask("Fix everything from my morning report")}>Show my plan from this morning's report →</button></p>}
      {err && <p className="err-note">{err}</p>}
      {plan && (
        <div className="ask-plan">
          <p className="eyebrow">Growth plan for “{plan.goal}”</p>
          <p>{plan.summary}</p>
          {plan.steps.length > 0 && <ol>{plan.steps.map(s => <li key={s.key}><b>{s.title}</b><span className="muted small">{s.fix}{s.who === "owner" ? " (needs you)" : ""}</span></li>)}</ol>}
          {plan.wins.length > 0 && <p className="small good">{plan.wins.join(" ")}</p>}
          {plan.steps.length > 0 && (fixed != null
            ? <p className="ok-note">Done. {fixed} fixes are on your Lokly team's list. You'll see each one in "What we did for you" as it's finished.</p>
            : <button className="btn lime" disabled={!!busy} onClick={fix}>{busy === "fix" ? "Starting…" : "Fix everything →"}</button>)}
        </div>
      )}
    </div>
  );
}
