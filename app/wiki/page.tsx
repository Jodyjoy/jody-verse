"use client";

import { useEffect, useState } from "react";
import { X, Zap, Activity, ArrowRight } from "lucide-react";
import Link from "next/link";
import { characters } from "../../lib/wikiData";
import { motion, AnimatePresence } from "framer-motion";

const VIOLET = "#A78BFA";
const VIOLET_RGB = "167,139,250";

const STATS = [
  { key: "strength", label: "Strength", color: "#F87171" },
  { key: "intelligence", label: "Intelligence", color: "#38BDF8" },
  { key: "speed", label: "Speed", color: VIOLET },
] as const;

export default function WikiPage() {
  const [activeChar, setActiveChar] = useState<(typeof characters)[0] | null>(null);

  useEffect(() => {
    if (!activeChar) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveChar(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeChar]);

  return (
    <main className="relative min-h-screen">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(60% 70% at 80% 0%, rgba(${VIOLET_RGB},0.16), transparent 70%)` }}
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="wrap relative py-12 lg:py-16">
          <p className="eyebrow" style={{ color: VIOLET }}>Spectral Rift · Archive</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none tracking-[-0.03em] sm:text-6xl">
            Character{" "}
            <span className="font-serif font-normal italic normal-case tracking-normal" style={{ color: VIOLET }}>
              archive
            </span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
            Squad 7, their rivals and the things that live in the shadows. Tap a dossier to open the full
            file.
          </p>
          <p className="mt-6 font-display text-[11px] uppercase tracking-[0.2em] text-faint">
            {characters.length} dossiers
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="wrap py-10 lg:py-14">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {characters.map((char, idx) => (
            <motion.button
              key={char.id}
              type="button"
              onClick={() => setActiveChar(char)}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-line bg-ink-2 text-left transition-all duration-300 hover:-translate-y-1"
              style={{ boxShadow: "0 0 0 0 transparent" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = `rgba(${VIOLET_RGB},0.5)`)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "")}
            >
              <img
                src={char.image}
                alt={char.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />

              <span
                className="absolute left-3 top-3 rounded-full border px-2.5 py-1 font-display text-[9px] font-semibold uppercase tracking-[0.14em] backdrop-blur"
                style={{ color: VIOLET, borderColor: `rgba(${VIOLET_RGB},0.35)`, background: "rgba(10,10,12,0.6)" }}
              >
                {char.role.split("/")[0].trim()}
              </span>

              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="font-display text-2xl font-bold uppercase leading-none tracking-tight">
                  {char.name}
                </p>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted">{char.ability}</p>
                <span className="mt-2.5 inline-flex items-center gap-1 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-flame opacity-0 transition-opacity group-hover:opacity-100">
                  Open file <ArrowRight size={11} />
                </span>
              </div>
            </motion.button>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-ink-2 p-6">
          <p className="text-sm text-muted">
            More characters, locations and factions are on the way.
          </p>
          <Link href="/read?manga=1" className="btn btn-ghost btn-sm" style={{ ["--accent" as string]: VIOLET }}>
            Read Spectral Rift <ArrowRight size={13} />
          </Link>
        </div>
      </section>

      {/* Dossier modal */}
      <AnimatePresence>
        {activeChar && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveChar(null)}
              className="absolute inset-0 bg-ink/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="card relative z-10 grid max-h-[90vh] w-full max-w-4xl overflow-hidden bg-ink-2 md:grid-cols-[320px_1fr]"
              style={{ borderColor: `rgba(${VIOLET_RGB},0.3)` }}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={() => setActiveChar(null)}
                className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-paper/15 bg-ink/70 text-paper backdrop-blur transition-colors hover:bg-ink"
              >
                <X size={16} />
              </button>

              {/* Portrait */}
              <div className="relative h-64 md:h-auto">
                <img
                  src={activeChar.image}
                  alt={activeChar.fullName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-ink-2" />
              </div>

              {/* Info */}
              <div className="overflow-y-auto p-6 sm:p-8">
                <span
                  className="inline-flex rounded-full border px-2.5 py-1 font-display text-[9px] font-semibold uppercase tracking-[0.16em]"
                  style={{ color: VIOLET, borderColor: `rgba(${VIOLET_RGB},0.35)`, background: `rgba(${VIOLET_RGB},0.1)` }}
                >
                  {activeChar.role}
                </span>

                <h2 className="mt-4 font-display text-3xl font-bold uppercase leading-[0.95] tracking-tight sm:text-4xl">
                  {activeChar.fullName}
                </h2>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="chip">Age {activeChar.age}</span>
                </div>

                {/* Ability */}
                <div
                  className="mt-5 rounded-2xl border p-4"
                  style={{ borderColor: `rgba(${VIOLET_RGB},0.25)`, background: `rgba(${VIOLET_RGB},0.07)` }}
                >
                  <p className="flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: VIOLET }}>
                    <Zap size={11} /> Ability
                  </p>
                  <p className="mt-1.5 font-display text-base font-semibold leading-snug">
                    {activeChar.ability}
                  </p>
                </div>

                {/* Bio */}
                <div className="mt-5">
                  <p className="eyebrow mb-2">Biography</p>
                  <p
                    className="text-sm leading-relaxed text-muted"
                    style={{ borderLeft: `2px solid rgba(${VIOLET_RGB},0.4)`, paddingLeft: 14 }}
                  >
                    {activeChar.bio}
                  </p>
                </div>

                {/* Stats */}
                <div className="mt-6 rounded-2xl border border-line bg-ink p-4">
                  <p className="mb-4 flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">
                    <Activity size={11} /> Stats
                  </p>
                  {STATS.map((st, i) => {
                    const value = activeChar.stats[st.key];
                    return (
                      <div key={st.key} className={i < STATS.length - 1 ? "mb-4" : ""}>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-display text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: st.color }}>
                            {st.label}
                          </span>
                          <span className="font-display text-[11px] text-muted">{value}/10</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink-3">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${value * 10}%` }}
                            transition={{ duration: 0.7, delay: 0.12 + i * 0.1 }}
                            className="h-full rounded-full"
                            style={{ background: st.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
