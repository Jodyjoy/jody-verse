"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Bookmark } from "lucide-react";

interface Props {
  slug: string;
  title: string;
  type: "manga" | "novel";
}

export default function BookmarkButton({ slug, title, type }: Props) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data } = await supabase
        .from("bookmarks")
        .select("*")
        .eq("user_id", user.id)
        .eq("slug", slug)
        .single();

      if (data) setSaved(true);
      setLoading(false);
    };
    checkStatus();
  }, [slug]);

  const toggleBookmark = async () => {
    if (!userId) {
      alert("Sign in to save bookmarks.");
      return;
    }
    const newState = !saved;
    setSaved(newState);

    if (newState) {
      await supabase.from("bookmarks").insert({ user_id: userId, slug, title, type });
    } else {
      await supabase.from("bookmarks").delete().eq("user_id", userId).eq("slug", slug);
    }
  };

  if (loading) return <div className="h-10 w-10 animate-pulse rounded-full border border-line bg-ink-2" />;

  return (
    <button
      type="button"
      onClick={toggleBookmark}
      title={saved ? "Remove bookmark" : "Save chapter"}
      aria-label={saved ? "Remove bookmark" : "Save chapter"}
      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
        saved ? "border-flame bg-flame text-ink" : "border-line bg-ink-2 text-muted hover:text-paper"
      }`}
    >
      <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
