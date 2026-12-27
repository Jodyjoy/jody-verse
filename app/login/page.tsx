"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        router.replace("/account");
      } else {
        setPageLoading(false);
      }
    };
    checkSession();
  }, [router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setMsg(error.message);
      else setMsg("Account created. Check your email, then sign in.");
      setLoading(false);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMsg(error.message);
        setLoading(false);
      } else {
        router.push("/account");
        router.refresh();
      }
    }
  };

  if (pageLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink">
        <Loader2 className="animate-spin text-flame" size={30} />
      </main>
    );
  }

  return (
    <main className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      {/* Editorial side */}
      <aside className="relative hidden overflow-hidden border-r border-line lg:block">
        <img
          src="/spectral_rift_cover.jpeg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-top opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/20" />
        <div className="dot-grid absolute inset-0 opacity-50" />

        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" className="inline-flex w-fit items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-flame font-display text-base font-bold text-ink">
              J
            </span>
            <span className="font-display text-sm font-bold uppercase tracking-[0.18em]">
              Jody<span className="text-flame">—</span>Verse
            </span>
          </Link>

          <div className="max-w-md">
            <p className="eyebrow text-flame">Reader access</p>
            <p className="mt-4 font-serif text-4xl italic leading-tight xl:text-5xl">
              Every chapter you finish is a door you opened.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-muted">
              Sign in to keep your rank, daily streak, badges and bookmarks across every device.
            </p>
          </div>

          <div className="flex items-center gap-6 font-display text-[11px] uppercase tracking-[0.2em] text-faint">
            <span>04 Series</span>
            <span>60+ Chapters</span>
            <span>07 Characters</span>
          </div>
        </div>
      </aside>

      {/* Form side */}
      <section className="flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="mb-10 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-paper"
          >
            <ArrowLeft size={14} /> Back to home
          </Link>

          <p className="eyebrow">{isSignUp ? "New reader" : "Welcome back"}</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-tight">
            {isSignUp ? "Create your account" : "Sign in to the verse"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {isSignUp
              ? "One account keeps your progress, streak and saved chapters."
              : "Enter your email and password to continue reading."}
          </p>

          <form onSubmit={handleAuth} className="mt-8 space-y-4">
            <div>
              <label htmlFor="email" className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
                placeholder="••••••••"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                required
              />
            </div>

            {msg && (
              <p className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-xs leading-relaxed text-paper/85">
                {msg}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-flame w-full">
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Working…
                </>
              ) : (
                <>
                  {isSignUp ? "Create account" : "Sign in"} <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {isSignUp ? "Already have an account?" : "New to the Jody-verse?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp((v) => !v);
                setMsg("");
              }}
              className="font-semibold text-flame underline-offset-4 hover:underline"
            >
              {isSignUp ? "Sign in" : "Create one"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
