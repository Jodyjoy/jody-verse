"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  ArrowLeft,
  BookOpen,
  Flame,
  Star,
  Bookmark,
  ChevronRight,
  Play,
  Zap,
  IdCard,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { getRank, getNextRankXP } from "../../lib/gameLogic";
import { BADGE_DEFS, BADGE_MAP, evaluateBadges } from "../../lib/badges";
import DailyCheckIn from "../../components/DailyAttunement";
import { motion, AnimatePresence } from "framer-motion";

const SQUAD_COLORS: Record<string, { color: string; rgb: string }> = {
  "Squad 7": { color: "#38BDF8", rgb: "56,189,248" },
  "Thunder Lord": { color: "#F5B841", rgb: "245,184,65" },
  "Iron Wall": { color: "#F87171", rgb: "248,113,113" },
  "Void Walkers": { color: "#A78BFA", rgb: "167,139,250" },
};

function rankColor(rank: string) {
  if (rank === "S-RANK") return "#FBBF24";
  if (rank === "A-RANK") return "#FB923C";
  if (rank === "B-RANK") return "#A78BFA";
  if (rank === "C-RANK") return "#38BDF8";
  if (rank === "D-RANK") return "#4ADE80";
  if (rank === "E-RANK") return "#A29D92";
  return "#6E6A62";
}

interface HistEntry {
  mangaId: string;
  chapter: string;
  page?: number;
  timestamp: number;
  title: string;
}

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [history, setHistory] = useState<HistEntry[]>([]);
  const [badges, setBadges] = useState<string[]>([]);
  const [newBadge, setNewBadge] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      const [{ data: prof }, { data: bm }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("bookmarks").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (prof) setProfile(prof);
      if (bm) setBookmarks(bm);

      let histEntries: HistEntry[] = [];
      const raw = localStorage.getItem("user_reading_history");
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Record<string, any>;
          histEntries = Object.entries(parsed)
            .map(([mangaId, d]: [string, any]) => ({ mangaId, ...d }))
            .sort((a, b) => b.timestamp - a.timestamp);
          setHistory(histEntries);
        } catch {
          /* ignore bad history */
        }
      }

      const existing: string[] = prof?.badges || [];
      setBadges(existing);

      const toEarn = evaluateBadges({
        streak: prof?.streak || 0,
        chaptersRead: histEntries.length,
        bookmarks: bm?.length || 0,
        rank: getRank(prof?.xp || 0),
        existingBadges: existing,
      });

      if (toEarn.length > 0) {
        const allBadges = [...existing, ...toEarn];
        setBadges(allBadges);
        setNewBadge(toEarn[0]);
        setTimeout(() => setNewBadge(null), 4000);
        await supabase.from("profiles").update({ badges: allBadges }).eq("id", user.id);
      }

      setLoading(false);
    })();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <main className="wrap flex min-h-[60vh] items-center justify-center">
        <span className="eyebrow">Loading profile…</span>
      </main>
    );
  }

  const xp = profile?.xp || 0;
  const rank = getRank(xp);
  const nextGoal = getNextRankXP(xp);
  const prevGoal = (() => {
    if (xp >= 5000) return 2500;
    if (xp >= 2500) return 1000;
    if (xp >= 1000) return 400;
    if (xp >= 400) return 150;
    if (xp >= 150) return 50;
    if (xp >= 50) return 0;
    return 0;
  })();
  const pct = Math.min(100, ((xp - prevGoal) / (nextGoal - prevGoal)) * 100);
  const squad = profile?.squad || "Squad 7";
  const sqCol = SQUAD_COLORS[squad] || SQUAD_COLORS["Squad 7"];
  const handle = (user?.email || "reader").split("@")[0];
  const rCol = rankColor(rank);

  return (
    <main className="relative min-h-screen">
      {/* Badge toast */}
      <AnimatePresence>
        {newBadge && BADGE_MAP[newBadge] && (
          <motion.div
            initial={{ opacity: 0, y: 30, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 16, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-7 left-1/2 z-[90] flex items-center gap-3 rounded-2xl border px-5 py-3 backdrop-blur-xl"
            style={{
              background: "rgba(17,17,22,0.96)",
              borderColor: `rgba(${BADGE_MAP[newBadge].rgb},0.5)`,
            }}
          >
            <span className="text-2xl">{BADGE_MAP[newBadge].emoji}</span>
            <div>
              <p className="eyebrow" style={{ color: BADGE_MAP[newBadge].color }}>
                Badge unlocked
              </p>
              <p className="font-display text-base font-bold">{BADGE_MAP[newBadge].label}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(60% 70% at 80% 0%, rgba(${sqCol.rgb},0.16), transparent 70%)` }}
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />

        <div className="wrap relative py-10 lg:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted hover:text-paper">
              <ArrowLeft size={14} /> Home
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/license" className="btn btn-ghost btn-sm">
                <IdCard size={14} /> Reader card
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm text-[#F87171]">
                <LogOut size={13} /> Sign out
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl font-display text-4xl font-bold text-ink"
              style={{ background: `linear-gradient(135deg, ${sqCol.color}, #f5b841)` }}
            >
              {handle[0]?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="eyebrow" style={{ color: sqCol.color }}>{squad}</p>
              <h1 className="mt-1 truncate font-display text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
                {handle}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: rCol, borderColor: `${rCol}66`, background: `${rCol}14` }}
                >
                  <Star size={11} fill={rCol} /> {rank}
                </span>
                <span className="chip">{xp.toLocaleString()} XP</span>
              </div>
            </div>
          </div>

          {/* XP progress */}
          <div className="mt-8 max-w-2xl">
            <div className="mb-2 flex items-center justify-between text-[11px] text-muted">
              <span className="font-display uppercase tracking-[0.16em]">Experience</span>
              <span>
                {xp.toLocaleString()} / {nextGoal.toLocaleString()} XP
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: rCol }}
              />
            </div>
            <p className="mt-2 text-[11px] text-faint">
              {rank === "S-RANK" ? "Maximum rank reached." : `${(nextGoal - xp).toLocaleString()} XP to the next rank.`}
            </p>
          </div>
        </div>
      </section>

      <div className="wrap py-10 lg:py-12">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total XP", value: xp.toLocaleString(), icon: <Zap size={15} /> },
            { label: "Streak", value: `${profile?.streak ?? 0}d`, icon: <Flame size={15} /> },
            { label: "Saved", value: bookmarks.length, icon: <Bookmark size={15} /> },
            { label: "Reading", value: history.length, icon: <BookOpen size={15} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="card p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ color: sqCol.color, background: `rgba(${sqCol.rgb},0.12)` }}>
                {icon}
              </span>
              <div className="mt-4 font-display text-3xl font-bold leading-none">{value}</div>
              <div className="eyebrow mt-1.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Daily check-in */}
        <div className="mt-10">
          <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            Daily check-in
          </h2>
          <DailyCheckIn
            onCheckIn={(newStreak, xpEarned) => {
              setProfile((p: any) => (p ? { ...p, streak: newStreak, xp: (p.xp || 0) + xpEarned } : p));
            }}
          />
        </div>

        {/* Badges */}
        <div className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">Badges</h2>
            <span className="text-xs text-faint">
              {badges.length} / {BADGE_DEFS.length} earned
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {BADGE_DEFS.map((b) => {
              const earned = badges.includes(b.id);
              return (
                <div
                  key={b.id}
                  className="rounded-2xl border p-4 text-center transition-all"
                  style={{
                    borderColor: earned ? `rgba(${b.rgb},0.45)` : "#212128",
                    background: earned ? `rgba(${b.rgb},0.08)` : "#111116",
                    opacity: earned ? 1 : 0.45,
                  }}
                >
                  <div className="text-2xl" style={{ filter: earned ? "none" : "grayscale(1)" }}>
                    {b.emoji}
                  </div>
                  <div
                    className="mt-2 font-display text-sm font-semibold"
                    style={{ color: earned ? b.color : "#a29d92" }}
                  >
                    {b.label}
                  </div>
                  <div className="mt-1 text-[10px] leading-snug text-faint">{b.description}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recently read */}
        {history.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">
              Recently read
            </h2>
            <div className="flex flex-col gap-2.5">
              {history.slice(0, 5).map((entry) => {
                const seriesColor =
                  entry.mangaId === "1"
                    ? "#A78BFA"
                    : entry.mangaId === "2"
                      ? "#F5A524"
                      : entry.mangaId === "3"
                        ? "#FF6B9D"
                        : "#38BDF8";
                const seriesName =
                  entry.mangaId === "1"
                    ? "Spectral Rift"
                    : entry.mangaId === "2"
                      ? "Urithi"
                      : entry.mangaId === "3"
                        ? "Katikati"
                        : "Tales of the 47";
                const href =
                  entry.mangaId === "novel" || entry.mangaId === "0"
                    ? `/novel/${entry.chapter}`
                    : `/read/${entry.chapter}?manga=${entry.mangaId}`;
                return (
                  <Link
                    key={entry.mangaId}
                    href={href}
                    className="card card-hover flex items-center gap-4 px-4 py-3.5"
                  >
                    <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: seriesColor }} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: seriesColor }}>
                        {seriesName}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-semibold">
                        {entry.title || `Chapter ${entry.chapter}`}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      <Play size={10} fill="currentColor" /> Resume
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Saved */}
        <div className="mt-10">
          <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.2em] text-muted">
            Saved chapters
          </h2>
          {bookmarks.length === 0 ? (
            <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
              <Bookmark size={28} className="text-faint" />
              <p className="font-display text-base font-semibold uppercase tracking-[0.14em] text-muted">
                Nothing saved yet
              </p>
              <p className="text-sm text-faint">Bookmark chapters while reading to find them here.</p>
              <Link href="/read" className="btn btn-flame btn-sm mt-3">
                Browse manga <ChevronRight size={13} />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {bookmarks.map((b, idx) => {
                const isManga = b.type === "manga";
                const href = isManga
                  ? `/read/${b.slug.replace(/manga-\d+-ch-/, "")}?manga=${b.slug.match(/manga-(\d+)/)?.[1] || 1}`
                  : `/novel/${b.slug.replace("novel-", "")}`;
                return (
                  <motion.div
                    key={b.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.03 }}
                    className="card flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <Link href={href} className="flex min-w-0 flex-1 items-center gap-4">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          color: isManga ? "#A78BFA" : "#38BDF8",
                          borderColor: isManga ? "rgba(167,139,250,0.35)" : "rgba(56,189,248,0.35)",
                          background: isManga ? "rgba(167,139,250,0.1)" : "rgba(56,189,248,0.1)",
                        }}
                      >
                        <BookOpen size={17} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: isManga ? "#A78BFA" : "#38BDF8" }}>
                          {isManga ? "Manga" : "Novel"}
                        </span>
                        <span className="mt-0.5 block truncate text-sm font-semibold">{b.title}</span>
                        <span className="block text-[11px] text-faint">
                          {new Date(b.created_at).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      aria-label="Remove bookmark"
                      title="Remove"
                      onClick={async () => {
                        await supabase.from("bookmarks").delete().eq("id", b.id);
                        setBookmarks(bookmarks.filter((i) => i.id !== b.id));
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-[#F87171]/50 hover:text-[#F87171]"
                    >
                      <LogOut size={13} style={{ transform: "rotate(180deg)" }} />
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
