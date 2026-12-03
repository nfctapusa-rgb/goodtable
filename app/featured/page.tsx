import { FeatureForm } from "./form";
import { IG, FB } from "@/lib/social-links";
export const metadata = { title: "Get your business featured | Lokly", description: "Send us a photo of your shop, food or work and we may feature your business on Lokly's Instagram and Facebook. Free." };
export default function Featured() {
  const ig = IG(), fb = FB();
  return (
    <main className="narrow">
      <section className="hero authbox">
        <h1>Get your business featured</h1>
        <p className="muted">Send a photo of your shop, your food or your work. Each week we share local businesses on Lokly's Instagram and Facebook and tag you. It's free.</p>
        {(ig || fb) && <p className="ft-follow">{ig && <a className="btn dark sm" href={ig} target="_blank" rel="noreferrer">Follow us on Instagram</a>}{fb && <a className="btn ghost sm" href={fb} target="_blank" rel="noreferrer">Follow on Facebook</a>}</p>}
        <FeatureForm />
      </section>
    </main>
  );
}
