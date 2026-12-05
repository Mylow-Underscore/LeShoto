"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { COLORS, NAV_LINKS, NAV_LINKS_MOBILE } from "@/constants";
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
        className="max-md:h-14 w-full md:h-16"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
          background: "rgba(10,10,15,0.9)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid " + COLORS.border,
        }}
      >
        <Link href="/" style={{ textDecoration: "none" }}>
          <span style={{ fontWeight: 900, fontSize: 20, letterSpacing: "0.05em", color: COLORS.white }}>
            LE SHOTO<span style={{ color: COLORS.accent }}>.</span>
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
            className="text-[13px] font-extrabold tracking-widest"
          >
            Compte
          </CustomTransition>
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation"}
          aria-expanded={isMenuOpen}
          aria-controls="navigation-mobile"
          className="max-md:flex cursor-pointer p-2 md:hidden"
          style={{ background: "transparent", border: "none", color: COLORS.white }}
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
            className="h-full"
            style={{
              position: "fixed",
              top: 0,
              right: 0,
              width: "80%",
              maxWidth: "300px",
              backgroundColor: COLORS.deepInk,
              zIndex: 990,
              padding: "100px 30px",
              borderLeft: "1px solid " + COLORS.border,
            }}
          >
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {NAV_LINKS_MOBILE.map((link) => (
                <li key={link.href} style={{ marginBottom: 32 }}>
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
              <li style={{ marginTop: 40 }}>
                <CustomTransition
                  href="/compte"
                  variant="primary"
                  onNavigate={() => setIsMenuOpen(false)}
                  className="text-lg font-bold tracking-widest"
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
