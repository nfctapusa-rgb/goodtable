"use client";
import { useEffect, useState } from "react";

type R = { id: string; name: string; address: string; website: string | null };

// Launch Package finder: the owner types their business, picks it, and gets their personal deck.
export default function LaunchFinder() {
  const [q, setQ] = useState(""); const [res, setRes] = useState<R[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.trim().length < 3) { setRes([]); return; }
    const t = setTimeout(async () => {
      setBusy(true);
      try { const j = await fetch(`/api/places?q=${encodeURIComponent(q)}`).then(r => r.json()); setRes(j.results ?? []); } catch { setRes([]); }
      setBusy(false);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "56px 20px 80px", fontFamily: "Archivo, Arial, sans-serif" }}>
      <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontWeight: 400, fontSize: "clamp(2.2rem,7vw,3.4rem)", lineHeight: 1.05, margin: 0 }}>See your Launch Package</h1>
      <p style={{ fontSize: "1.1rem", lineHeight: 1.5, color: "#5A514A", margin: "16px 0 28px" }}>
        Type your business name. We'll check your Google profile and website and show you exactly what we'd fix. Holiday deal through Jan 1: free website build or website optimization plus Google setup, all for $89, then $25/mo.
      </p>
      <label htmlFor="biz" style={{ fontWeight: 700, display: "block", marginBottom: 8 }}>Business name and city</label>
      <input id="biz" value={q} onChange={e => setQ(e.target.value)} placeholder="e.g. Aunt Eleanor's Los Angeles" autoComplete="organization"
        style={{ width: "100%", fontSize: "1.1rem", padding: "16px 18px", border: "2px solid #221E1C", borderRadius: 6 }} />
      {busy && <p style={{ color: "#5A514A" }}>Searching Google…</p>}
      <ul style={{ listStyle: "none", padding: 0, margin: "16px 0 0", display: "grid", gap: 10 }}>
        {res.map(r => (
          <li key={r.id}>
            <a href={`/launch/${encodeURIComponent(r.id)}`} style={{ display: "block", padding: "16px 18px", border: "1px solid #D9CDBB", borderRadius: 6, color: "#221E1C", textDecoration: "none", background: "#FBF6EC" }}>
              <b>{r.name}</b><br /><span style={{ color: "#5A514A", fontSize: ".95rem" }}>{r.address}</span><br />
              <span style={{ fontSize: ".9rem", color: "#1F7A4D", fontWeight: 700 }}>{r.website ? "Has a website: $89 Launch" : "No website: free build, $89 Launch"}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
