import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/footer";
import { COLORS } from "@/constants";

/** Marque visuellement une information juridique à compléter avant mise en ligne. */
export function ACompleter({ children }: { children: ReactNode }) {
  return (
    <mark style={{ background: "rgba(240,192,64,.14)", color: COLORS.gold, padding: "0 5px", borderRadius: 3, fontWeight: 700 }}>
      {children}
    </mark>
  );
}

export function LegalShell({ kicker, title, intro, children }: {
  kicker: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div style={{ minHeight: "100vh", background: COLORS.black, color: COLORS.white, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <Navbar />
      <main style={{ padding: "150px 24px 90px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".35em", textTransform: "uppercase", fontWeight: 800, margin: "0 0 18px" }}>{kicker}</p>
          <h1 style={{ margin: "0 0 26px", fontSize: "clamp(36px, 6vw, 60px)", lineHeight: .95, letterSpacing: "-.04em", textTransform: "uppercase", fontWeight: 900 }}>{title}</h1>
          {intro ? <p style={{ color: COLORS.muted, fontSize: 15, lineHeight: 1.8, margin: "0 0 42px" }}>{intro}</p> : null}
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function Article({ n, title, children }: { n: string | number; title: string; children: ReactNode }) {
  return (
    <section>
      <h2 style={{ margin: "0 0 10px", fontSize: 19, fontWeight: 800 }}>
        <span style={{ color: COLORS.accent, marginRight: 10 }}>{n}.</span>
        {title}
      </h2>
      <div style={{ color: "#C9C6DA", fontSize: 14.5, lineHeight: 1.85, display: "flex", flexDirection: "column", gap: 10 }}>
        {children}
      </div>
    </section>
  );
}

export function ContactLink() {
  return (
    <a href="mailto:leshotomangashop@gmail.com" style={{ color: COLORS.accent, textDecoration: "underline" }}>
      leshotomangashop@gmail.com
    </a>
  );
}