"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Eye, Heart } from "lucide-react";

export default function SocialStats({ slug }: { slug: string }) {
  const [views, setViews] = useState(0);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      const { data } = await supabase.from("chapter_stats").select("*").eq("slug", slug).single();
      if (data) {
        setViews(data.views);
        setLikes(data.likes);
      }
    };

    const viewKey = `viewed_${slug}`;
    if (!sessionStorage.getItem(viewKey)) {
      supabase.rpc("increment_view", { page_slug: slug }).then(() => {
        setViews((v) => v + 1);
        sessionStorage.setItem(viewKey, "true");
      });
    }

    const likeKey = `liked_${slug}`;
    if (localStorage.getItem(likeKey)) setHasLiked(true);

    fetchStats();
  }, [slug]);

  const handleLike = async () => {
    if (hasLiked) return;
    setLikes((l) => l + 1);
    setHasLiked(true);
    localStorage.setItem(`liked_${slug}`, "true");
    await supabase.rpc("increment_like", { page_slug: slug });
  };

  return (
    <div className="flex items-center gap-6 text-sm text-muted">
      <div className="flex items-center gap-2" title="Total reads">
        <Eye size={17} className="text-sky" />
        <span className="font-display font-semibold text-paper">{views.toLocaleString()}</span>
      </div>
      <button
        type="button"
        onClick={handleLike}
        disabled={hasLiked}
        title={hasLiked ? "You liked this" : "Leave a like"}
        className={`flex items-center gap-2 transition-colors ${hasLiked ? "text-flame" : "hover:text-paper"}`}
      >
        <Heart size={17} fill={hasLiked ? "currentColor" : "none"} />
        <span className="font-display font-semibold text-paper">{likes.toLocaleString()}</span>
      </button>
    </div>
  );
}
