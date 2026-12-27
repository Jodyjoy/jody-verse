"use client";

/**
 * ChapterReactions
 *
 * SUPABASE: run this once in the SQL editor to create the table:
 *
 *   CREATE TABLE IF NOT EXISTS chapter_reactions (
 *     id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     manga_id   INT NOT NULL,
 *     chapter_id INT NOT NULL,
 *     emoji      TEXT NOT NULL,
 *     count      INT NOT NULL DEFAULT 0,
 *     UNIQUE(manga_id, chapter_id, emoji)
 *   );
 *   ALTER TABLE chapter_reactions ENABLE ROW LEVEL SECURITY;
 *   CREATE POLICY "Anyone can read" ON chapter_reactions FOR SELECT USING (true);
 *   CREATE POLICY "Anyone can upsert" ON chapter_reactions FOR INSERT WITH CHECK (true);
 *   CREATE POLICY "Anyone can update" ON chapter_reactions FOR UPDATE USING (true);
 */

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { motion } from "framer-motion";

const EMOJIS = ["🔥", "💯", "😭", "🤯", "💀"] as const;
type Emoji = (typeof EMOJIS)[number];

interface Props {
  mangaId: number;
  chapterId: number;
  accentColor?: string;
  accentRgb?: string;
}

interface ReactionRow {
  emoji: Emoji;
  count: number;
}

export default function ChapterReactions({
  mangaId,
  chapterId,
  accentColor = "#FF4D2E",
  accentRgb = "255,77,46",
}: Props) {
  const [reactions, setReactions] = useState<Record<Emoji, number>>({} as any);
  const [myReactions, setMyReactions] = useState<Set<Emoji>>(new Set());
  const [bouncing, setBouncing] = useState<Emoji | null>(null);
  const [loaded, setLoaded] = useState(false);

  const lsKey = `jv_rxn_${mangaId}_${chapterId}`;

  useEffect(() => {
    let mine: Emoji[] = [];
    try {
      mine = JSON.parse(localStorage.getItem(lsKey) || "[]") as Emoji[];
    } catch {
      mine = [];
    }
    setMyReactions(new Set(mine));

    supabase
      .from("chapter_reactions")
      .select("emoji, count")
      .eq("manga_id", mangaId)
      .eq("chapter_id", chapterId)
      .then(({ data }) => {
        const map = {} as Record<Emoji, number>;
        EMOJIS.forEach((e) => {
          map[e] = 0;
        });
        (data as ReactionRow[] | null)?.forEach((r) => {
          map[r.emoji as Emoji] = r.count;
        });
        setReactions(map);
        setLoaded(true);
      });
  }, [mangaId, chapterId, lsKey]);

  const handleReact = async (emoji: Emoji) => {
    if (myReactions.has(emoji)) return;

    setReactions((prev) => ({ ...prev, [emoji]: (prev[emoji] || 0) + 1 }));
    setBouncing(emoji);
    setTimeout(() => setBouncing(null), 400);

    const updated = [...myReactions, emoji];
    setMyReactions(new Set(updated));
    localStorage.setItem(lsKey, JSON.stringify(updated));

    const current = reactions[emoji] || 0;
    await supabase
      .from("chapter_reactions")
      .upsert(
        { manga_id: mangaId, chapter_id: chapterId, emoji, count: current + 1 },
        { onConflict: "manga_id,chapter_id,emoji" }
      );
  };

  if (!loaded) return null;

  return (
    <div className="mt-6 border-t border-white/10 pt-5">
      <p className="eyebrow mb-3">Reactions</p>
      <div className="flex flex-wrap gap-2">
        {EMOJIS.map((emoji) => {
          const count = reactions[emoji] || 0;
          const reacted = myReactions.has(emoji);
          return (
            <motion.button
              key={emoji}
              type="button"
              onClick={() => handleReact(emoji)}
              animate={bouncing === emoji ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.35 }}
              disabled={reacted}
              title={reacted ? "Already reacted" : "React"}
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-all"
              style={
                reacted
                  ? { borderColor: `rgba(${accentRgb},0.5)`, background: `rgba(${accentRgb},0.14)`, color: accentColor, cursor: "default" }
                  : { borderColor: "rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.03)" }
              }
            >
              <span className="text-base leading-none">{emoji}</span>
              {count > 0 && (
                <span className="font-display text-xs font-semibold" style={{ color: reacted ? accentColor : "#f5f1e8" }}>
                  {count >= 1000 ? `${(count / 1000).toFixed(1)}k` : count}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
