"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Send, User as UserIcon, Loader2 } from "lucide-react";

interface Comment {
  id: number;
  user_email: string;
  content: string;
  created_at: string;
}

export default function CommentSection({ slug }: { slug: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const getData = async () => {
      const { data } = await supabase
        .from("comments")
        .select("*")
        .eq("slug", slug)
        .order("created_at", { ascending: false });
      if (data) setComments(data);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setLoading(false);
    };
    getData();
  }, [slug]);

  const handlePost = async () => {
    if (!newComment.trim()) return;
    const authorName = user ? user.email.split("@")[0] : "Anonymous";

    const { data, error } = await supabase
      .from("comments")
      .insert([{ slug, content: newComment, user_email: authorName }])
      .select();

    if (!error && data) {
      setComments([data[0], ...comments]);
      setNewComment("");
    }
  };

  return (
    <div className="border-t border-white/10 pt-5">
      <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em]">
        <span className="h-4 w-1 rounded-full bg-flame" />
        Comments
        <span className="font-normal text-muted">({comments.length})</span>
      </h3>

      {/* Input */}
      <div className="mt-4 flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-ink-3">
          {user ? (
            <span className="font-display text-sm font-bold text-flame">
              {user.email[0].toUpperCase()}
            </span>
          ) : (
            <UserIcon size={17} className="text-faint" />
          )}
        </div>

        <div className="relative flex-1">
          <input
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={user ? `Speak your mind, ${user.email.split("@")[0]}…` : "Sign in to join the discussion…"}
            className="field pr-14"
            onKeyDown={(e) => e.key === "Enter" && handlePost()}
            disabled={!user}
          />
          <button
            type="button"
            onClick={handlePost}
            disabled={!user || !newComment.trim()}
            aria-label="Post comment"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-flame text-ink transition-opacity hover:opacity-90 disabled:bg-ink-3 disabled:text-faint"
          >
            <Send size={15} />
          </button>
        </div>
      </div>

      {!user && (
        <p className="mt-3 rounded-xl border border-line bg-ink px-4 py-3 text-center text-xs text-muted">
          <a href="/login" className="font-semibold text-flame underline-offset-4 hover:underline">
            Sign in
          </a>{" "}
          to leave a comment.
        </p>
      )}

      {/* List */}
      <div className="mt-5 space-y-4">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-faint">
            <Loader2 size={14} className="animate-spin" /> Loading comments…
          </div>
        ) : comments.length > 0 ? (
          comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-ink-3 to-ink">
                <span className="font-display text-xs font-bold text-muted">
                  {(c.user_email || "A")[0].toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-paper">{c.user_email}</span>
                  <span className="text-[11px] text-faint">
                    {new Date(c.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{c.content}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm italic text-faint">No signals yet. Be the first.</p>
        )}
      </div>
    </div>
  );
}
