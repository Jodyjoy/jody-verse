"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Play, Clock, Check, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { motion } from "framer-motion";

const SERIES = {
  title: "TALES OF THE 47",
  label: "Light Novel · Folklore",
  tagline: "The untold become legend",
  description:
    "Forty-seven folk legends reimagined. Voices that history silenced. Stories that were stolen — finally told.",
  genre: ["Folklore", "Historical", "Drama"],
  color: "#38BDF8",
  rgb: "56,189,248",
};

function estimateReadTime(_title: string, chapterNum: number): string {
  const base = 8 + (chapterNum % 3) * 3;
  return `~${base} min`;
}

export default function NovelIndex() {
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRead, setLastRead] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("novel_chapters")
      .select("id, title, chapter_number, created_at")
      .order("chapter_number", { ascending: true })
      .then(({ data }) => {
        setChapters(data || []);
        setLoading(false);
      });

    const hist = localStorage.getItem("user_reading_history");
    if (hist) {
      try {
        const parsed = JSON.parse(hist);
        // NovelReader saves under "novel". Older builds used "0".
        const entry = parsed["novel"] || parsed["0"];
        if (entry) setLastRead(entry.chapter);
      } catch {
        /* ignore bad history */
      }
    }
  }, []);

  return (
    <main className="relative min-h-screen">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(60% 70% at 80% 0%, rgba(${SERIES.rgb},0.14), transparent 70%)` }}
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />

        <div className="wrap relative py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">The catalogue</p>
              <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none tracking-[-0.03em] sm:text-6xl">
                Novel{" "}
                <span className="font-serif font-normal italic normal-case tracking-normal" style={{ color: SERIES.color }}>
                  library
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
                Long-form folklore from the Jody-verse. One light novel, forty-seven legends, all in one
                place.
              </p>
            </div>
            <Link href="/read" className="btn btn-ghost btn-sm">
              Manga library <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap py-10 lg:py-14">
        {/* Series hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="card relative overflow-hidden p-7 sm:p-10"
          style={{ borderColor: `rgba(${SERIES.rgb},0.28)` }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `linear-gradient(120deg, rgba(${SERIES.rgb},0.12), transparent 55%)` }}
          />
          {/* Big decorative 47 */}
          <span
            aria-hidden
            className="pointer-events-none absolute -right-4 -top-10 select-none font-serif text-[220px] italic leading-none opacity-[0.07] sm:text-[300px]"
            style={{ color: SERIES.color }}
          >
            47
          </span>

          <div className="relative max-w-2xl">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: SERIES.color }}>
              {SERIES.label}
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.9] tracking-[-0.02em] sm:text-6xl">
              {SERIES.title}
            </h2>
            <p className="mt-3 font-serif text-2xl italic sm:text-3xl" style={{ color: SERIES.color }}>
              {SERIES.tagline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              {SERIES.genre.map((g) => (
                <span
                  key={g}
                  className="rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: SERIES.color, borderColor: `rgba(${SERIES.rgb},0.3)` }}
                >
                  {g}
                </span>
              ))}
              <span className="chip">
                <span className="live-dot" /> Ongoing
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-muted">{SERIES.description}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {chapters.length > 0 && (
                <Link href={`/novel/${lastRead || chapters[0].chapter_number}`} className="btn btn-flame">
                  <Play size={14} fill="currentColor" />
                  {lastRead ? `Resume Ch. ${lastRead}` : "Start reading"}
                </Link>
              )}
              <span className="text-xs text-faint">
                {loading ? "Loading chapters…" : `${chapters.length} chapter${chapters.length === 1 ? "" : "s"}`}
              </span>
            </div>
          </div>
        </motion.section>

        {/* Chapter list */}
        <div className="mb-5 mt-12 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            Chapters
          </h3>
          {!loading && chapters.length > 0 && (
            <span className="font-display text-[11px] uppercase tracking-[0.18em]" style={{ color: SERIES.color }}>
              {SERIES.title}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col gap-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton h-[76px]" />
            ))}
          </div>
        ) : chapters.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <BookOpen size={30} className="text-faint" />
            <p className="font-display text-base font-semibold uppercase tracking-[0.16em] text-muted">
              No chapters yet.
            </p>
            <p className="max-w-sm text-sm text-faint">
              The first tale has not been published. Check back soon.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {chapters.map((ch, idx) => {
              const isLastRead = String(ch.chapter_number) === String(lastRead);
              const readTime = estimateReadTime(ch.title, ch.chapter_number);
              return (
                <motion.div
                  key={ch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="card card-hover group relative flex items-center justify-between gap-3 overflow-hidden px-4 py-3.5 sm:px-5"
                  style={
                    isLastRead
                      ? { borderColor: `rgba(${SERIES.rgb},0.55)`, background: `rgba(${SERIES.rgb},0.07)` }
                      : undefined
                  }
                >
                  {isLastRead && (
                    <span
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ background: SERIES.color }}
                    />
                  )}

                  <Link
                    href={`/novel/${ch.chapter_number}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-ink font-display text-lg font-bold"
                      style={isLastRead ? { color: SERIES.color, borderColor: `rgba(${SERIES.rgb},0.5)` } : undefined}
                    >
                      {isLastRead ? <Check size={18} strokeWidth={2.6} style={{ color: SERIES.color }} /> : ch.chapter_number}
                    </span>

                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-paper">
                          {ch.title || `Chapter ${ch.chapter_number}`}
                        </span>
                        {isLastRead && (
                          <span
                            className="rounded-full px-2 py-0.5 font-display text-[9px] font-bold uppercase tracking-[0.14em] text-ink"
                            style={{ background: SERIES.color }}
                          >
                            Continue
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-faint">
                        {ch.created_at && (
                          <span>
                            {new Date(ch.created_at).toLocaleDateString("en-KE", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock size={11} /> {readTime}
                        </span>
                      </span>
                    </span>
                  </Link>

                  <Link
                    href={`/novel/${ch.chapter_number}`}
                    aria-label={`Read chapter ${ch.chapter_number}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-all group-hover:border-paper/40 group-hover:text-paper"
                  >
                    <ChevronRight size={16} />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
