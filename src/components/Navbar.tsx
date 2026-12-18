"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { NAV_LINKS, NAV_LINKS_MOBILE } from "@/constants";
import CustomTransition from "@/components/ui/transition";

interface NavbarProps {
  loading?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ loading = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <motion.nav
        aria-label="Navigation principale"
        initial={{ y: -80, opacity: 0 }}
        animate={!loading ? { y: 0, opacity: 1 } : { y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 left-0 right-0 z-[1000] flex w-full items-center justify-between border-b border-[#2A2A40] bg-[rgba(10,10,15,0.9)] px-5 backdrop-blur-md max-md:h-14 md:h-16"
      >
        <Link href="/" className="no-underline">
          <span className="text-xl font-black tracking-[0.05em] text-[#F5F0FF]">
            LE SHOTO<span className="text-[#FF66C4]">.</span>
          </span>
        </Link>

        <div className="max-md:hidden md:flex cursor-pointer p-2 gap-6 items-center">
          {NAV_LINKS.map((link) => (
            <CustomTransition
              targetId={link.targetId}
              href={link.href}
              key={link.href}
            >
              {link.label}
            </CustomTransition>
          ))}

          <CustomTransition
            href="/compte"
            variant="primary"
            className="text-[13px] font-extrabold tracking-widest bg-[#FF66C4] px-4 py-2 rounded-[3px] hover:bg-[#FF66C4]/90 focus:bg-[#FF66C4]/90"
          >
            Compte
          </CustomTransition>
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation"}
          aria-expanded={isMenuOpen}
          aria-controls="navigation-mobile"
          className="max-md:flex cursor-pointer border-0 bg-transparent p-2 text-[#F5F0FF] md:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            {isMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
            )}
          </svg>
        </button>
      </motion.nav>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            id="navigation-mobile"
            role="navigation"
            aria-label="Navigation mobile"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 top-0 z-[990] h-full w-4/5 max-w-[300px] border-l border-[#2A2A40] bg-[#12121A] px-[30px] py-[100px]"
          >
            <ul className="m-0 list-none p-0">
              {NAV_LINKS_MOBILE.map((link) => (
                <li key={link.href} className="mb-8">
                  <CustomTransition
                    targetId={link.targetId}
                    href={link.href}
                    onNavigate={() => setIsMenuOpen(false)}
                    className="text-white text-lg font-semibold"
                  >
                    {link.label}
                  </CustomTransition>
                </li>
              ))}
              <li className="mt-10">
                <CustomTransition
                  href="/compte"
                  variant="primary"
                  onNavigate={() => setIsMenuOpen(false)}
                  className="text-lg font-bold tracking-widest bg-[#FF66C4] px-4 py-2 rounded-[3px] hover:bg-[#FF66C4]/90 focus:bg-[#FF66C4]/90"
                >
                  Mon Compte
                </CustomTransition>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
