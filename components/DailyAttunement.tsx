"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Zap, Check, Flame, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  onCheckIn?: (newStreak: number, xpEarned: number) => void;
}

export default function DailyCheckIn({ onCheckIn }: Props) {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [checkedInToday, setCheckedIn] = useState(false);
  const [showReward, setShowReward] = useState(false);
  const [lastXP, setLastXP] = useState(25);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: p } = await supabase
        .from("profiles")
        .select("streak, last_check_in")
        .eq("id", user.id)
        .single();

      const today = new Date().toDateString();
      if (p) {
        setStreak(p.streak || 0);
        if (p.last_check_in) {
          setCheckedIn(new Date(p.last_check_in).toDateString() === today);
        } else {
          setCheckedIn(localStorage.getItem(`jv_checkin_${user.id}`) === today);
        }
      } else {
        setCheckedIn(localStorage.getItem(`jv_checkin_${user.id}`) === today);
      }
      setLoading(false);
    })();
  }, []);

  const handleCheckIn = async () => {
    if (!userId || checkedInToday || saving) return;
    setSaving(true);
    setSaveError(false);

    const newStreak = streak + 1;
    const xp = newStreak % 7 === 0 ? 150 : 25;

    const { error: streakErr } = await supabase
      .from("profiles")
      .update({ streak: newStreak })
      .eq("id", userId);

    if (streakErr) {
      console.error("Streak write failed:", streakErr.message);
      setSaveError(true);
      setSaving(false);
      return;
    }

    await supabase
      .from("profiles")
      .update({ last_check_in: new Date().toISOString() })
      .eq("id", userId);

    localStorage.setItem(`jv_checkin_${userId}`, new Date().toDateString());

    const { error: xpErr } = await supabase.rpc("add_xp", { uid: userId, amount: xp });
    if (xpErr) console.warn("add_xp RPC unavailable; XP not updated:", xpErr.message);

    setCheckedIn(true);
    setStreak(newStreak);
    setLastXP(xp);
    setShowReward(true);
    setSaving(false);
    onCheckIn?.(newStreak, xp);
    setTimeout(() => setShowReward(false), 3500);
  };

  if (loading || !userId) return null;

  const weekPos = streak % 7 === 0 && streak > 0 && checkedInToday ? 7 : streak % 7;

  return (
    <div className="card relative overflow-hidden p-6">
      {/* Reward flash */}
      <AnimatePresence>
        {showReward && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-ink/95 backdrop-blur"
          >
            <Flame size={30} className="text-gold" />
            <div className="font-display text-3xl font-bold">+{lastXP} XP</div>
            <div className="eyebrow">{lastXP === 150 ? "Weekly bonus" : "Daily check-in"}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">This week</p>
          <p className="mt-1.5 flex items-center gap-2 font-display text-2xl font-bold">
            <Flame size={18} className="text-gold" />
            {streak} day streak
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saveError && (
            <span className="flex items-center gap-1 text-[11px] text-[#F87171]">
              <AlertCircle size={12} /> Save failed
            </span>
          )}
          <button
            type="button"
            disabled={checkedInToday || saving}
            onClick={handleCheckIn}
            className="btn btn-sm"
            style={
              checkedInToday
                ? { background: "#18181f", color: "#6e6a62" }
                : { background: "#ff4d2e", color: "#0a0a0c" }
            }
          >
            {checkedInToday ? (
              <>
                <Check size={13} /> Done today
              </>
            ) : saving ? (
              "Saving…"
            ) : (
              <>
                <Zap size={13} fill="currentColor" /> Check in
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: 7 }, (_, i) => {
          const pos = i + 1;
          const done = pos <= weekPos;
          const active = pos === weekPos + 1 && !checkedInToday;
          const isFinal = pos === 7;
          return (
            <div
              key={i}
              className="flex h-12 flex-col items-center justify-center rounded-xl border text-[11px] font-semibold transition-all"
              style={
                done
                  ? { borderColor: "rgba(255,77,46,0.5)", background: "rgba(255,77,46,0.12)" }
                  : active
                    ? { borderColor: "rgba(245,184,65,0.6)", borderStyle: "dashed", background: "rgba(245,184,65,0.05)" }
                    : { borderColor: "#212128", background: "#0a0a0c" }
              }
            >
              {done ? (
                <Check size={14} className="text-flame" strokeWidth={3} />
              ) : (
                <span className={isFinal ? "text-gold" : "text-faint"}>{isFinal ? "★" : `D${pos}`}</span>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-faint">
        Day 7 gives a 150 XP bonus. Check in every day to keep the streak alive.
      </p>
    </div>
  );
}
