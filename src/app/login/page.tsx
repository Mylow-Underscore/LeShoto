"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const C = {
  black: "#000000",
  rose: "#FF66C4",
  bordeaux: "#80004E",
  gris: "#BFBFBF",
  blanc: "#FFFFFF",
  grisDark: "#111111",
  grisMid: "#1E1E1E",
  border: "#2A2A2A",
};

interface LoginResponse {
  error?: string;
}

function formatRetryDelay(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return remainingSeconds > 0 ? `${minutes} min ${remainingSeconds} s` : `${minutes} min`;
}

export default function LoginPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [checking, setChecking] = useState(true);
  const [retryAfter, setRetryAfter] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me");
        if (active && response.ok) router.replace("/compte");
      } catch {
        // Le formulaire reste disponible si la vérification de session échoue.
      } finally {
        if (active) setChecking(false);
      }
    }

    void checkSession();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (retryAfter <= 0) return;
    const timeout = window.setTimeout(() => {
      setRetryAfter((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [retryAfter]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedCode = code.trim();
    if (!normalizedCode || loading || success || retryAfter > 0) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalizedCode }),
      });
      const data = (await response.json().catch(() => null)) as LoginResponse | null;

      if (response.status === 429) {
        const headerValue = Number.parseInt(response.headers.get("Retry-After") ?? "", 10);
        const delay = Number.isFinite(headerValue) && headerValue > 0 ? headerValue : 60;
        setRetryAfter(delay);
        setError(data?.error ?? "Trop de tentatives de connexion.");
        return;
      }

      if (!response.ok) {
        setError(data?.error ?? "Code invalide. Vérifie-le puis réessaie.");
        return;
      }

      setSuccess(true);
      window.setTimeout(() => router.push("/compte"), 1200);
    } catch {
      setError("Erreur de connexion au serveur. Vérifie ta connexion puis réessaie.");
    } finally {
      setLoading(false);
    }
  };

  const errorMessage = retryAfter > 0
    ? `${error} Réessaie dans ${formatRetryDelay(retryAfter)}.`
    : error;
  const submitDisabled = loading || success || retryAfter > 0 || !code.trim();

  if (checking) {
    return (
      <div role="status" aria-live="polite" style={{ minHeight: "100vh", background: C.black, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ color: C.gris, fontSize: 13, letterSpacing: "0.3em", textTransform: "uppercase" }}>
          Vérification…
        </motion.div>
      </div>
    );
  }

  return (
    <main style={{ minHeight: "100vh", background: C.black, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Helvetica Neue', Arial, sans-serif", position: "relative", overflow: "hidden" }}>
      <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.04, pointerEvents: "none" }} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={C.rose} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      <motion.div aria-hidden="true" animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", background: `radial-gradient(circle, ${C.bordeaux}18 0%, transparent 70%)`, top: "50%", left: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none" }} />

      <AnimatePresence mode="wait">
        {success ? (
          <motion.div key="success" role="status" aria-live="polite" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
            <motion.div aria-hidden="true" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }} style={{ fontSize: 64, marginBottom: 24, color: C.rose }}>✓</motion.div>
            <p style={{ color: C.rose, fontSize: 18, fontWeight: 700, letterSpacing: "0.1em", margin: "0 0 8px" }}>Bienvenue !</p>
            <p style={{ color: C.gris, fontSize: 14 }}>Redirection vers ton compte…</p>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ width: "100%", maxWidth: 440, padding: "24px", position: "relative", zIndex: 1 }}>
            <div style={{ textAlign: "center", marginBottom: 48 }}>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} style={{ marginBottom: 32 }}>
                <Link href="/" style={{ display: "inline-block", textDecoration: "none", fontWeight: 900, fontSize: 22, color: C.blanc, letterSpacing: "0.05em" }}>
                  THE SHOTO<span style={{ color: C.rose }}>.</span>
                </Link>
              </motion.div>
              <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} style={{ color: C.rose, fontSize: 11, letterSpacing: "0.4em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 10px" }}>
                ⛩️ Espace client
              </motion.p>
              <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 900, color: C.blanc, letterSpacing: "-0.03em", textTransform: "uppercase", lineHeight: 1, margin: "0 0 12px" }}>
                Connexion
              </motion.h1>
              <motion.p id="login-help" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} style={{ color: C.gris, fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                Entre ton code client pour accéder à ton espace.
              </motion.p>
            </div>

            <motion.form onSubmit={(event) => void handleSubmit(event)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "clamp(24px, 6vw, 36px) clamp(20px, 5vw, 32px)" }}>
              <label htmlFor="code-client" style={{ display: "block", fontSize: 10, letterSpacing: "0.3em", textTransform: "uppercase", color: C.gris, marginBottom: 10, fontWeight: 600 }}>
                Code client
              </label>
              <input
                id="code-client"
                name="code"
                type="text"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  if (retryAfter === 0) setError("");
                }}
                placeholder="Code Client"
                autoComplete="username"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                required
                disabled={loading}
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? "login-error" : "login-help"}
                autoFocus
                style={{ width: "100%", background: C.grisMid, border: `1px solid ${errorMessage ? C.rose : C.border}`, color: C.blanc, fontSize: 20, fontWeight: 700, letterSpacing: "0.25em", textTransform: "uppercase", padding: "14px 18px", outline: "none", fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.2s" }}
                onFocus={(event) => { event.currentTarget.style.borderColor = C.rose; }}
                onBlur={(event) => { event.currentTarget.style.borderColor = errorMessage ? C.rose : C.border; }}
              />

              <AnimatePresence>
                {errorMessage && (
                  <motion.p id="login-error" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ color: C.rose, fontSize: 12, margin: "10px 0 0", lineHeight: 1.5 }}>
                    {errorMessage}
                  </motion.p>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={submitDisabled}
                whileHover={!submitDisabled ? { scale: 1.02 } : {}}
                whileTap={!submitDisabled ? { scale: 0.98 } : {}}
                style={{ width: "100%", marginTop: 20, background: submitDisabled ? C.grisMid : C.bordeaux, color: submitDisabled ? "#777" : C.blanc, border: "none", padding: 15, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", cursor: submitDisabled ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "background 0.2s, color 0.2s" }}
              >
                {loading ? (
                  <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1 }}>Vérification…</motion.span>
                ) : retryAfter > 0 ? `Réessayer dans ${formatRetryDelay(retryAfter)}` : "Accéder →"}
              </motion.button>

              <div style={{ marginTop: 28, paddingTop: 24, borderTop: `1px solid ${C.border}`, textAlign: "center" }}>
                <p style={{ color: C.gris, fontSize: 12, lineHeight: 1.7, margin: 0 }}>
                  Pas encore client ?{" "}
                  <a href="mailto:leshotomangashop@gmail.com" style={{ color: C.rose, textDecoration: "none" }}>leshotomangashop@gmail.com</a>
                  <br />
                  <a href="tel:0633870964" style={{ color: C.rose, textDecoration: "none" }}>06 33 87 09 64</a>
                </p>
              </div>
            </motion.form>

            <p style={{ textAlign: "center", color: C.gris, fontSize: 11, marginTop: 24, letterSpacing: "0.15em" }}>
              © {new Date().getFullYear()} Le Shoto Manga Café — Carcassonne
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
