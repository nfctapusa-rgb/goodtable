import { ImageResponse } from "next/og";

export const runtime = "edge";

// Branded 1080x1350 image for Lokly's own posts (Instagram portrait, works on Facebook and TikTok photo posts).
// ?bg=<name> puts a stock photo from /public/stock behind the text; without it, the plain navy card.
export async function GET(req: Request) {
  const u = new URL(req.url), p = u.searchParams;
  const head = (p.get("h") ?? "Is your shop invisible on Google?").slice(0, 90);
  const sub = (p.get("s") ?? "Free report in 60 seconds").slice(0, 90);
  const bg = (p.get("bg") ?? "").replace(/[^a-z0-9-]/g, "");
  const fid = (p.get("fid") ?? "").replace(/\D/g, "");
  const cta = (p.get("c") ?? "Free report at lokly.pro").slice(0, 40);
  if (bg || fid) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "sans-serif", color: "#fff" }}>
        <img src={fid ? `${u.origin}/api/featured/img/${fid}` : `${u.origin}/stock/${bg}.jpg`} width={1080} height={1350} style={{ position: "absolute", inset: 0, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(10,18,30,0.15) 0%, rgba(10,18,30,0.05) 35%, rgba(10,18,30,0.88) 72%, rgba(10,18,30,0.96) 100%)" }} />
        <div style={{ position: "absolute", top: 60, left: 64, display: "flex", alignItems: "center", background: "rgba(255,255,255,0.94)", color: "#142133", padding: "14px 26px 14px 18px", borderRadius: 40, fontSize: 40, fontWeight: 800 }}>
          <svg width="34" height="44" viewBox="0 0 24 32" style={{ marginRight: 12 }}><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z" fill="#E30A23" /><circle cx="12" cy="11.5" r="4.6" fill="#fff" /></svg>Lokly
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 70, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 1.02, letterSpacing: -2 }}>{head}</div>
          <div style={{ fontSize: 42, marginTop: 24, color: "#FFD23F" }}>{sub}</div>
          <div style={{ display: "flex", marginTop: 40 }}>
            <div style={{ background: "#FFD23F", color: "#142133", padding: "20px 32px", borderRadius: 16, fontSize: 36, fontWeight: 800 }}>{cta}</div>
          </div>
        </div>
      </div>,
      { width: 1080, height: 1350 },
    );
  }
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#142133", color: "#F4F7F9", padding: 90, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 52, fontWeight: 800 }}>
        <div style={{ width: 44, height: 44, borderRadius: 22, background: "#E30A23", marginRight: 18 }} />Lokly
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 108, fontWeight: 900, lineHeight: 1.02, letterSpacing: -2 }}>{head}</div>
        <div style={{ fontSize: 46, marginTop: 34, color: "#FFD23F" }}>{sub}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 40 }}>
        <div style={{ background: "#FFD23F", color: "#142133", padding: "22px 34px", borderRadius: 18, fontWeight: 800 }}>Comment GRADE</div>
        <div style={{ color: "#9FB0C3" }}>lokly.pro</div>
      </div>
    </div>,
    { width: 1080, height: 1350 },
  );
}
