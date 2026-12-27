"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import {
  Trash2,
  BookOpen,
  Play,
  Check,
  ArrowRight,
  ChevronRight,
  Layers,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import DownloadButton from "../../components/DownloadButton";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const MANGA_META = [
  {
    id: 1,
    title: "SPECTRAL RIFT",
    verb: "Manga · Vol. I",
    cover: "/spectral_rift_cover.jpeg",
    description:
      "Shadows leak into Nairobi. Squad 7 races against a growing rift between worlds — and the darkness is learning to hunt.",
    genre: ["Supernatural", "Action", "Urban Fantasy"],
    status: "Ongoing",
    color: "#A78BFA",
    rgb: "167,139,250",
  },
  {
    id: 2,
    title: "URITHI",
    verb: "Manga · Dark Fantasy",
    cover: "/urithi_cover.jpeg",
    description:
      "Ancient bloodlines wake to a modern reckoning. Heritage becomes power. Legacy becomes curse. Some gifts are chains.",
    genre: ["Dark Fantasy", "Drama", "Heritage"],
    status: "Ongoing",
    color: "#F5A524",
    rgb: "245,165,36",
  },
  {
    id: 3,
    title: "KATIKATI",
    verb: "Manhwa · Supernatural",
    cover: "/katikati_cover.jpeg",
    description:
      "Nine young Kenyans. An endless mall. No memory of how they got there. They must escape Katikati — the in between — without knowing that getting out comes at a cost.",
    genre: ["Supernatural", "Mystery", "Thriller"],
    status: "Coming Soon",
    color: "#FF6B9D",
    rgb: "255,107,157",
  },
];

function LibraryContent() {
  const searchParams = useSearchParams();
  const urlMangaId = searchParams.get("manga");

  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeManga, setActiveManga] = useState<number>(urlMangaId ? parseInt(urlMangaId) : 1);
  const [readingHistory, setReadingHistory] = useState<Record<string, any>>({});

  const series = MANGA_META.find((s) => s.id === activeManga) || MANGA_META[0];

  useEffect(() => {
    const hist = localStorage.getItem("user_reading_history");
    if (hist) {
      try {
        setReadingHistory(JSON.parse(hist));
      } catch {
        /* ignore bad history */
      }
    }
  }, []);

  useEffect(() => {
    if (urlMangaId && MANGA_META.some((m) => m.id === parseInt(urlMangaId))) {
      setActiveManga(parseInt(urlMangaId));
    }
  }, [urlMangaId]);

  const clearAllOffline = async () => {
    if (!confirm("This will delete ALL downloaded chapters from your device. Proceed?")) return;
    localStorage.removeItem("offline_library");
    const cacheNames = await window.caches.keys();
    for (const name of cacheNames) {
      if (name.startsWith("manga-")) await window.caches.delete(name);
    }
    window.location.reload();
  };

  useEffect(() => {
    const fetchChapters = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("manga_chapters")
        .select("*")
        .eq("manga_id", activeManga)
        .order("chapter_number", { ascending: true });

      if (!error && data && data.length > 0) {
        setChapters(data);
      } else {
        const offlineData = localStorage.getItem("offline_library");
        if (offlineData) {
          const parsedData = JSON.parse(offlineData);
          const filtered = parsedData
            .filter((c: any) => String(c.manga_id) === String(activeManga))
            .sort((a: any, b: any) => a.chapter_number - b.chapter_number);
          setChapters(filtered);
        } else {
          setChapters([]);
        }
      }
      setLoading(false);
    };
    fetchChapters();
  }, [activeManga]);

  const lastReadChapter = readingHistory[String(activeManga)]?.chapter;

  return (
    <main className="relative min-h-screen">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(60% 70% at 80% 0%, rgba(${series.rgb},0.16), transparent 70%)` }}
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="wrap relative py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">The catalogue</p>
              <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none tracking-[-0.03em] sm:text-6xl">
                Manga{" "}
                <span className="font-serif font-normal italic normal-case tracking-normal" style={{ color: series.color }}>
                  library
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
                Choose your universe. Read newest chapters first, save them offline and pick up where you
                stopped.
              </p>
            </div>
            <button
              type="button"
              onClick={clearAllOffline}
              className="btn btn-ghost btn-sm text-muted"
            >
              <Trash2 size={13} /> Clear offline
            </button>
          </div>

          {/* Series switcher */}
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {MANGA_META.map((ser) => {
              const on = activeManga === ser.id;
              return (
                <button
                  key={ser.id}
                  type="button"
                  onClick={() => setActiveManga(ser.id)}
                  className="group relative overflow-hidden rounded-2xl border p-0 text-left transition-all"
                  style={{
                    borderColor: on ? `rgba(${ser.rgb},0.65)` : undefined,
                    borderWidth: 1,
                    boxShadow: on ? `0 12px 40px rgba(${ser.rgb},0.14)` : undefined,
                  }}
                >
                  <div className="relative h-36 overflow-hidden bg-ink-3">
                    <img
                      src={ser.cover}
                      alt={ser.title}
                      className="h-full w-full object-cover object-top transition-all duration-500"
                      style={{ opacity: on ? 0.85 : 0.35 }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-ink-2/40 to-transparent" />
                    <span
                      className="absolute left-3 top-3 rounded-full px-2.5 py-1 font-display text-[10px] font-semibold tracking-[0.16em] backdrop-blur"
                      style={{ color: on ? ser.color : "#a29d92", background: "rgba(10,10,12,0.65)" }}
                    >
                      0{ser.id}
                    </span>
                    {on && (
                      <span
                        className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full text-ink"
                        style={{ background: ser.color }}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div className="bg-ink-2 p-4">
                    <div className="font-display text-lg font-bold uppercase tracking-wide">{ser.title}</div>
                    <div className="mt-1 text-[11px] text-faint">{ser.verb}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="wrap py-10 lg:py-14">
        {/* Active series panel */}
        <AnimatePresence mode="wait">
          <motion.section
            key={activeManga}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="card grid gap-6 p-6 sm:grid-cols-[140px_1fr] lg:grid-cols-[170px_1fr] lg:p-8"
          >
            <Link
              href={chapters.length ? `/read/${chapters[0].chapter_number}?manga=${activeManga}` : "#"}
              className="relative block aspect-[2/3] w-full max-w-[170px] overflow-hidden rounded-2xl border"
              style={{ borderColor: `rgba(${series.rgb},0.4)` }}
            >
              <img src={series.cover} alt={series.title} className="h-full w-full object-cover object-top" />
            </Link>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: series.color }}>
                  Now reading
                </p>
                <span className="chip">
                  <span className={series.status === "Ongoing" ? "live-dot" : "h-1.5 w-1.5 rounded-full bg-faint"} />
                  {series.status}
                </span>
              </div>
              <h2 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
                {series.title}
              </h2>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {series.genre.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: series.color, borderColor: `rgba(${series.rgb},0.3)` }}
                  >
                    {g}
                  </span>
                ))}
              </div>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">{series.description}</p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {chapters.length > 0 && (
                  <Link
                    href={`/read/${lastReadChapter || chapters[0].chapter_number}?manga=${activeManga}`}
                    className="btn btn-flame"
                  >
                    <Play size={14} fill="currentColor" />
                    {lastReadChapter ? `Resume Ch. ${lastReadChapter}` : "Start Ch. 1"}
                  </Link>
                )}
                <span className="text-xs text-faint">
                  {loading ? "Loading chapters…" : `${chapters.length} chapter${chapters.length === 1 ? "" : "s"} available`}
                </span>
              </div>
            </div>
          </motion.section>
        </AnimatePresence>

        {/* Chapter list */}
        <div className="mt-12 mb-5 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            Chapters
          </h3>
          {!loading && chapters.length > 0 && (
            <span className="font-display text-[11px] uppercase tracking-[0.18em]" style={{ color: series.color }}>
              {series.title}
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
              No chapters in this universe yet.
            </p>
            <p className="max-w-sm text-sm text-faint">
              The first chapter has not dropped. Check back soon or explore another series above.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {chapters.map((chapter, idx) => {
              const isLastRead = String(chapter.chapter_number) === String(lastReadChapter);
              return (
                <motion.div
                  key={chapter.id || chapter.chapter_number}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="card card-hover group relative flex items-center justify-between gap-3 overflow-hidden px-4 py-3.5 sm:px-5"
                  style={
                    isLastRead
                      ? { borderColor: `rgba(${series.rgb},0.55)`, background: `rgba(${series.rgb},0.07)` }
                      : undefined
                  }
                >
                  {isLastRead && (
                    <span
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ background: series.color }}
                    />
                  )}
                  <Link
                    href={`/read/${chapter.chapter_number}?manga=${activeManga}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-ink font-display text-lg font-bold"
                      style={isLastRead ? { color: series.color, borderColor: `rgba(${series.rgb},0.5)` } : undefined}
                    >
                      {chapter.chapter_number}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-paper">
                          {chapter.title || `Chapter ${chapter.chapter_number}`}
                        </span>
                        {isLastRead && (
                          <span
                            className="rounded-full px-2 py-0.5 font-display text-[9px] font-bold uppercase tracking-[0.14em] text-ink"
                            style={{ background: series.color }}
                          >
                            Continue
                          </span>
                        )}
                      </span>
                      {chapter.created_at && (
                        <span className="mt-0.5 block text-[11px] text-faint">
                          {new Date(chapter.created_at).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </span>
                  </Link>

                  <div className="flex shrink-0 items-center gap-2">
                    <div onClick={(e) => e.stopPropagation()}>
                      <DownloadButton
                        mangaId={activeManga}
                        chapterId={chapter.chapter_number}
                        chapterNumber={chapter.chapter_number}
                        title={chapter.title}
                      />
                    </div>
                    <Link
                      href={`/read/${chapter.chapter_number}?manga=${activeManga}`}
                      aria-label={`Read chapter ${chapter.chapter_number}`}
                      className="hidden h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition-all group-hover:border-paper/40 group-hover:text-paper sm:flex"
                    >
                      <ChevronRight size={16} />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-ink-2 p-6">
          <div className="flex items-center gap-3">
            <Layers size={18} className="text-flame" />
            <p className="text-sm text-muted">Looking for folklore and long-form prose?</p>
          </div>
          <Link href="/novel" className="btn btn-ghost btn-sm">
            Novel library <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function MangaIndex() {
  return (
    <Suspense
      fallback={
        <main className="wrap flex min-h-[60vh] items-center justify-center">
          <span className="eyebrow">Loading library…</span>
        </main>
      }
    >
      <LibraryContent />
    </Suspense>
  );
}
