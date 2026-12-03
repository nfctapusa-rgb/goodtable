"use client";
import { useState } from "react";

async function shrink(file: File, max = 1400, q = 0.82): Promise<string> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}

export function FeatureForm() {
  const [t0] = useState(() => Date.now());
  const [f, setF] = useState({ business: "", name: "", email: "", instagram: "", city: "", story: "", photo: "", consent: false, website: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  const set = (k: string, v: any) => setF(x => ({ ...x, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setState("busy");
    const r = await fetch("/api/featured", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, t: Date.now() - t0 }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something went wrong. Try again."); setState("idle"); return; }
    setState("done");
  }
  if (state === "done") return <div className="note"><b>Got it, thank you!</b> We'll let you know by email if your photo is picked. While you wait, see how your Google profile scores: <a href="/grader">get your free report</a>.</div>;
  return (
    <form className="form" onSubmit={submit}>
      <label className="me-up ft-photo">{f.photo ? <img src={f.photo} alt="Your photo" /> : <span>+ Add a photo</span>}
        <input type="file" accept="image/*" hidden onChange={async e => { const file = e.target.files?.[0]; if (file) set("photo", await shrink(file)); }} /></label>
      <label>Business name<input required value={f.business} onChange={e => set("business", e.target.value)} /></label>
      <label>Your email<input required type="email" value={f.email} onChange={e => set("email", e.target.value)} autoComplete="email" /></label>
      <label>Instagram handle (so we can tag you)<input value={f.instagram} onChange={e => set("instagram", e.target.value)} placeholder="@yourshop" /></label>
      <label>City or neighborhood<input value={f.city} onChange={e => set("city", e.target.value)} placeholder="Koreatown, LA" /></label>
      <label>One line about the photo (optional)<input value={f.story} onChange={e => set("story", e.target.value)} maxLength={400} placeholder="Our Friday birria special" /></label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={e => set("website", e.target.value)} style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }} />
      <label className="ft-consent"><input type="checkbox" checked={f.consent} onChange={e => set("consent", e.target.checked)} /> <span>I own this photo and let Lokly post it on Instagram, Facebook and lokly.pro with my business name.</span></label>
      <button className="btn dark" disabled={state === "busy" || !f.photo}>{state === "busy" ? "Sending…" : "Send my photo"}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
