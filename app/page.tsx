"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Clock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
} from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import { characters } from "../lib/wikiData";

/* ─── Series data ──────────────────────────────────────────────── */
type Series = {
  index: number;
  mangaId: number;
  no: string;
  title: string;
  kind: string;
  label: string;
  tagline: string;
  genre: string[];
  chapters: string;
  cover: string | null;
  description: string;
  href: string;
  color: string;
  rgb: string;
};

const SERIES: Series[] = [
  {
    index: 0,
    mangaId: 1,
    no: "01",
    title: "SPECTRAL RIFT",
    kind: "Manga",
    label: "Manga · Vol. I",
    tagline: "When shadows bleed through",
    genre: ["Supernatural", "Action", "Urban Fantasy"],
    chapters: "20+",
    cover: "/spectral_rift_cover.jpeg",
    description:
      "Shadows leak into Nairobi. Squad 7 races against a growing rift between worlds — and the darkness is learning to hunt.",
    href: "/read?manga=1",
    color: "#A78BFA",
    rgb: "167,139,250",
  },
  {
    index: 1,
    mangaId: 2,
    no: "02",
    title: "URITHI",
    kind: "Manga",
    label: "Manga · Dark Fantasy",
    tagline: "Blood always remembers",
    genre: ["Dark Fantasy", "Drama", "Heritage"],
    chapters: "15+",
    cover: "/urithi_cover.jpeg",
    description:
      "Ancient bloodlines wake to a modern reckoning. Heritage becomes power. Legacy becomes curse. Some gifts are chains.",
    href: "/read?manga=2",
    color: "#F5A524",
    rgb: "245,165,36",
  },
  {
    index: 2,
    mangaId: 3,
    no: "03",
    title: "KATIKATI",
    kind: "Manhwa",
    label: "Manhwa · Supernatural",
    tagline: "They are not alone.",
    genre: ["Supernatural", "Mystery", "Thriller"],
    chapters: "Soon",
    cover: "/katikati_cover.jpeg",
    description:
      "Nine young Kenyans. An endless mall. No memory of how they got there. They must escape Katikati — the in-between — without knowing that getting out comes at a cost.",
    href: "/read?manga=3",
    color: "#FF6B9D",
    rgb: "255,107,157",
  },
  {
    index: 3,
    mangaId: 0,
    no: "04",
    title: "TALES OF THE 47",
    kind: "Light Novel",
    label: "Light Novel · Folklore",
    tagline: "The untold become legend",
    genre: ["Folklore", "Historical", "Drama"],
    chapters: "12+",
    cover: null,
    description:
      "Forty-seven folk legends reimagined. Voices that history silenced. Stories that were stolen — finally told.",
    href: "/novel",
    color: "#38BDF8",
    rgb: "56,189,248",
  },
];

const MARQUEE = [
  "Spectral Rift",
  "Urithi",
  "Katikati",
  "Tales of the 47",
  "Shadows bleed through",
  "Blood always remembers",
  "The in-between",
  "Nairobi",
];

interface Chapter {
  id: string;
  manga_id?: number;
  chapter_number: number;
  title: string;
  created_at: string;
  type: "manga" | "novel";
}

interface ReadingHistory {
  [key: string]: { chapter: string; page?: number; timestamp: number; title: string };
}

function seriesNameById(mangaId?: number): string {
  if (mangaId === 1) return "Spectral Rift";
  if (mangaId === 2) return "Urithi";
  if (mangaId === 3) return "Katikati";
  return "Tales of the 47";
}

function seriesColorById(mangaId?: number): string {
  if (mangaId === 1) return "#A78BFA";
  if (mangaId === 2) return "#F5A524";
  if (mangaId === 3) return "#FF6B9D";
  return "#38BDF8";
}

function isNew(dateStr: string) {
  return Date.now() - new Date(dateStr).getTime() < 7 * 24 * 60 * 60 * 1000;
}

/* ════════════════════════════════════════════════════════════════ */
export default function Home() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [latestChapters, setLatestChapters] = useState<Chapter[]>([]);
  const [history, setHistory] = useState<ReadingHistory | null>(null);
  const [loadedHist, setLoadedHist] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setActive((p) => (p + 1) % SERIES.length), 6500);
    return () => clearTimeout(t);
  }, [active, paused]);

  useEffect(() => {
    const saved = localStorage.getItem("user_reading_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        /* ignore bad history */
      }
    }
    setLoadedHist(true);

    (async () => {
      const [{ data: manga }, { data: novel }] = await Promise.all([
        supabase
          .from("manga_chapters")
          .select("id, manga_id, chapter_number, title, created_at")
          .order("created_at", { ascending: false })
          .limit(8),
        supabase
          .from("novel_chapters")
          .select("id, chapter_number, title, created_at")
          .order("created_at", { ascending: false })
          .limit(4),
      ]);
      const combined: Chapter[] = [
        ...(manga || []).map((c) => ({ ...c, id: String(c.id), type: "manga" as const })),
        ...(novel || []).map((c) => ({ ...c, id: String(c.id), type: "novel" as const })),
      ]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 8);
      setLatestChapters(combined);
    })();
  }, []);

  const latestRead = (() => {
    if (!history) return null;
    const items = Object.entries(history).map(([key, d]) => ({ key, ...d }));
    return items.length ? items.sort((a, b) => b.timestamp - a.timestamp)[0] : null;
  })();

  const s = SERIES[active];

  const resumeHref = latestRead
    ? latestRead.key === "novel" || latestRead.key === "0"
      ? `/novel/${latestRead.chapter}`
      : `/read/${latestRead.chapter}?manga=${latestRead.key}&page=${latestRead.page || 0}`
    : "/read";

  return (
    <main className="overflow-x-hidden">
      {/* ══════════════════ HERO ══════════════════ */}
      <section
        className="relative overflow-hidden border-b border-line"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Ambient background that follows the active series */}
        <div key={`bg-${active}`} className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background: `radial-gradient(70% 60% at 85% 10%, rgba(${s.rgb},0.20) 0%, transparent 65%)`,
            }}
          />
          {s.cover && (
            <div
              className="absolute inset-y-0 right-0 w-full bg-cover bg-center opacity-[0.07] blur-2xl lg:w-3/5"
              style={{ backgroundImage: `url('${s.cover}')` }}
            />
          )}
        </div>
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" />

        <div className="wrap relative pb-8 pt-12 lg:pb-10 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            {/* ── Text ── */}
            <div className="lg:col-span-7">
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="chip border-flame/30 bg-flame/10 text-flame">
                  <span className="live-dot" />
                  New chapters
                </span>
                <span className="chip">{s.kind}</span>
                <span className="chip">{s.genre[0]}</span>
              </div>

              <div>
                <h1
                  className="text-balance font-display font-bold uppercase leading-[0.88] tracking-[-0.03em]"
                  style={{ fontSize: "clamp(2.9rem, 8vw, 6.4rem)" }}
                >
                  {s.title}
                </h1>
                <p
                  className="mt-4 font-serif italic leading-none"
                  style={{ fontSize: "clamp(1.6rem, 3.4vw, 2.5rem)", color: s.color }}
                >
                  {s.tagline}
                </p>
                <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">
                  {s.description}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href={s.href} className="btn btn-flame">
                    <Play size={15} fill="currentColor" />
                    Read now
                  </Link>
                  <Link href={s.mangaId === 0 ? "/novel" : "/read"} className="btn btn-ghost">
                    All chapters
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>

              {/* Stats */}
              <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6">
                {[
                  ["04", "Series"],
                  ["60+", "Chapters"],
                  ["07", "Characters"],
                ].map(([n, l]) => (
                  <div key={l}>
                    <div className="font-display text-3xl font-bold leading-none">{n}</div>
                    <div className="eyebrow mt-1.5">{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Cover panel ── */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-full max-w-[340px] lg:max-w-none">
                <div className="relative">
                    {/* Offset paper sheet behind the cover */}
                    <div
                      className="absolute inset-0 translate-x-3 translate-y-3 rounded-[28px] border"
                      style={{ borderColor: `rgba(${s.rgb},0.35)`, background: `rgba(${s.rgb},0.08)` }}
                    />
                    <Link
                      href={s.href}
                      className="card grain relative block aspect-[3/4] overflow-hidden rounded-[28px] border-2"
                      style={{ borderColor: `rgba(${s.rgb},0.45)`, background: `rgba(${s.rgb},0.10)` }}
                    >
                      {s.cover ? (
                        <img
                          src={s.cover}
                          alt={s.title}
                          className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 hover:scale-[1.03]"
                        />
                      ) : (
                        <div
                          className="absolute inset-0 flex flex-col items-center justify-center gap-3"
                          style={{ background: `linear-gradient(160deg, rgba(${s.rgb},0.30), #0a0a0c 75%)` }}
                        >
                          <BookOpen size={56} style={{ color: s.color }} strokeWidth={1.4} />
                          <span className="font-serif text-6xl italic" style={{ color: s.color }}>
                            47
                          </span>
                          <span className="eyebrow text-paper/60">Light Novel</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent" />
                      <div className="absolute left-4 top-4 rounded-full border border-paper/20 bg-ink/60 px-3 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.2em] backdrop-blur">
                        Vol. {s.no}
                      </div>
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                        <div>
                          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-paper/60">
                            {s.label}
                          </p>
                          <p className="mt-1 font-display text-xl font-bold uppercase tracking-wide">
                            {s.chapters} chapters
                          </p>
                        </div>
                        <span
                          className="flex h-11 w-11 items-center justify-center rounded-full text-ink"
                          style={{ background: s.color }}
                        >
                          <ArrowUpRight size={18} />
                        </span>
                      </div>
                    </Link>
                </div>
              </div>
            </div>
          </div>

          {/* ── Series switcher ── */}
          <div className="mt-12 border-t border-line pt-6">
            <div className="mb-4 flex items-center gap-3 md:hidden">
              <button
                type="button"
                aria-label="Previous series"
                onClick={() => setActive((p) => (p - 1 + SERIES.length) % SERIES.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="font-display text-xs tracking-[0.2em] text-muted">
                {active + 1} / {SERIES.length}
              </span>
              <button
                type="button"
                aria-label="Next series"
                onClick={() => setActive((p) => (p + 1) % SERIES.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {SERIES.map((ser, i) => {
                const on = active === i;
                return (
                  <button
                    key={ser.title}
                    type="button"
                    onClick={() => setActive(i)}
                    className="group relative overflow-hidden rounded-2xl border p-4 text-left transition-all"
                    style={{
                      borderColor: on ? `rgba(${ser.rgb},0.6)` : undefined,
                      background: on ? `rgba(${ser.rgb},0.10)` : undefined,
                    }}
                  >
                    {ser.cover && (
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-opacity duration-300"
                        style={{
                          backgroundImage: `url('${ser.cover}')`,
                          opacity: on ? 0.16 : 0.05,
                        }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-2">
                      <span
                        className="font-display text-[10px] font-semibold tracking-[0.2em]"
                        style={{ color: on ? ser.color : undefined }}
                      >
                        {ser.no}
                      </span>
                      {on && !paused && (
                        <span className="live-dot" style={{ background: ser.color }} />
                      )}
                    </div>
                    <div
                      className={`relative mt-6 truncate font-display text-sm font-semibold uppercase tracking-wide transition-colors ${
                        on ? "text-paper" : "text-muted group-hover:text-paper"
                      }`}
                    >
                      {ser.title}
                    </div>
                    <div className="relative mt-0.5 text-[11px] text-faint">{ser.kind}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════ MARQUEE ══════════════════ */}
      <div className="overflow-hidden border-b border-line bg-ink-2/60 py-4">
        <div className="animate-marquee flex w-max items-center gap-8">
          {[...MARQUEE, ...MARQUEE].map((word, i) => (
            <span key={i} className="flex items-center gap-8">
              <span className="font-display text-xs font-medium uppercase tracking-[0.24em] text-muted">
                {word}
              </span>
              <span className="text-flame">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* ══════════════════ CONTINUE READING ══════════════════ */}
      {loadedHist && latestRead && (
        <div className="wrap pt-8">
          <Link
            href={resumeHref}
            className="card card-hover flex flex-wrap items-center justify-between gap-4 p-5"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-flame text-ink">
                <Play size={18} fill="currentColor" />
              </span>
              <div>
                <p className="eyebrow text-flame">Continue reading</p>
                <p className="mt-0.5 font-display text-lg font-semibold">
                  {latestRead.title || "Your last chapter"}
                  <span className="ml-2 text-sm font-normal text-muted">
                    Ch. {latestRead.chapter}
                  </span>
                </p>
              </div>
            </div>
            <span className="btn btn-ghost btn-sm">
              Jump back in
              <ChevronRight size={14} />
            </span>
          </Link>
        </div>
      )}

      {/* ══════════════════ COLLECTION ══════════════════ */}
      <section className="wrap pt-16 lg:pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The catalogue</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-[-0.02em] sm:text-5xl">
              Four worlds.{" "}
              <span className="font-serif font-normal italic normal-case tracking-normal text-flame">
                One universe.
              </span>
            </h2>
          </div>
          <Link href="/read" className="btn btn-ghost btn-sm">
            Manga library <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SERIES.map((ser, i) => (
            <motion.div
              key={ser.title}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: i * 0.07 }}
            >
              <Link href={ser.href} className="card card-hover group block overflow-hidden">
                <div className="relative h-72 overflow-hidden">
                  {ser.cover ? (
                    <img
                      src={ser.cover}
                      alt={ser.title}
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-2"
                      style={{ background: `linear-gradient(160deg, rgba(${ser.rgb},0.32), #0a0a0c 78%)` }}
                    >
                      <BookOpen size={44} style={{ color: ser.color }} strokeWidth={1.4} />
                      <span className="font-serif text-5xl italic" style={{ color: ser.color }}>
                        47
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-ink-2/20 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 font-display text-[10px] font-semibold tracking-[0.18em] text-paper backdrop-blur">
                    {ser.no}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur" style={{ color: ser.color }}>
                    {ser.chapters}
                  </span>
                </div>

                <div className="p-5">
                  <p className="font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: ser.color }}>
                    {ser.label}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-none tracking-tight">
                    {ser.title}
                  </h3>
                  <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">
                    {ser.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="font-display text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: ser.color }}>
                      {ser.mangaId === 0 ? "Read novel" : "Read manga"}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted transition-all group-hover:border-paper/40 group-hover:text-paper">
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══════════════════ LATEST DROPS ══════════════════ */}
      <section className="wrap pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Fresh from the studio</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-[-0.02em] sm:text-5xl">
              Latest drops
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/read" className="btn btn-ghost btn-sm">Manga</Link>
            <Link href="/novel" className="btn btn-ghost btn-sm">Novels</Link>
          </div>
        </div>

        {latestChapters.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {latestChapters.map((ch) => {
              const color = seriesColorById(ch.manga_id);
              const cover = SERIES.find((x) => x.mangaId === ch.manga_id)?.cover ?? null;
              const href =
                ch.type === "manga" ? `/read/${ch.chapter_number}?manga=${ch.manga_id}` : `/novel/${ch.chapter_number}`;
              return (
                <Link
                  key={`${ch.type}-${ch.id}`}
                  href={href}
                  className="card card-hover group overflow-hidden"
                >
                  <div className="relative h-36 overflow-hidden bg-ink-3">
                    {cover ? (
                      <img src={cover} alt="" className="h-full w-full object-cover object-top opacity-80 transition-opacity group-hover:opacity-100" />
                    ) : (
                      <div
                        className="h-full w-full"
                        style={{ background: `linear-gradient(140deg, rgba(${seriesRgb(ch.manga_id)},0.35), transparent)` }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-transparent to-transparent" />
                    {isNew(ch.created_at) && (
                      <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-flame px-2 py-0.5 font-display text-[9px] font-bold uppercase tracking-[0.14em] text-ink">
                        <Flame size={9} /> New
                      </span>
                    )}
                    <span className="absolute bottom-2.5 left-3 font-display text-2xl font-bold leading-none text-paper drop-shadow">
                      Ch. {ch.chapter_number}
                    </span>
                    <span
                      className="absolute bottom-3 right-3 rounded-full border px-2 py-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.12em]"
                      style={{ color, borderColor: `rgba(${seriesRgb(ch.manga_id)},0.4)`, background: "rgba(10,10,12,0.7)" }}
                    >
                      {ch.type === "manga" ? "Manga" : "Novel"}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="font-display text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color }}>
                      {ch.type === "novel" ? "Tales of the 47" : seriesNameById(ch.manga_id)}
                    </p>
                    <p className="mt-1.5 line-clamp-2 min-h-[2.4em] text-[13px] font-medium leading-snug text-paper/85">
                      {ch.title || `Chapter ${ch.chapter_number}`}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 text-[11px] text-faint">
                      <Clock size={11} />
                      {new Date(ch.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="card grid gap-6 p-8 sm:grid-cols-2 sm:items-center">
            <div>
              <p className="eyebrow">Archive</p>
              <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-tight">
                New chapters land here first.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Follow Spectral Rift, Urithi or Tales of the 47. Every new drop shows up in this feed the
                moment it is published.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 sm:justify-end">
              <Link href="/read" className="btn btn-flame">Open manga</Link>
              <Link href="/novel" className="btn btn-ghost">Open novels</Link>
            </div>
          </div>
        )}
      </section>

      {/* ══════════════════ CHARACTERS ══════════════════ */}
      <section className="wrap pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Dramatis personae</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-[-0.02em] sm:text-5xl">
              Meet the{" "}
              <span className="font-serif font-normal italic normal-case tracking-normal text-gold">squad</span>
            </h2>
          </div>
          <Link href="/wiki" className="btn btn-ghost btn-sm">
            Character archive <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {characters.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: i * 0.04 }}
            >
              <Link href="/wiki" className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-line bg-ink-2">
                <img
                  src={c.image}
                  alt={c.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="font-display text-sm font-bold uppercase tracking-wide">{c.name}</p>
                  <p className="truncate text-[10px] text-muted">{c.role.split("/")[0].trim()}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </main>
  );
}

function seriesRgb(mangaId?: number): string {
  if (mangaId === 1) return "167,139,250";
  if (mangaId === 2) return "245,165,36";
  if (mangaId === 3) return "255,107,157";
  return "56,189,248";
}
