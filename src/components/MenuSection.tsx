"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  MotionValue,
} from "motion/react";
import { COLORS, MENU_ITEMS } from "@/constants";
import { HalftonePattern } from "@/components/ui/elements/HalftonePattern";
import WavingCharacter2 from "@/components/characters/wavingcharacter2";


function useViewportWidth() {
  const [vw, setVw] = useState(1440);
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return vw;
}

function MenuSlide({ section, si, scrollYProgress }: { section: typeof MENU_ITEMS[0]; si: number; scrollYProgress: MotionValue<number> }) {
  const total = MENU_ITEMS.length;
  const slideProgress = useTransform(scrollYProgress, [si / total, (si + 1) / total], [0, 1]);
  const cardY = useTransform(slideProgress, [0, 0.3], [60, 0]);
  const CAT_ACCENTS = [COLORS.accent, "#5B8EFF", COLORS.gold];
  const catAccent = CAT_ACCENTS[si];
  return (
    <div className="relative flex h-screen w-screen min-w-screen shrink-0 items-center justify-center px-20 pb-20 pt-40">
      <div className="pointer-events-none absolute bottom-[60px] left-20 select-none text-[20vw] font-black leading-none text-transparent opacity-[0.06]" style={{ WebkitTextStroke: `1px ${catAccent}` }}>{String(si + 1).padStart(2, "0")}</div>
      <WavingCharacter2 />
      <motion.div className="w-full max-w-[900px]" style={{ y: cardY }}>
        <div className="mb-12 flex items-center gap-5">
          <h3 className="m-0 text-[clamp(32px,4vw,64px)] font-black uppercase tracking-[-0.02em] text-[#F5F0FF]">{section.cat}</h3>
          <span className="text-[13px] tracking-[0.3em] text-[#8B88A8]">{si + 1}/{total}</span>
        </div>
        <div className="grid grid-cols-2 gap-0.5 bg-[#2A2A40]">
          {section.items.map((item, ii) => (
            <motion.div key={item.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: ii * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} whileHover={{ background: COLORS.panel }} className="flex items-start justify-between gap-4 border-l-0 bg-[#12121A] px-8 py-7 [transition:border-color_0.2s]" style={{ "--cat-accent": catAccent } as React.CSSProperties}>
              <div>
                <div className="mb-[6px] text-[17px] font-bold">{item.name}</div>
                <div className="text-[13px] leading-[1.5] text-[#8B88A8]">{item.desc}</div>
              </div>
              <div className="mt-0.5 whitespace-nowrap text-[18px] font-black" style={{ color: catAccent }}>{item.price}</div>
            </motion.div>
          ))}
        </div>
      </motion.div>
      {si < total - 1 && (
        <div className="absolute bottom-12 right-20 flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.3em] text-[#8B88A8]">suivant</span>
          <motion.div animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="text-[18px]" style={{ color: catAccent }}>→</motion.div>
        </div>
      )}
    </div>
  );
}

function MenuBoissons() {
  const containerRef = useRef<HTMLDivElement>(null);
  const total = MENU_ITEMS.length;
  const vw = useViewportWidth();
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -(total - 1) * vw]);

  return (
    <div className="max-md:hidden pt-16 md:flex relative" ref={containerRef} id="menu-desktop" style={{ height: `${total * 100}vh` }}>
      <div className="sticky top-0 isolate h-screen overflow-hidden bg-[#12121A]">
        <HalftonePattern />
        <div className="absolute inset-x-0 top-0 z-10 px-20 pt-12 [background:linear-gradient(to_bottom,#12121A_70%,transparent)]">
          <p className="m-0 mb-2 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">La carte</p>
          <h2 className="m-0 text-[clamp(28px,3.5vw,52px)] font-black uppercase tracking-[-0.02em]">Ce qu&apos;on sert chez Le Shoto.</h2>
        </div>
        <motion.div className="flex h-screen flex-row items-center will-change-transform" style={{ width: `${total * 100}vw`, x }}>
          {MENU_ITEMS.map((section, si) => (
            <MenuSlide key={section.cat} section={section} si={si} scrollYProgress={scrollYProgress} />
          ))}
        </motion.div>
        <motion.div className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-[#FF66C4]" style={{ scaleX: scrollYProgress }} />
      </div>
    </div>
  );
}

function MenuSlideMobile({ section, si }: { section: typeof MENU_ITEMS[0]; si: number; }) {
  const total = MENU_ITEMS.length;
  const CAT_ACCENTS = [COLORS.accent, "#5B8EFF", COLORS.gold];
  const catAccent = CAT_ACCENTS[si];

  return (
    <div className="w-full min-w-full flex-shrink-0 flex items-center justify-center p-10 relative">
      <div className="absolute bottom-0 left-20 font-bold text-[20vw] leading-none text-transparent border-[1px] border-accent opacity-6" style={{ WebkitTextStroke: `1px ${catAccent}` }}>{String(si + 1).padStart(2, "0")}</div>
        <motion.div className="h-full w-full max-w-full">
          <div className="mb-12 flex items-center gap-5">
            <div className="h-[3px] w-12" style={{ background: catAccent }} />
            <h3 className="m-0 text-[clamp(28px,4vw,64px)] font-black uppercase tracking-[-0.02em] text-[#F5F0FF]">{section.cat}</h3>
            <span className="text-[13px] tracking-[0.3em] text-[#8B88A8]">{si + 1}/{total}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 bg-border">
            {section.items.map((item, ii) => (
              <motion.div key={item.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: ii * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} whileHover={{ background: COLORS.panel }} className="flex items-start justify-between gap-4 border-l-0 bg-[#12121A] px-[26px] py-[14px] [transition:border-color_0.2s]" style={{ "--cat-accent": catAccent } as React.CSSProperties}>
                <div>
                  <div className="mb-[3px] text-[17px] font-bold">{item.name}</div>
                  <div className="text-[10px] leading-[1.5] text-[#8B88A8]">{item.desc}</div>
                </div>
                <div className="mt-0.5 whitespace-nowrap text-[18px] font-black" style={{ color: catAccent }}>{item.price}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
    </div>
  );
}

function MenuBoissonsMobile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const total = MENU_ITEMS.length;
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start start", "end end"] });

  return (
    <div className="max-md:flex pt-16 md:hidden" ref={containerRef} id="menu-mobile">
      <div className="relative isolate overflow-hidden bg-[#12121A]" style={{ height: `${total * 110}vh` }}>
        <HalftonePattern />
        <div className="relative inset-x-0 top-0 z-10 px-5 pt-3 [background:linear-gradient(to_bottom,#12121A_70%,transparent)]">
          <p className="m-0 mb-2 text-[11px] font-bold normal-case tracking-[0.4em] text-[#FF66C4]">La carte</p>
          <h2 className="m-0 text-[clamp(28px,3.5vw,52px)] font-extrabold uppercase tracking-[-0.02em]">Ce qu&apos;on sert chez Le Shoto.</h2>
        </div>
        <motion.div className="flex flex-col items-center will-change-transform">
          {MENU_ITEMS.map((section, si) => (
            <MenuSlideMobile key={section.cat} section={section} si={si} />
          ))}
        </motion.div>
        <motion.div className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-[#FF66C4]" style={{ scaleX: scrollYProgress }} />
      </div>
    </div>
  );
}

export function MenuSection() {
  return (
    <section id="menu" aria-label="La carte du Shoto">
      <MenuBoissons />
      <MenuBoissonsMobile />
    </section>
  );
}
