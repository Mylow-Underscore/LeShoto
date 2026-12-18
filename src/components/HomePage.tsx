"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  MotionConfig,
  MotionValue,
} from "motion/react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/footer";
import { VenueGallery } from "@/components/VenueGallery";
import { MenuSection } from "@/components/MenuSection";
import { COLORS, UNIVERS_PANELS_DATA } from "@/constants";
import { OPENING_HOURS } from "@/constants/business";
import { HalftonePattern } from "@/components/ui/elements/HalftonePattern";
import WavingCharacter from "@/components/characters/wavingCharacter";
import WavingCharacter2 from "@/components/characters/wavingcharacter2";
import WavingCharacter3 from "@/components/characters/wavingcharacter3";

function SplitText({ text }: { text: string }) {
  return (
    <span className="inline-block">
      {text.split("").map((char, i) => (
        <motion.span key={i} initial={{ opacity: 0, y: 60, rotateX: -90 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.04 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="inline-block origin-bottom">
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </span>
  );
}

function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 40 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

function SpeedLines() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900">
      {Array.from({ length: 24 }).map((_, i) => {
        const rad = (i / 24) * 2 * Math.PI;
        const x1 = Math.round((720 + Math.cos(rad) * 80) * 1000) / 1000;
        const y1 = Math.round((450 + Math.sin(rad) * 80) * 1000) / 1000;
        const x2 = Math.round((720 + Math.cos(rad) * 900) * 1000) / 1000;
        const y2 = Math.round((450 + Math.sin(rad) * 900) * 1000) / 1000;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.white} strokeWidth="1" />;
      })}
    </svg>
  );
}

function UniversPanel({ panel, i, totalSlides, scrollYProgress }: { panel: typeof UNIVERS_PANELS_DATA[0]; i: number; totalSlides: number; scrollYProgress: MotionValue<number> }) {
  const slideIdx = i + 1;
  const p = useTransform(scrollYProgress, [slideIdx / totalSlides, (slideIdx + 1) / totalSlides], [0, 1]);
  const panelOpacity = useTransform(p, [0.75, 1], [1, 0]);
  const barScaleX = useTransform(p, [0, 0.8], [0, 1]);

  return (
    <motion.div id={i === 0 ? "univers" : undefined} className="relative flex h-screen w-screen shrink-0 flex-col justify-end overflow-hidden bg-cover bg-center px-20 pb-20" style={{
      backgroundImage: `linear-gradient(to top, rgba(10,10,15,.94) 5%, rgba(10,10,15,.28) 90%), url("${panel.image}")`,
      opacity: i < UNIVERS_PANELS_DATA.length - 2 ? panelOpacity : 1.9,
    }}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.05]" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id={`udots-${i}`} x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="2" fill={panel.accent} /></pattern></defs>
        <rect width="100%" height="100%" fill={`url(#udots-${i})`} />
      </svg>
      <div className="absolute left-20 top-[60px] select-none text-[22vw] font-black leading-none text-transparent opacity-[0.1]" style={{ WebkitTextStroke: `1px ${panel.accent}` }}>{panel.num}</div>
      <div className="absolute left-20 right-20 top-[60px] flex items-center justify-between">
        <span className="text-[11px] normal-case tracking-[0.4em] text-[#8B88A8]">L&apos;univers</span>
        <span className="text-[11px] tracking-[0.3em] text-[#8B88A8]">{i + 1} / {UNIVERS_PANELS_DATA.length}</span>
      </div>
      <div className="mb-7 h-[3px] w-12" style={{ background: panel.accent }} />
      <h2 className="m-0 mb-3 text-[clamp(48px,7vw,100px)] font-black uppercase leading-[0.9] tracking-[-0.04em] text-[#F5F0FF]">{panel.title}</h2>
      <h3 className="m-0 mb-8 text-[clamp(24px,3vw,48px)] font-light uppercase tracking-[0.2em]" style={{ color: panel.accent }}>{panel.sub}</h3>
      <p className="m-0 max-w-[480px] text-[18px] leading-[1.8] text-[#8B88A8]">{panel.text}</p>
      {i < UNIVERS_PANELS_DATA.length - 1 && (
        <div className="absolute bottom-12 right-20 flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.3em] text-[#8B88A8]">suivant</span>
          <motion.div animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }} className="text-[18px]" style={{ color: panel.accent }}>→</motion.div>
        </div>
      )}
      <motion.div className="absolute bottom-0 left-0 h-[3px] w-full origin-left" style={{ background: panel.accent, scaleX: barScaleX }} />
    </motion.div>
  );
}

function UniversPanelMobile({ panel, i, totalSlides, scrollYProgress }: { panel: typeof UNIVERS_PANELS_DATA[0]; i: number; totalSlides: number; scrollYProgress: MotionValue<number> }) {
  const slideIdx = i + 1;
  const p = useTransform(scrollYProgress, [slideIdx / totalSlides, (slideIdx + 1) / totalSlides], [0, 1]);
  const panelOpacity = useTransform(p, [0.75, 1], [1, 0]);
  const barScaleX = useTransform(p, [0, 0.8], [0, 1]);

  return (
    <motion.div id={i === 0 ? "univers" : undefined} className="relative flex h-screen w-screen shrink-0 flex-col justify-end overflow-hidden bg-cover bg-center px-20 pb-20" style={{
      backgroundImage: `linear-gradient(to top, rgba(10,10,15,.94) 5%, rgba(10,10,15,.28) 90%), url("${panel.image}")`,
      opacity: i < UNIVERS_PANELS_DATA.length - 2 ? panelOpacity : 1.9,
    }}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.05]" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id={`udots-${i}`} x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="2" fill={panel.accent} /></pattern></defs>
        <rect width="100%" height="100%" fill={`url(#udots-${i})`} />
      </svg>
      <div className="absolute left-20 top-[60px] select-none text-[22vw] font-black leading-none text-transparent opacity-[0.1]" style={{ WebkitTextStroke: `1px ${panel.accent}` }}>{panel.num}</div>
      <div className="absolute left-20 right-20 top-[60px] flex items-center justify-between">
        <span className="text-[11px] normal-case tracking-[0.4em] text-[#8B88A8]">L&apos;univers</span>
        <span className="text-[11px] tracking-[0.3em] text-[#8B88A8]">{i + 1} / {UNIVERS_PANELS_DATA.length}</span>
      </div>
      <div className="mb-7 h-[3px] w-12" style={{ background: panel.accent }} />
      <h2 className="m-0 mb-3 text-[clamp(36px,7vw,100px)] font-black uppercase leading-[0.9] tracking-[-0.04em] text-[#F5F0FF]">{panel.title}</h2>
      <h3 className="m-0 mb-8 text-[clamp(24px,3vw,48px)] font-light uppercase tracking-[0.2em]" style={{ color: panel.accent }}>{panel.sub}</h3>
      <p className="m-0 max-w-[480px] text-[18px] leading-[1.8] text-[#8B88A8]">{panel.text}</p>
      {i < UNIVERS_PANELS_DATA.length - 1 && (
        <div className="absolute bottom-12 right-20 flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.3em] text-[#8B88A8]">suivant</span>
          <motion.div animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }} className="text-[18px]" style={{ color: panel.accent }}>→</motion.div>
        </div>
      )}
      <motion.div className="absolute bottom-0 left-0 h-[3px] w-full origin-left" style={{ background: panel.accent, scaleX: barScaleX }} />
    </motion.div>
  );
}

function ConceptSlide({ scrollYProgress, totalSlides }: { scrollYProgress: MotionValue<number>; totalSlides: number }) {
  const p = useTransform(scrollYProgress, [0, 1 / totalSlides], [0, 1]);
  const conceptScale = useTransform(p, [0, 1], [1, 0.92]);
  const conceptOpacity = useTransform(p, [0.7, 1], [1, 0]);
  return (
    <motion.div className="max-md:hidden md:flex relative h-screen w-screen shrink-0 items-center justify-center overflow-hidden bg-[#0A0A0F]" style={{ scale: conceptScale, opacity: conceptOpacity }}>
      <HalftonePattern />
      <WavingCharacter2 />
      <div className="grid w-full max-w-[1200px] grid-cols-2 items-center gap-20 px-16">
        <div>
          <p className="m-0 mb-6 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">Notre concept</p>
          <h2 className="m-0 text-[clamp(40px,5vw,80px)] font-black uppercase leading-[0.95] tracking-[-0.03em]">
            Une bulle<br />
            <span className="text-transparent [-webkit-text-stroke:2px_#F5F0FF]">japonaise</span>
            <br />à Carca.
          </h2>
        </div>
        <div className="border-l-[3px] border-l-[#FF66C4] pl-10">
          <p className="m-0 mb-6 text-[16px] leading-[1.8] text-[#8B88A8]">{"Le Shoto, c'est l'endroit où tu poses ton sac, tu attrapes un manga, et tu oublies le temps. Ambiance sombre, playlists lo-fi, étagères remplies des meilleures séries."}</p>
          <p className="m-0 mb-10 text-[16px] leading-[1.8] text-[#8B88A8]">{"Café, thé japonais ou granité frais : sip, lis, recommence. On t'attend à Carcassonne."}</p>
          <div className="flex gap-10">
            {[["2000+", "Mangas"], ["3", "Univers"], ["∞", "Ambiance"]].map(([n, l]) => (
              <div key={l}>
                <div className="text-[32px] font-black text-[#F0C040]">{n}</div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#8B88A8]">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute bottom-10 right-16 flex items-center gap-3">
        <span className="text-[11px] uppercase tracking-[0.3em] text-[#8B88A8]">scroll pour continuer</span>
        <motion.div animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }} className="text-[18px] text-[#FF66C4]">→</motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-[#2A2A40]" />
    </motion.div>
  );
}

function ConceptSlideMobile({ scrollYProgress, totalSlides }: { scrollYProgress: MotionValue<number>; totalSlides: number }) {
  const p = useTransform(scrollYProgress, [0, 1 / totalSlides], [0, 1]);
  const conceptScale = useTransform(p, [0, 1], [1, 0.92]);
  const conceptOpacity = useTransform(p, [0.7, 1], [1, 0]);
  return (
    <motion.div className="max-md:flex md:hidden relative h-screen w-screen shrink-0 items-center justify-center overflow-hidden bg-[#0A0A0F]" style={{ scale: conceptScale, opacity: conceptOpacity }}>
      <HalftonePattern />
      <div className="grid h-full grid-cols-1 items-center px-16 pb-16">
        <div>
          <p className="m-0 mb-6 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">Notre concept</p>
          <h2 className="m-0 text-[clamp(40px,5vw,80px)] font-black uppercase leading-[0.95] tracking-[-0.03em]">
            Une bulle<br />
            <span className="text-transparent [-webkit-text-stroke:2px_#F5F0FF]">japonaise</span>
            <br />à Carca.
          </h2>
        </div>
        <div className="border-t-[3px] border-t-[#FF66C4] pt-10">
          <p className="m-0 mb-6 text-[16px] leading-[1.8] text-[#8B88A8]">{"Le Shoto, c'est l'endroit où tu poses ton sac, tu attrapes un manga, et tu oublies le temps. Ambiance sombre, playlists lo-fi, étagères remplies des meilleures séries."}</p>
          <p className="m-0 mb-10 text-[16px] leading-[1.8] text-[#8B88A8]">{"Café, thé japonais ou granité frais : sip, lis, recommence. On t'attend à Carcassonne."}</p>
          <div className="flex gap-10">
            {[["2000+", "Mangas"], ["3", "Univers"], ["∞", "Ambiance"]].map(([n, l]) => (
              <div key={l}>
                <div className="text-[32px] font-black text-[#F0C040]">{n}</div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#8B88A8]">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute bottom-10 right-16 flex items-center gap-3">
        <span className="text-[11px] uppercase tracking-[0.3em] text-[#8B88A8]">scroll pour continuer</span>
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }} className="text-[18px] text-[#FF66C4]">↓</motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-[#2A2A40]" />
    </motion.div>
  );
}

function ProgressDot({ i, totalSlides, scrollYProgress }: { i: number; totalSlides: number; scrollYProgress: MotionValue<number> }) {
  const width = useTransform(scrollYProgress, [Math.max(0, (i - 0.5) / totalSlides), i / totalSlides, (i + 0.5) / totalSlides, Math.min(1, (i + 1) / totalSlides)], [8, 24, 24, 8]);
  const opacity = useTransform(scrollYProgress, [Math.max(0, (i - 0.5) / totalSlides), i / totalSlides, Math.min(1, (i + 1) / totalSlides)], [0.3, 1, 0.3]);
  return <motion.div className="h-[3px] rounded-[2px] bg-[#FF66C4]" style={{ width, opacity }} />;
}

function ProgressDotMobile({ i, totalSlides, scrollYProgress }: { i: number; totalSlides: number; scrollYProgress: MotionValue<number> }) {
const height = useTransform(scrollYProgress, [Math.max(0, (i - 0.5) / totalSlides), i / totalSlides, (i + 0.5) / totalSlides, Math.min(1, (i + 1) / totalSlides)], [8, 24, 24, 8]);
const opacity = useTransform(scrollYProgress, [Math.max(0, (i - 0.5) / totalSlides), i / totalSlides, Math.min(1, (i + 1) / totalSlides)], [0.3, 1, 0.3]);
return <motion.div className="rounded-[2px] bg-[#FF66C4]" style={{ height, opacity }} />;
}

function useViewportWidth() {
  const [vw, setVw] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1440
  );
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return vw;
}

function ConceptUnivers() {
  const containerRef = useRef<HTMLDivElement>(null);
  const totalSlides = 1 + UNIVERS_PANELS_DATA.length;
  const vw = useViewportWidth();
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -(totalSlides - 1) * vw]);

  return (
    <div className="max-md:hidden md:flex relative" ref={containerRef} id="concept" style={{ height: `${totalSlides * 100}vh` }}>
      <div className="sticky top-0 isolate h-screen overflow-hidden">
        <motion.div className="flex h-screen flex-row will-change-transform" style={{ width: `${totalSlides * 100}vw`, x }}>
          <div className="h-screen w-screen min-w-screen overflow-hidden">
            <ConceptSlide scrollYProgress={scrollYProgress} totalSlides={totalSlides} />
          </div>
          {UNIVERS_PANELS_DATA.map((panel, i) => (
            <div key={panel.num} className="h-screen w-screen min-w-screen overflow-hidden">
              <UniversPanel panel={panel} i={i} totalSlides={totalSlides} scrollYProgress={scrollYProgress} />
            </div>
          ))}
        </motion.div>
        <div className="absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          {Array.from({ length: totalSlides }).map((_, i) => (
            <ProgressDot key={i} i={i} totalSlides={totalSlides} scrollYProgress={scrollYProgress} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ConceptUniversMobile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const totalSlides = 1 + UNIVERS_PANELS_DATA.length;
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start start", "end end"] });

  return (
    <div className="max-md:flex md:hidden" ref={containerRef} id="conceptmobile">
      <div className="sticky top-0 isolate overflow-hidden" style={{ height: `${totalSlides * 100}vh` }}>
        <motion.div className="flex h-auto w-full flex-col will-change-transform">
          <div className="h-screen w-full min-w-full overflow-hidden">
            <ConceptSlideMobile scrollYProgress={scrollYProgress} totalSlides={totalSlides} />
          </div>
          {UNIVERS_PANELS_DATA.map((panel, i) => (
            <div key={panel.num} className="h-screen w-full min-w-full overflow-hidden">
              <UniversPanelMobile panel={panel} i={i} totalSlides={totalSlides} scrollYProgress={scrollYProgress} />
            </div>
          ))}
        </motion.div>
        <div className="absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          {Array.from({ length: totalSlides }).map((_, i) => (
            <ProgressDotMobile key={i} i={i} totalSlides={totalSlides} scrollYProgress={scrollYProgress} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Infos() {
  return (
    <div className="max-md:hidden md:flex relative bg-[#12121A] px-6 py-[120px]" id="infos">
          <HalftonePattern />
          <WavingCharacter3 />
          <div className="relative mx-auto max-w-[1200px]">
            <FadeUp>
              <p className="mb-4 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">Nous trouver</p>
              <h2 className="m-0 mb-16 text-[clamp(32px,4vw,60px)] font-black uppercase tracking-[-0.02em]">Viens nous voir.</h2>
            </FadeUp>
            <div className="grid grid-cols-2 gap-20">
              <FadeUp>
                <div>
                  <h4 className="mb-6 text-[13px] font-extrabold uppercase tracking-[0.25em] text-[#8B88A8]">Horaires</h4>
                  {OPENING_HOURS.map(({ label: day, hours }) => (
                    <div key={day} className="flex justify-between border-b border-b-[#2A2A40] py-[14px]">
                      <span className="font-semibold text-[#F5F0FF]">{day}</span>
                      <span className="font-bold text-[#F0C040]">{hours}</span>
                    </div>
                  ))}
                  <div className="mt-8 border border-[#2A2A40] px-6 py-5">
                    <p className="m-0 mb-1 text-[14px] font-bold text-[#F5F0FF]">23 rue Georges Clémenceau</p>
                    <p className="m-0 text-[13px] text-[#8B88A8]">11000 Carcassonne</p>
                  </div>
                </div>
              </FadeUp>
              <FadeUp delay={0.15}>
                <div>
                  <h4 className="mb-6 text-[13px] font-extrabold uppercase tracking-[0.25em] text-[#8B88A8]">Contact & Réseaux</h4>
                  <div className="mb-6 flex flex-col gap-3">
                    {[
                      { label: "Téléphone", href: "tel:0633870964", handle: "06 33 87 09 64" },
                      { label: "Email", href: "mailto:leshotomangashop@gmail.com", handle: "leshotomangashop@gmail.com" },
                      { label: "Instagram", href: "https://www.instagram.com/leshoto_mangacafe/", handle: "@leshoto_mangacafe" },
                      { label: "TikTok", href: "https://www.tiktok.com/@leshoto_mangacafe", handle: "@leshoto_mangacafe" },
                      { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61586734014038", handle: "Le Shoto Manga Café" },
                    ].map((s) => (
                      <motion.a key={s.label} href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} className="flex items-center justify-between space-x-4 border border-[#2A2A40] px-5 py-[14px] text-[#F5F0FF] no-underline" rel="noopener noreferrer" whileHover={{ x: 8, color: COLORS.accent }} transition={{ duration: 0.2 }}>
                        <span className="text-[14px] font-bold">{s.label}</span>
                        <span className="text-[13px] text-[#8B88A8]">{s.handle} →</span>
                      </motion.a>
                    ))}
                  </div>
                </div>
              </FadeUp>
            </div>
          </div>
        </div>
  );
}

function InfosMobile() {
  return (
    <div className="max-md:flex md:hidden relative bg-[#12121A] px-6 py-[120px]" id="infosmobile">
          <HalftonePattern />
          <WavingCharacter3 />
          <div className="relative mx-auto max-w-[1200px]">
            <FadeUp>
              <p className="mb-4 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">Nous trouver</p>
              <h2 className="m-0 mb-16 text-[clamp(32px,4vw,60px)] font-black uppercase tracking-[-0.02em]">Viens nous voir.</h2>
            </FadeUp>
            <div className="grid grid-cols-1 gap-20">
              <FadeUp>
                <div>
                  <h4 className="mb-6 text-[13px] font-extrabold uppercase tracking-[0.25em] text-[#8B88A8]">Horaires</h4>
                  {OPENING_HOURS.map(({ label: day, hours }) => (
                    <div key={day} className="flex justify-between border-b border-b-[#2A2A40] py-[14px]">
                      <span className="font-semibold text-[#F5F0FF]">{day}</span>
                      <span className="font-bold text-[#F0C040]">{hours}</span>
                    </div>
                  ))}
                  <div className="mt-8 border border-[#2A2A40] px-6 py-5">
                    <p className="m-0 mb-1 text-[14px] font-bold text-[#F5F0FF]">23 rue Georges Clémenceau</p>
                    <p className="m-0 text-[13px] text-[#8B88A8]">11000 Carcassonne</p>
                  </div>
                </div>
              </FadeUp>
              <FadeUp delay={0.15}>
                <div>
                  <h4 className="mb-6 text-[13px] font-extrabold uppercase tracking-[0.25em] text-[#8B88A8]">Contact & Réseaux</h4>
                  <div className="mb-6 flex flex-col gap-3">
                    {[
                      { label: "Téléphone", href: "tel:0633870964", handle: "06 33 87 09 64" },
                      { label: "Email", href: "mailto:leshotomangashop@gmail.com", handle: "leshotomangashop@gmail.com" },
                      { label: "Instagram", href: "https://www.instagram.com/leshoto_mangacafe/", handle: "@leshoto_mangacafe" },
                      { label: "TikTok", href: "https://www.tiktok.com/@leshoto_mangacafe", handle: "@leshoto_mangacafe" },
                      { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61586734014038", handle: "Le Shoto Manga Café" },
                    ].map((s) => (
                      <motion.a key={s.label} href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} className="flex items-center justify-between space-x-4 border border-[#2A2A40] px-5 py-[14px] text-[#F5F0FF] no-underline" rel="noopener noreferrer" whileHover={{ x: 8, color: COLORS.accent }} transition={{ duration: 0.2 }}>
                        <span className="text-[14px] font-bold">{s.label}</span>
                        <span className="text-[13px] text-[#8B88A8]">{s.handle} →</span>
                      </motion.a>
                    ))}
                  </div>
                </div>
              </FadeUp>
            </div>
          </div>
        </div>
  );
}

export default function Home() {
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 600], [0, 160]);
  const heroOpacity = useTransform(scrollY, [0, 400], [1, 0]);

  useEffect(() => {
    document.body.style.overflowX = "hidden";
    return () => { document.body.style.overflowX = ""; };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="m-0 bg-[#0A0A0F] p-0 font-['Helvetica_Neue',Arial,sans-serif] text-[#F5F0FF]">

        <Navbar/>

        <section id="hero" className="relative flex h-screen items-center justify-center overflow-hidden">

          <motion.div className="absolute inset-0" style={{ y: heroY, opacity: heroOpacity }}>
            <div className="absolute inset-0 [background:radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(255,102,196,0.12)_0%,transparent_70%),#0A0A0F]" />
            <SpeedLines />
            <HalftonePattern />
            <WavingCharacter />
          </motion.div>
          <div className="relative z-[1] px-6 text-center">
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="mb-6 text-[12px] font-bold uppercase tracking-[0.4em] text-[#FF66C4]">
              ⛩️ Manga Café · Carcassonne
            </motion.p>
            <h1 className="m-0 mb-2 text-[clamp(56px,12vw,140px)] font-black uppercase leading-[0.9] tracking-[-0.03em]">
              <SplitText text="LE SHOTO" />
            </h1>
            <h2 className="m-0 mb-10 text-[clamp(18px,3.5vw,42px)] font-light uppercase tracking-[0.25em] text-[#8B88A8]">
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }}>Manga Café</motion.span>
            </h2>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }} className="flex flex-wrap justify-center gap-4">
              {/* <a href="#concept" className="inline-block rounded-[2px] bg-[#FF66C4] px-9 py-[14px] text-[13px] font-extrabold uppercase tracking-[0.15em] text-[#F5F0FF] no-underline">Découvrir →</a>  */}
              {/* <a href="/boutique/coques" className="inline-block rounded-[2px] border-2 border-[#2A2A40] px-9 py-[14px] text-[13px] font-bold uppercase tracking-[0.15em] text-[#F5F0FF] no-underline">Boutique</a> */}
            </motion.div>
          </div>
          <motion.div className="max-md:hidden md:flex absolute bottom-8 left-[48%] text-[11px] uppercase tracking-[0.3em] text-[#8B88A8] [transform:translateX(-50%)]" animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>Scroll</motion.div>
          <motion.div className="max-md:flex md:hidden absolute bottom-8 left-[48%] text-[22px] uppercase tracking-[0.3em] text-[#8B88A8] [transform:translateX(-50%)]" animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>↓</motion.div>
        </section>

        <ConceptUnivers />
        <ConceptUniversMobile />

        <MenuSection />

        <VenueGallery />

        <div className="relative overflow-hidden bg-[#FF66C4] py-5">
          <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }} className="flex whitespace-nowrap">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="px-10 text-[14px] font-black uppercase tracking-[0.2em] text-[#F5F0FF]">
                EVENTS MENSUELS ✦ COSPLAY ✦ GAMING ✦ CAFÉS & GRANITÉS ✦ BOUTIQUE EXCLUSIVE ✦
              </span>
            ))}
          </motion.div>
        </div>

        <Infos />
        <InfosMobile />

        <Footer />
      </div>
    </MotionConfig>
  );
}
