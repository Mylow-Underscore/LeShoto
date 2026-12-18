"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { VENUE_LEAD_PHOTO, VENUE_PHOTOS, type VenuePhoto } from "@/constants/venueGallery";
import { shotoImageLoader } from "@/lib/imageLoader";

const MAPS_URL = "https://maps.app.goo.gl/8CuAYGPsSCtbWd1UA";

function VenueImage({ photo, sizes, priority = false }: {
  photo: VenuePhoto;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-[3/2] overflow-hidden bg-[#1A1A26]">
      <Image
        loader={shotoImageLoader}
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        className="object-cover [transition:transform_.5s_ease]"
      />
    </div>
  );
}

export function VenueGallery() {
  return (
    <section id="le-lieu" aria-labelledby="venue-title" className="border-t border-t-[#2A2A40] bg-[#0A0A0F] px-6 py-24">
      <div className="mx-auto max-w-[1200px]">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} className="mb-12 max-w-[760px]">
          <p className="m-0 mb-[14px] text-[11px] font-extrabold normal-case tracking-[.35em] text-[#FF66C4]">Le Shoto, en vrai</p>
          <h2 id="venue-title" className="m-0 mb-6 text-[clamp(38px,6vw,72px)] uppercase leading-[.95] tracking-[-.045em]">Un café manga au cœur de Carcassonne.</h2>
          <p className="m-0 text-[16px] leading-[1.75] text-[#8B88A8]">Ici, on entre pour trouver un manga, une boisson ou un moment de calme — et on reste pour l’ambiance. De la devanture aux canapés, chaque espace est pensé pour lire, échanger et prendre son temps.</p>
        </motion.div>

        <article className="mb-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.25fr_.75fr]">
          <motion.figure initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="m-0 border border-[#2A2A40]">
            <VenueImage photo={VENUE_LEAD_PHOTO} sizes="(max-width: 1024px) 100vw, 62vw" />
          </motion.figure>
          <motion.div initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="flex flex-col justify-center border border-[#2A2A40] bg-[#12121A] p-[clamp(24px,4vw,44px)]">
            <p className="m-0 mb-4 text-[11px] font-extrabold uppercase tracking-[.3em] text-[#FF66C4]">Bienvenue au Shoto</p>
            <h3 className="m-0 mb-5 text-[clamp(28px,4vw,44px)] leading-none tracking-[-.03em]">{VENUE_LEAD_PHOTO.title}</h3>
            <p className="m-0 mb-7 leading-[1.75] text-[#8B88A8]">{VENUE_LEAD_PHOTO.description}</p>
            <address className="mb-6 text-[14px] not-italic leading-[1.7] text-[#F5F0FF]">23 rue Georges Clémenceau<br />11000 Carcassonne</address>
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex self-start bg-[#FF66C4] px-[18px] py-[13px] text-[12px] font-extrabold uppercase tracking-[.12em] text-[#F5F0FF] no-underline">Venir au Shoto →</a>
          </motion.div>
        </article>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {VENUE_PHOTOS.map((photo, index) => (
            <motion.figure key={photo.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: index * .06 }} className="m-0 overflow-hidden border border-[#2A2A40] bg-[#12121A]">
              <VenueImage photo={photo} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
              <figcaption className="p-[22px]">
                <h3 className="m-0 mb-[10px] text-[20px] text-[#F5F0FF]">{photo.title}</h3>
                <p className="m-0 text-[13px] leading-[1.65] text-[#8B88A8]">{photo.description}</p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
