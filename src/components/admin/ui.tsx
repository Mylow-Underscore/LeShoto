"use client";

import { motion } from "motion/react";

export const C = {
  black: "#000000",
  rose: "#FF66C4",
  bordeaux: "#80004E",
  gris: "#BFBFBF",
  blanc: "#FFFFFF",
  grisDark: "#111111",
  grisMid: "#1A1A1A",
  border: "#222222",
  success: "#4FD080",
  warning: "#F0C040",
  error: "#FF4444",
} as const;

export function StatCard({ label, value, color, sub }: {
  label: string;
  value: string | number;
  color: string;
  sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="border border-[#222222] bg-[#111111] px-[22px] py-5"
    >
      <p className="m-[0_0_6px] text-[10px] uppercase tracking-[0.25em] text-[#BFBFBF]">{label}</p>
      <p className="m-[0_0_2px] text-[30px] font-black tracking-[-0.02em]" style={{ color }}>{value}</p>
      {sub ? <p className="m-0 text-[11px] text-[#666]">{sub}</p> : null}
    </motion.div>
  );
}

export function DataState({ loading, error, onRetry }: {
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading) return <p role="status" className="px-0 py-8 text-[#BFBFBF]">Chargement des données…</p>;
  if (error) {
    return (
      <div role="alert" className="border border-[#FF4444] p-5 text-[#FF4444]">
        <p>{error}</p>
        <button type="button" onClick={onRetry} className="mt-3 cursor-pointer px-3 py-2">Réessayer</button>
      </div>
    );
  }
  return null;
}
