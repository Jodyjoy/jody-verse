"use client";

import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  LayoutList,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Settings,
  ArrowRight,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import CommentSection from "./CommentSection";
import SocialStats from "./SocialStats";
import BookmarkButton from "./BookmarkButton";
import SubscribeButton from "./SubscribeButton";
import ChapterReactions from "./ChapterReactions";
import { motion, AnimatePresence } from "framer-motion";

const SERIES_META: Record<string, { color: string; rgb: string; cover: string | null; label: string }> = {
  "1": { color: "#A78BFA", rgb: "167,139,250", cover: "/spectral_rift_cover.jpeg", label: "Spectral Rift" },
  "2": { color: "#F5A524", rgb: "245,165,36", cover: "/urithi_cover.jpeg", label: "Urithi" },
  "3": { color: "#FF6B9D", rgb: "255,107,157", cover: "/katikati_cover.jpeg", label: "Katikati" },
};

interface MangaPage {
  id: number | string;
  url: string;
}

export default function MangaReader() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const mangaId = searchParams.get("manga") || "1";
  const targetPageParam = searchParams.get("page");

  const meta = SERIES_META[mangaId] || SERIES_META["1"];
  const mangaTitle = mangaId === "1" ? "SPECTRAL RIFT" : mangaId === "2" ? "URITHI" : "KATIKATI";
  const uniqueSlug = `manga-${mangaId}-ch-${id}`;

  const [pages, setPages] = useState<MangaPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [readingMode, setReadingMode] = useState<"webtoon" | "manga">("webtoon");
  const [currentPage, setCurrentPage] = useState(0);
  const [showHeader, setShowHeader] = useState(true);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [hasScrolledToTarget, setHasScrolledToTarget] = useState(false);

  const lastScrollY = useRef(0);
  const pageRefs = useRef<HTMLDivElement[]>([]);
  const touchStartX = useRef<number | null>(null);

  /* Frame mode: swipe + keyboard */
  useEffect(() => {
    if (readingMode !== "manga") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setCurrentPage((p) => Math.max(0, p - 1));
      if (e.key === "ArrowRight") setCurrentPage((p) => Math.min(pages.length - 1, p + 1));
    };
    const onTouchStart = (e: TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartX.current === null) return;
      const delta = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(delta) < 50) return;
      if (delta > 0) setCurrentPage((p) => Math.min(pages.length - 1, p + 1));
      else setCurrentPage((p) => Math.max(0, p - 1));
      touchStartX.current = null;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [readingMode, pages.length]);

  /* 1. Fetch pages (online, then offline fallback) */
  useEffect(() => {
    if (!id) return;
    const fetchPages = async () => {
      setLoading(true);
      let onlineData = null;
      let fetchError = null;
      try {
        const { data, error } = await supabase
          .from("manga_pages")
          .select("*")
          .eq("manga_id", mangaId)
          .eq("chapter_id", id)
          .order("page_number", { ascending: true });
        if (error) fetchError = error;
        else onlineData = data;
      } catch (err) {
        fetchError = err;
      }
      if (!fetchError && onlineData && onlineData.length > 0) {
        setPages(onlineData.map((p: any) => ({ id: p.id, url: p.image_url })));
      } else {
        const offlineData = localStorage.getItem("offline_library");
        if (offlineData) {
          const library = JSON.parse(offlineData);
          const saved = library.find(
            (c: any) => String(c.chapter_number) === String(id) && String(c.manga_id) === String(mangaId)
          );
          if (saved?.pages) {
            setPages(saved.pages.map((url: string, i: number) => ({ id: `offline-${i}`, url })));
          }
        }
      }
      setLoading(false);
    };
    fetchPages();
  }, [id, mangaId]);

  /* 2. Saved reading mode */
  useEffect(() => {
    const saved = localStorage.getItem("preferred_reading_mode");
    if (saved === "webtoon" || saved === "manga") setReadingMode(saved);
  }, []);

  /* 3. Jump to saved page */
  useEffect(() => {
    if (!loading && pages.length > 0 && targetPageParam) {
      const parsed = parseInt(targetPageParam);
      if (parsed >= 0 && parsed < pages.length) {
        setCurrentPage(parsed);
        if (readingMode === "webtoon" && !hasScrolledToTarget) {
          setTimeout(() => {
            const el = pageRefs.current[parsed];
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "start" });
              setHasScrolledToTarget(true);
            }
          }, 400);
        }
      }
    }
  }, [loading, pages, targetPageParam, readingMode, hasScrolledToTarget]);

  /* 4. Save reading history */
  useEffect(() => {
    if (!loading && pages.length > 0) {
      const hist = JSON.parse(localStorage.getItem("user_reading_history") || "{}");
      hist[mangaId] = { chapter: id, page: currentPage, timestamp: Date.now(), title: mangaTitle };
      localStorage.setItem("user_reading_history", JSON.stringify(hist));
    }
  }, [currentPage, loading, pages, id, mangaId, mangaTitle]);

  /* 5. Scroll progress + header hide */
  useEffect(() => {
    if (readingMode !== "webtoon") return;
    const onScroll = () => {
      const y = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) setProgress((y / total) * 100);
      setShowHeader(y <= lastScrollY.current || y <= 80);
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [readingMode]);

  useEffect(() => {
    if (readingMode === "manga" && pages.length > 0) {
      setProgress(((currentPage + 1) / pages.length) * 100);
    }
  }, [currentPage, readingMode, pages]);

  /* 6. XP reward near the end */
  useEffect(() => {
    if (progress > 90 && !xpAwarded) {
      setXpAwarded(true);
      (async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) await supabase.rpc("add_xp", { amount: 50 });
      })();
    }
  }, [progress, xpAwarded]);

  const handleModeChange = (mode: "webtoon" | "manga") => {
    setReadingMode(mode);
    localStorage.setItem("preferred_reading_mode", mode);
    setShowSettingsDrawer(false);
    setHasScrolledToTarget(false);
    setCurrentPage(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chapterNum = Number(id);
  const goToChapter = (n: number) => {
    router.push(`/read/${n}?manga=${mangaId}`);
    setCurrentPage(0);
    setProgress(0);
  };

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage: meta.cover ? `url('${meta.cover}')` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(50% 40% at 50% 45%, rgba(${meta.rgb},0.22), transparent 70%)` }}
        />
        <div className="relative text-center">
          <p className="eyebrow" style={{ color: meta.color }}>
            {meta.label}
          </p>
          <p className="mt-3 font-display text-3xl font-bold uppercase tracking-tight">{mangaTitle}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.24em] text-muted">
            Chapter {id} · Preparing
          </p>
          <div className="mx-auto mt-9 h-1 w-48 overflow-hidden rounded-full bg-ink-3">
            <motion.div
              animate={{ x: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 1.3, ease: "easeInOut" }}
              className="h-full w-1/2 rounded-full"
              style={{ background: meta.color }}
            />
          </div>
        </div>
      </main>
    );
  }

  /* ── Reader ───────────────────────────────────────────────── */
  return (
    <div className="relative flex min-h-screen flex-col bg-ink">
      {/* Top HUD */}
      <motion.header
        animate={{ y: showHeader ? 0 : -76 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-50 h-16 border-b border-line bg-ink/85 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => router.push(`/read?manga=${mangaId}`)}
            aria-label="Back to library"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-paper/70 transition-colors hover:text-paper"
          >
            <ArrowLeft size={17} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-display text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: meta.color }}>
              {meta.label}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted">
              Chapter {id} · Page {pages.length ? currentPage + 1 : 0} of {pages.length}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <BookmarkButton slug={uniqueSlug} title={`${mangaTitle} Ch ${id}`} type="manga" />
            <button
              type="button"
              aria-label="Reading settings"
              onClick={() => setShowSettingsDrawer((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition-colors"
              style={
                showSettingsDrawer
                  ? { color: meta.color, borderColor: `rgba(${meta.rgb},0.55)`, background: `rgba(${meta.rgb},0.12)` }
                  : undefined
              }
            >
              <Settings size={16} />
            </button>
          </div>
        </div>

        <div
          className="absolute bottom-0 left-0 h-0.5 transition-[width] duration-150"
          style={{ width: `${progress}%`, background: meta.color }}
        />
      </motion.header>

      {/* Settings popover */}
      <AnimatePresence>
        {showSettingsDrawer && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowSettingsDrawer(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="card fixed right-4 top-[72px] z-50 w-64 bg-ink-2/95 p-4 backdrop-blur-xl"
              style={{ borderColor: `rgba(${meta.rgb},0.3)` }}
            >
              <p className="eyebrow mb-3">Reading mode</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { mode: "webtoon", label: "Vertical", Icon: LayoutList, desc: "Scroll down" },
                    { mode: "manga", label: "Frame", Icon: BookOpen, desc: "Page by page" },
                  ] as const
                ).map(({ mode, label, Icon, desc }) => {
                  const on = readingMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleModeChange(mode)}
                      className="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 transition-all"
                      style={
                        on
                          ? { borderColor: `rgba(${meta.rgb},0.65)`, background: `rgba(${meta.rgb},0.14)`, color: "#f5f1e8" }
                          : { color: "#a29d92" }
                      }
                    >
                      <Icon size={18} />
                      <span className="font-display text-xs font-semibold uppercase tracking-[0.12em]">{label}</span>
                      <span className="text-[10px] text-faint">{desc}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 border-t border-line pt-3">
                <p className="eyebrow mb-2">Frame mode shortcuts</p>
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium" style={{ color: meta.color }}>← →</span>
                  <span className="text-muted">Turn page</span>
                </div>
                <div className="mt-1 flex justify-between text-[11px]">
                  <span className="font-medium" style={{ color: meta.color }}>Swipe / tap sides</span>
                  <span className="text-muted">On mobile</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Content */}
      <div
        className="mx-auto w-full flex-1"
        style={{ maxWidth: readingMode === "webtoon" ? 860 : "none" }}
      >
        {pages.length === 0 ? (
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
            <BookOpen size={36} className="text-faint" />
            <p className="font-display text-lg font-semibold uppercase tracking-[0.16em] text-muted">
              No pages found
            </p>
            <p className="text-sm text-faint">
              {mangaTitle} · Ch {id} is offline or empty.
            </p>
            <button type="button" onClick={() => router.push(`/read?manga=${mangaId}`)} className="btn btn-ghost btn-sm mt-2">
              Back to library
            </button>
          </div>
        ) : readingMode === "webtoon" ? (
          /* ── Vertical scroll mode ── */
          <div
            className="flex flex-col px-0 pt-16 sm:px-4"
            onClick={() => setShowHeader((v) => !v)}
          >
            {pages.map((page, index) => (
              <motion.div
                key={page.id}
                ref={(el) => {
                  if (el) pageRefs.current[index] = el;
                }}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                onViewportEnter={() => {
                  if (readingMode === "webtoon") setCurrentPage(index);
                }}
                viewport={{ once: true, margin: "-20% 0px -60% 0px" }}
                transition={{ duration: 0.4 }}
                className="relative w-full"
              >
                <img
                  src={page.url}
                  alt={`Page ${index + 1}`}
                  className="no-save block h-auto w-full select-none"
                  loading={index < 2 ? "eager" : "lazy"}
                />
                {index < pages.length - 1 && <div className="h-1.5 bg-ink" />}
              </motion.div>
            ))}

            {/* End of chapter card */}
            <div className="mx-4 my-8 rounded-2xl border border-line bg-ink-2 p-6 sm:mx-0">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="eyebrow" style={{ color: meta.color }}>End of chapter {id}</p>
                  <p className="mt-1.5 font-display text-2xl font-bold uppercase tracking-tight">{mangaTitle}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={chapterNum <= 1}
                    onClick={() => goToChapter(chapterNum - 1)}
                    className="btn btn-ghost btn-sm"
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => goToChapter(chapterNum + 1)}
                    className="btn btn-sm"
                    style={{ background: meta.color, color: "#0a0a0c" }}
                  >
                    Next chapter <ChevronRight size={14} />
                  </button>
                </div>
              </div>
              <ChapterReactions
                mangaId={parseInt(mangaId)}
                chapterId={parseInt(id as string)}
                accentColor={meta.color}
                accentRgb={meta.rgb}
              />
            </div>
          </div>
        ) : (
          /* ── Frame mode ── */
          <div className="flex min-h-screen flex-col pt-16" onClick={() => setShowHeader((v) => !v)}>
            {/* Tap zones */}
            <div
              className="absolute bottom-20 left-0 top-16 z-10 w-[32%] cursor-w-resize"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentPage((p) => Math.max(0, p - 1));
              }}
            />
            <div
              className="absolute bottom-20 right-0 top-16 z-10 w-[32%] cursor-e-resize"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentPage((p) => Math.min(pages.length - 1, p + 1));
              }}
            />

            <div className="flex flex-1 items-center justify-center overflow-hidden px-4 py-3">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentPage}
                  src={pages[currentPage]?.url}
                  alt={`Frame ${currentPage + 1}`}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="no-save block max-h-[calc(100vh-170px)] max-w-full select-none object-contain"
                />
              </AnimatePresence>
            </div>

            {currentPage === pages.length - 1 && (
              <div className="relative z-20 border-t border-line bg-ink/90 px-5 backdrop-blur">
                <ChapterReactions
                  mangaId={parseInt(mangaId)}
                  chapterId={parseInt(id as string)}
                  accentColor={meta.color}
                  accentRgb={meta.rgb}
                />
              </div>
            )}

            <div className="relative z-20 flex h-[72px] items-center justify-between border-t border-line bg-ink/90 px-4 backdrop-blur">
              <button
                type="button"
                disabled={currentPage === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentPage((p) => p - 1);
                }}
                className="btn btn-ghost btn-sm"
              >
                <ChevronLeft size={15} /> Back
              </button>
              <div className="text-center">
                <div className="font-display text-xl font-bold leading-none">{currentPage + 1}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-faint">of {pages.length}</div>
              </div>
              <button
                type="button"
                disabled={currentPage === pages.length - 1}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentPage((p) => p + 1);
                }}
                className="btn btn-sm"
                style={{ background: meta.color, color: "#0a0a0c" }}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Social + comments */}
      <div className="mx-auto w-full max-w-3xl px-5 pb-10 pt-4">
        <div className="card p-6">
          <SocialStats slug={uniqueSlug} />
          <div className="mt-4">
            <CommentSection slug={uniqueSlug} />
          </div>
        </div>
      </div>

      {/* Chapter navigation footer */}
      <div className="border-t border-line bg-ink-2/70">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-6">
          <button
            type="button"
            onClick={() => goToChapter(chapterNum - 1)}
            disabled={chapterNum <= 1}
            className="btn btn-ghost btn-sm flex-1 sm:flex-none"
          >
            <ArrowLeft size={14} /> Prev chapter
          </button>

          <SubscribeButton accentColor={meta.color} accentRgb={meta.rgb} />

          <button
            type="button"
            onClick={() => goToChapter(chapterNum + 1)}
            className="btn btn-sm flex-1 sm:flex-none"
            style={{ background: meta.color, color: "#0a0a0c" }}
          >
            Next chapter <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
