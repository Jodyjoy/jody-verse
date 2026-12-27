"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import UserBadge from "./UserBadge";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Manga", href: "/read" },
  { label: "Novels", href: "/novel" },
  { label: "Wiki", href: "/wiki" },
];

/** Reader pages and the admin dashboard have their own full-screen chrome. */
function useChrome() {
  const pathname = usePathname() || "/";
  const hide = /^\/(read|novel)\/[^/]+$/.test(pathname) || pathname.startsWith("/admin");
  return { pathname, hide };
}

export function SiteNav() {
  const { pathname, hide } = useChrome();
  const [open, setOpen] = useState(false);
  if (hide) return null;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-xl">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-flame font-display text-base font-bold text-ink transition-transform group-hover:-rotate-6">
            J
          </span>
          <span className="font-display text-sm font-bold uppercase tracking-[0.18em]">
            Jody<span className="text-flame">—</span>Verse
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 font-display text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                isActive(l.href) ? "bg-ink-3 text-paper" : "text-muted hover:text-paper"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <UserBadge />
          </div>
          <button
            type="button"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-paper md:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-16 border-b border-line bg-ink shadow-2xl md:hidden"
          >
            <div className="wrap flex flex-col gap-1 py-4">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 font-display text-base font-semibold ${
                    isActive(l.href) ? "bg-ink-3" : "text-muted"
                  }`}
                >
                  {l.label}
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 font-display text-base font-semibold text-muted"
              >
                My account
              </Link>
              <div className="mt-2 px-2">
                <UserBadge />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function SiteFooter() {
  const { hide } = useChrome();
  if (hide) return null;

  return (
    <footer className="mt-24 border-t border-line bg-ink">
      <div className="wrap grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-flame font-display text-base font-bold text-ink">
              J
            </span>
            <span className="font-display text-sm font-bold uppercase tracking-[0.18em]">
              Jody<span className="text-flame">—</span>Verse
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Manga, novels and lore from Nairobi. Follow Squad 7 through the rift, uncover the
            bloodlines of Urithi and step into the in-between.
          </p>
          <p className="mt-6 font-serif text-2xl italic text-paper/80">Stories that were stolen, finally told.</p>
        </div>

        <div className="md:col-span-2 md:col-start-7">
          <p className="eyebrow mb-4">Read</p>
          <ul className="space-y-2.5 text-sm text-muted">
            <li><Link href="/read" className="hover:text-paper">Manga library</Link></li>
            <li><Link href="/read?manga=1" className="hover:text-paper">Spectral Rift</Link></li>
            <li><Link href="/read?manga=2" className="hover:text-paper">Urithi</Link></li>
            <li><Link href="/novel" className="hover:text-paper">Tales of the 47</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <p className="eyebrow mb-4">World</p>
          <ul className="space-y-2.5 text-sm text-muted">
            <li><Link href="/wiki" className="hover:text-paper">Characters</Link></li>
            <li><Link href="/account" className="hover:text-paper">My profile</Link></li>
            <li><Link href="/license" className="hover:text-paper">Reader card</Link></li>
            <li><Link href="/login" className="hover:text-paper">Sign in</Link></li>
          </ul>
        </div>

        <div className="border-t border-line pt-6 text-xs text-faint md:col-span-12 md:flex md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Jody-verse. Created by Joseph Kamau.</p>
          <p className="mt-2 font-display uppercase tracking-[0.2em] md:mt-0">Nairobi · Kenya</p>
        </div>
      </div>
    </footer>
  );
}
