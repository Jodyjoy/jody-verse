"use client";

import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Settings,
  Moon,
  Sun,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  X,
  Minus,
  Plus,
  ScrollText,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useParams, useRouter } from "next/navigation";
import CommentSection from "./CommentSection";
import SocialStats from "./SocialStats";
import BookmarkButton from "./BookmarkButton";
import { motion, AnimatePresence } from "framer-motion";

/* ─── Smart content formatter (kept from the original reader) ─── */
function formatChapterContent(raw: string): string {
  if (!raw) return "";

  let text = raw;

  text = text.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&quot;/g, '"');
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  const paragraphs = text.split(/\n\n+/);
  const fixed = paragraphs.map((para) => {
    const trimmed = para.trim();
    if (!trimmed) return "";

    const letters = trimmed.replace(/[^a-zA-Z]/g, "");
    const upper = trimmed.replace(/[^A-Z]/g, "");
    const capRatio = letters.length > 0 ? upper.length / letters.length : 0;

    if (capRatio > 0.7 && letters.length > 10) {
      return trimmed.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    }
    return trimmed;
  });

  text = fixed.filter(Boolean).join("\n\n");

  const doubleParagraphs = (text.match(/\n\n/g) || []).length;
  const singleNewlines = (text.match(/\n/g) || []).length;
  if (doubleParagraphs < 3 && singleNewlines > 5) {
    text = text.replace(/\n/g, "\n\n");
  }

  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  text = text.replace(/ {2,}/g, " ");

  return text.trim();
}

function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

type Theme = "dark" | "light" | "sepia";
type Font = "serif" | "sans" | "mono";

interface ThemeConfig {
  bg: string;
  text: string;
  subtext: string;
  border: string;
  headerBg: string;
  settingsBg: string;
  accent: string;
  accentSoft: string;
  progressBar: string;
}

const THEMES: Record<Theme, ThemeConfig> = {
  dark: {
    bg: "#0a0a0c",
    text: "#e9e4d8",
    subtext: "#8f8a80",
    border: "#23232b",
    headerBg: "rgba(10,10,12,0.88)",
    settingsBg: "rgba(17,17,22,0.97)",
    accent: "#38BDF8",
    accentSoft: "rgba(56,189,248,0.12)",
    progressBar: "linear-gradient(90deg, #0ea5e9, #7dd3fc)",
  },
  light: {
    bg: "#faf8f3",
    text: "#1a1915",
    subtext: "rgba(26,25,21,0.5)",
    border: "rgba(26,25,21,0.1)",
    headerBg: "rgba(250,248,243,0.9)",
    settingsBg: "rgba(255,255,255,0.98)",
    accent: "#0e7490",
    accentSoft: "rgba(14,116,144,0.1)",
    progressBar: "linear-gradient(90deg, #0e7490, #38bdf8)",
  },
  sepia: {
    bg: "#f3ead9",
    text: "#3c2a15",
    subtext: "rgba(60,42,21,0.55)",
    border: "rgba(60,42,21,0.14)",
    headerBg: "rgba(243,234,217,0.92)",
    settingsBg: "rgba(248,241,228,0.98)",
    accent: "#9a5b1e",
    accentSoft: "rgba(154,91,30,0.1)",
    progressBar: "linear-gradient(90deg, #9a5b1e, #d9a441)",
  },
};

const FONTS: Record<Font, string> = {
  serif: "var(--font-serif), Georgia, 'Times New Roman', serif",
  sans: "var(--font-sans), 'Helvetica Neue', sans-serif",
  mono: "'Courier New', 'Courier', monospace",
};

const FONT_LABELS: Record<Font, string> = {
  serif: "Serif",
  sans: "Sans",
  mono: "Mono",
};

const ACCENT = "#38BDF8";

export default function NovelReader() {
  const { id } = useParams();
  const router = useRouter();

  const [textSize, setTextSize] = useState(18);
  const [lineHeight, setLineHeight] = useState(1.9);
  const [theme, setTheme] = useState<Theme>("dark");
  const [font, setFont] = useState<Font>("serif");
  const [maxWidth, setMaxWidth] = useState(680);

  const [showSettings, setShowSettings] = useState(false);
  const [showHeader, setShowHeader] = useState(true);
  const [showTOC, setShowTOC] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  const [chapterTitle, setChapterTitle] = useState("Loading...");
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [prevChapter, setPrevChapter] = useState<number | null>(null);
  const [nextChapter, setNextChapter] = useState<number | null>(null);
  const [allChapters, setAllChapters] = useState<{ chapter_number: number; title: string }[]>([]);

  const lastScrollY = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const uniqueSlug = `novel-${id}`;
  const currentNum = Number(id);
  const tc = THEMES[theme];

  /* ── Fetch chapter + TOC ── */
  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      const { data, error } = await supabase
        .from("novel_chapters")
        .select("*")
        .eq("chapter_number", id)
        .single();

      if (error || !data) {
        setChapterTitle("Archive File Disrupted");
        setParagraphs(["This chapter has not been written or broadcast yet."]);
      } else {
        setChapterTitle(data.title);
        const formatted = formatChapterContent(data.content);
        setParagraphs(splitIntoParagraphs(formatted));

        const history = JSON.parse(localStorage.getItem("user_reading_history") || "{}");
        history["novel"] = { chapter: id, timestamp: Date.now(), title: `Tales of the 47: Ch ${id}` };
        localStorage.setItem("user_reading_history", JSON.stringify(history));
      }

      const { data: chapters } = await supabase
        .from("novel_chapters")
        .select("chapter_number, title")
        .order("chapter_number", { ascending: true });

      if (chapters) {
        setAllChapters(chapters);
        const idx = chapters.findIndex((c) => c.chapter_number === currentNum);
        setPrevChapter(idx > 0 ? chapters[idx - 1].chapter_number : null);
        setNextChapter(idx < chapters.length - 1 ? chapters[idx + 1].chapter_number : null);
      }

      setLoading(false);
    };
    fetchData();
  }, [id, currentNum]);

  /* ── Restore settings ── */
  useEffect(() => {
    const s = localStorage.getItem("novel_text_size");
    const t = localStorage.getItem("novel_theme") as Theme | null;
    const f = localStorage.getItem("novel_font") as Font | null;
    const lh = localStorage.getItem("novel_line_height");
    const mw = localStorage.getItem("novel_max_width");
    if (s) setTextSize(parseInt(s));
    if (lh) setLineHeight(parseFloat(lh));
    if (mw) setMaxWidth(parseInt(mw));
    if (t && THEMES[t]) setTheme(t);
    if (f && FONTS[f]) setFont(f);
  }, []);

  const saveSetting = (key: string, val: string) => localStorage.setItem(key, val);

  /* ── Scroll → header + progress ── */
  useEffect(() => {
    const handleScroll = () => {
      const cy = window.scrollY;
      setShowHeader(cy < lastScrollY.current || cy < 120);
      lastScrollY.current = cy;

      const el = contentRef.current;
      if (el) {
        const { top, height } = el.getBoundingClientRect();
        const visible = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
        setReadProgress(Math.round(visible * 100));
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const changeSize = (d: number) => {
    const v = Math.max(14, Math.min(28, textSize + d));
    setTextSize(v);
    saveSetting("novel_text_size", String(v));
  };
  const changeLineHeight = (d: number) => {
    const v = Math.round(Math.max(1.4, Math.min(2.4, lineHeight + d)) * 10) / 10;
    setLineHeight(v);
    saveSetting("novel_line_height", String(v));
  };
  const changeMaxWidth = (v: number) => {
    setMaxWidth(v);
    saveSetting("novel_max_width", String(v));
  };
  const changeTheme = (t: Theme) => {
    setTheme(t);
    saveSetting("novel_theme", t);
  };
  const changeFont = (f: Font) => {
    setFont(f);
    saveSetting("novel_font", f);
  };

  const navigateTo = (num: number) => router.push(`/novel/${num}`);

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-ink">
        <div
          className="h-11 w-11 animate-spin rounded-full border-2 border-white/10"
          style={{ borderTopColor: ACCENT }}
        />
        <p className="eyebrow">Loading chapter {String(id)}…</p>
      </main>
    );
  }

  const pillStyle = (on: boolean): React.CSSProperties =>
    on
      ? { background: tc.accent, borderColor: tc.accent, color: "#0a0a0c" }
      : { background: "transparent", borderColor: tc.border, color: tc.subtext };

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ background: tc.bg, color: tc.text, fontFamily: FONTS[font] }}
    >
      {/* Progress bar */}
      <div
        className="fixed left-0 top-0 z-[100] h-0.5 transition-[width] duration-200"
        style={{ width: `${readProgress}%`, background: tc.progressBar }}
      />

      {/* Header */}
      <motion.header
        animate={{ y: showHeader ? 0 : -76 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-3 px-4 backdrop-blur-xl"
        style={{ background: tc.headerBg, borderBottom: `1px solid ${tc.border}` }}
      >
        <button
          type="button"
          aria-label="Back to novel library"
          onClick={() => router.push("/novel")}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-colors"
          style={{ color: tc.text }}
        >
          <ArrowLeft size={19} />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p
            className="truncate font-display text-[10px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: tc.subtext }}
          >
            Tales of the 47 · Ch. {String(id)}
          </p>
          <p
            className="mx-auto mt-0.5 max-w-[240px] truncate text-sm font-semibold"
            style={{ color: tc.text, fontFamily: FONTS[font] }}
          >
            {chapterTitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <BookmarkButton slug={uniqueSlug} title={`Tales of the 47: Ch ${String(id)}`} type="novel" />

          <button
            type="button"
            title="Table of contents"
            onClick={() => {
              setShowTOC((v) => !v);
              setShowSettings(false);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors"
            style={{ color: tc.text, background: showTOC ? tc.accentSoft : "transparent" }}
          >
            <ScrollText size={19} />
          </button>

          <button
            type="button"
            title="Reading settings"
            onClick={() => {
              setShowSettings((v) => !v);
              setShowTOC(false);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors"
            style={{ color: tc.text, background: showSettings ? tc.accentSoft : "transparent" }}
          >
            <Settings size={19} />
          </button>
        </div>
      </motion.header>

      {/* Settings panel */}
      <AnimatePresence>
        {showSettings && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowSettings(false)} />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed right-4 top-[72px] z-50 w-[min(320px,calc(100vw-32px))] rounded-2xl p-5 shadow-2xl"
              style={{ background: tc.settingsBg, border: `1px solid ${tc.border}`, backdropFilter: "blur(20px)" }}
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="font-display text-sm font-semibold uppercase tracking-[0.14em]">
                  Reading settings
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ color: tc.subtext, background: tc.accentSoft }}
                >
                  <X size={15} />
                </button>
              </div>

              {/* Text size */}
              <div className="mb-4">
                <span className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: tc.subtext }}>
                  Text size · {textSize}px
                </span>
                <div className="flex items-center gap-2 rounded-xl border p-1.5" style={{ borderColor: tc.border }}>
                  <button type="button" onClick={() => changeSize(-2)} className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ color: tc.subtext, background: tc.accentSoft }}>
                    <Minus size={14} />
                  </button>
                  <div className="flex-1 text-center text-sm font-semibold">{textSize}px</div>
                  <button type="button" onClick={() => changeSize(2)} className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ color: tc.subtext, background: tc.accentSoft }}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Line height */}
              <div className="mb-4">
                <span className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: tc.subtext }}>
                  Line spacing · {lineHeight}×
                </span>
                <div className="flex items-center gap-2 rounded-xl border p-1.5" style={{ borderColor: tc.border }}>
                  <button type="button" onClick={() => changeLineHeight(-0.1)} className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ color: tc.subtext, background: tc.accentSoft }}>
                    <Minus size={14} />
                  </button>
                  <div className="flex-1 text-center text-sm font-semibold">{lineHeight}×</div>
                  <button type="button" onClick={() => changeLineHeight(0.1)} className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ color: tc.subtext, background: tc.accentSoft }}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Page width */}
              <div className="mb-4">
                <span className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: tc.subtext }}>
                  Page width
                </span>
                <div className="flex gap-1.5">
                  {([560, 680, 820] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => changeMaxWidth(w)}
                      className="flex-1 rounded-xl border py-2 text-[11px] font-semibold"
                      style={pillStyle(maxWidth === w)}
                    >
                      {w === 560 ? "Narrow" : w === 680 ? "Normal" : "Wide"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font */}
              <div className="mb-4">
                <span className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: tc.subtext }}>
                  Typeface
                </span>
                <div className="flex gap-1.5">
                  {(["serif", "sans", "mono"] as Font[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => changeFont(f)}
                      className="flex-1 rounded-xl border py-2 text-[12px] font-semibold"
                      style={{ ...pillStyle(font === f), fontFamily: FONTS[f] }}
                    >
                      {FONT_LABELS[f]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div>
                <span className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: tc.subtext }}>
                  Theme
                </span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { key: "dark", label: "Dark", icon: <Moon size={14} /> },
                      { key: "light", label: "Light", icon: <Sun size={14} /> },
                      { key: "sepia", label: "Sepia", icon: <BookOpen size={14} /> },
                    ] as { key: Theme; label: string; icon: React.ReactNode }[]
                  ).map(({ key, label, icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => changeTheme(key)}
                      className="flex flex-1 flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold"
                      style={pillStyle(theme === key)}
                    >
                      {icon}
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* TOC */}
      <AnimatePresence>
        {showTOC && (
          <>
            <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setShowTOC(false)} />
            <motion.aside
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-0 left-0 top-16 z-50 w-[min(320px,85vw)] overflow-y-auto p-4"
              style={{ background: tc.settingsBg, borderRight: `1px solid ${tc.border}`, backdropFilter: "blur(20px)" }}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="font-display text-sm font-semibold uppercase tracking-[0.14em]">Chapters</span>
                <button
                  type="button"
                  onClick={() => setShowTOC(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ color: tc.subtext, background: tc.accentSoft }}
                >
                  <X size={15} />
                </button>
              </div>
              {allChapters.length === 0 && (
                <p className="px-1 text-sm" style={{ color: tc.subtext }}>No other chapters yet.</p>
              )}
              {allChapters.map((ch) => {
                const active = ch.chapter_number === currentNum;
                return (
                  <button
                    key={ch.chapter_number}
                    type="button"
                    onClick={() => {
                      router.push(`/novel/${ch.chapter_number}`);
                      setShowTOC(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors"
                    style={{ background: active ? tc.accentSoft : "transparent" }}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold"
                      style={
                        active
                          ? { background: tc.accent, color: "#0a0a0c" }
                          : { border: `1px solid ${tc.border}`, color: tc.subtext }
                      }
                    >
                      {ch.chapter_number}
                    </span>
                    <span
                      className="truncate text-sm"
                      style={{ color: tc.text, fontWeight: active ? 600 : 400 }}
                    >
                      {ch.title}
                    </span>
                  </button>
                );
              })}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div ref={contentRef} className="mx-auto px-6 pb-20 pt-28" style={{ maxWidth }}>
        <div className="mb-12 border-b pb-8" style={{ borderColor: tc.border }}>
          <p
            className="font-display text-[10px] font-semibold uppercase tracking-[0.28em]"
            style={{ color: tc.accent }}
          >
            Tales of the 47 · Book I
          </p>
          <h1
            className="mt-3 leading-[1.05]"
            style={{
              fontFamily: "var(--font-serif), Georgia, serif",
              fontWeight: 400,
              fontSize: "clamp(2rem, 5vw, 3.4rem)",
              color: tc.text,
            }}
          >
            {chapterTitle}
          </h1>
          <p className="mt-4 font-display text-xs uppercase tracking-[0.18em]" style={{ color: tc.subtext }}>
            Chapter {String(id)} · {readProgress}% read
          </p>
        </div>

        <article style={{ fontSize: `${textSize}px`, lineHeight }}>
          {paragraphs.map((para, i) => {
            const isDialogue = /^["'—–-]/.test(para);
            return (
              <p
                key={i}
                style={{
                  marginBottom: `${lineHeight * 0.8}em`,
                  fontFamily: FONTS[font],
                  textIndent: isDialogue || i === 0 ? 0 : "1.6em",
                  paddingLeft: isDialogue ? "0.9em" : 0,
                  borderLeft: isDialogue ? `2px solid ${tc.accent}` : undefined,
                  color: tc.text,
                  opacity: isDialogue ? 0.92 : 1,
                }}
              >
                {para}
              </p>
            );
          })}
        </article>

        {/* Chapter nav */}
        <div
          className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t pt-8"
          style={{ borderColor: tc.border }}
        >
          {prevChapter !== null ? (
            <button
              type="button"
              onClick={() => navigateTo(prevChapter)}
              className="inline-flex items-center gap-2 rounded-full border px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              style={{ borderColor: tc.border, color: tc.text }}
            >
              <ChevronLeft size={15} /> Chapter {prevChapter}
            </button>
          ) : (
            <span />
          )}

          {nextChapter !== null && (
            <button
              type="button"
              onClick={() => navigateTo(nextChapter)}
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em]"
              style={{ background: tc.accent, color: "#0a0a0c" }}
            >
              Chapter {nextChapter} <ChevronRight size={15} />
            </button>
          )}
        </div>

        {/* Social + comments */}
        <div
          className="mt-14 rounded-2xl border border-white/10 bg-[#111116] p-6"
          style={{ color: "#f5f1e8" }}
        >
          <SocialStats slug={uniqueSlug} />
          <div className="mt-4">
            <CommentSection slug={uniqueSlug} />
          </div>
        </div>
      </div>
    </div>
  );
}
