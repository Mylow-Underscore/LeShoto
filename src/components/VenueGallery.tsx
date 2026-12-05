"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { COLORS } from "@/constants";
import { VENUE_LEAD_PHOTO, VENUE_PHOTOS, type VenuePhoto } from "@/constants/venueGallery";
import { shotoImageLoader } from "@/lib/imageLoader";

const MAPS_URL = "https://maps.app.goo.gl/8CuAYGPsSCtbWd1UA";

function VenueImage({ photo, sizes, priority = false }: {
  photo: VenuePhoto;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div style={{ position: "relative", aspectRatio: "3 / 2", overflow: "hidden", background: COLORS.panel }}>
      <Image
        loader={shotoImageLoader}
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        style={{ objectFit: "cover", transition: "transform .5s ease" }}
      />
    </div>
  );
}

export function VenueGallery() {
  return (
    <section id="le-lieu" aria-labelledby="venue-title" style={{ background: COLORS.black, padding: "96px 24px", borderTop: `1px solid ${COLORS.border}` }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} style={{ maxWidth: 760, marginBottom: 48 }}>
          <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".35em", textTransform: "uppercase", fontWeight: 800, margin: "0 0 14px" }}>— Le Shoto, en vrai</p>
          <h2 id="venue-title" style={{ fontSize: "clamp(38px, 6vw, 72px)", lineHeight: .95, letterSpacing: "-.045em", textTransform: "uppercase", margin: "0 0 24px" }}>Un café manga au cœur de Carcassonne.</h2>
          <p style={{ color: COLORS.muted, fontSize: 16, lineHeight: 1.75, margin: 0 }}>Ici, on entre pour trouver un manga, une boisson ou un moment de calme — et on reste pour l’ambiance. De la devanture aux canapés, chaque espace est pensé pour lire, échanger et prendre son temps.</p>
        </motion.div>

        <article className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.25fr_.75fr]" style={{ marginBottom: 48 }}>
          <motion.figure initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} style={{ margin: 0, border: `1px solid ${COLORS.border}` }}>
            <VenueImage photo={VENUE_LEAD_PHOTO} sizes="(max-width: 1024px) 100vw, 62vw" />
          </motion.figure>
          <motion.div initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} style={{ background: COLORS.deepInk, border: `1px solid ${COLORS.border}`, padding: "clamp(24px, 4vw, 44px)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".3em", textTransform: "uppercase", fontWeight: 800, margin: "0 0 16px" }}>Bienvenue au Shoto</p>
            <h3 style={{ fontSize: "clamp(28px, 4vw, 44px)", lineHeight: 1, margin: "0 0 20px", letterSpacing: "-.03em" }}>{VENUE_LEAD_PHOTO.title}</h3>
            <p style={{ color: COLORS.muted, lineHeight: 1.75, margin: "0 0 28px" }}>{VENUE_LEAD_PHOTO.description}</p>
            <address style={{ color: COLORS.white, fontStyle: "normal", fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>23 rue Georges Clémenceau<br />11000 Carcassonne</address>
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignSelf: "flex-start", background: COLORS.accent, color: COLORS.white, padding: "13px 18px", textDecoration: "none", fontSize: 12, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase" }}>Venir au Shoto →</a>
          </motion.div>
        </article>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {VENUE_PHOTOS.map((photo, index) => (
            <motion.figure key={photo.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: index * .06 }} style={{ margin: 0, background: COLORS.deepInk, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
              <VenueImage photo={photo} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
              <figcaption style={{ padding: 22 }}>
                <h3 style={{ color: COLORS.white, fontSize: 20, margin: "0 0 10px" }}>{photo.title}</h3>
                <p style={{ color: COLORS.muted, fontSize: 13, lineHeight: 1.65, margin: 0 }}>{photo.description}</p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
