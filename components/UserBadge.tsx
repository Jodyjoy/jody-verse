"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

export default function UserBadge() {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active) return;
      setEmail(user?.email ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div className="h-10 w-24 animate-pulse rounded-full border border-line bg-ink-2" />;
  }

  if (email) {
    const handle = email.split("@")[0];
    return (
      <Link
        href="/account"
        className="flex items-center gap-2 rounded-full border border-line bg-ink-2 py-1.5 pl-1.5 pr-4 transition-colors hover:border-[#3d3d4a]"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-flame to-gold font-display text-xs font-bold text-ink">
          {handle[0]?.toUpperCase() || "A"}
        </span>
        <span className="max-w-[110px] truncate font-display text-xs font-semibold tracking-wide">
          {handle}
        </span>
      </Link>
    );
  }

  return (
    <Link href="/login" className="btn btn-ghost btn-sm">
      <User size={14} />
      Sign in
    </Link>
  );
}
