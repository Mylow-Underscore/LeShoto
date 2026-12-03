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
      style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px 22px" }}
    >
      <p style={{ color: C.gris, fontSize: 10, letterSpacing: "0.25em", textTransform: "uppercase", margin: "0 0 6px" }}>{label}</p>
      <p style={{ color, fontWeight: 900, fontSize: 30, margin: "0 0 2px", letterSpacing: "-0.02em" }}>{value}</p>
      {sub ? <p style={{ color: "#666", fontSize: 11, margin: 0 }}>{sub}</p> : null}
    </motion.div>
  );
}

export function DataState({ loading, error, onRetry }: {
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading) return <p role="status" style={{ color: C.gris, padding: "32px 0" }}>Chargement des données…</p>;
  if (error) {
    return (
      <div role="alert" style={{ color: C.error, padding: "20px", border: `1px solid ${C.error}` }}>
        <p>{error}</p>
        <button type="button" onClick={onRetry} style={{ marginTop: 12, padding: "8px 12px", cursor: "pointer" }}>Réessayer</button>
      </div>
    );
  }
  return null;
}
