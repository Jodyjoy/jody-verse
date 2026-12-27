"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabaseClient";
import {
  Lock,
  Upload,
  Image as ImageIcon,
  CheckCircle,
  Loader2,
  Trash2,
  AlertTriangle,
  FileBox,
  Shield,
  UploadCloud,
  Wand2,
  Eye,
  EyeOff,
  RefreshCw,
  X,
  LogOut,
} from "lucide-react";
import * as mammoth from "mammoth";

/* ─────────────────────────────────────────────────────────────
   SMART CHAPTER FORMATTER (unchanged)
───────────────────────────────────────────────────────────── */
function smartFormatChapter(raw: string): { text: string; changes: string[] } {
  if (!raw) return { text: "", changes: [] };
  const changes: string[] = [];
  let text = raw;

  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  text = text
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const beforePageNums = text;
  text = text
    .split("\n")
    .filter((line) => !/^\s*\d{1,4}\s*$/.test(line))
    .join("\n");
  if (text !== beforePageNums) changes.push("Removed PDF page number lines");

  const beforeArtefacts = text;
  text = text.replace(/^B\s+(?=[A-Z"'])/gm, "");
  if (text !== beforeArtefacts) changes.push("Removed stray character artefacts");

  const beforeScene = text;
  text = text.replace(
    /[📖\s]*(chapter\s+\d+[\s–\-]+scene\s+\d+[:\s–\-]*["""]?[^"\n]*["""]?)/gi,
    (match) => {
      const clean = match.replace(/^[📖\s]+/, "").trim();
      return `\n\n\n━━━ ${clean.toUpperCase()} ━━━\n\n`;
    }
  );
  if (text !== beforeScene) changes.push("Formatted chapter/scene headers");

  const beforeMeta = text;
  text = text.replace(
    /^(Location|Time)\s*:\s*(.+)$/gim,
    (_, label, value) => `[${label.toUpperCase()}: ${value.trim()}]`
  );
  if (text !== beforeMeta) changes.push("Formatted Location/Time metadata labels");

  const beforeDividers = text;
  text = text.replace(/^---+\s*$/gm, "\n\n—\n\n");
  text = text.replace(/^(CUT TO:|CUT BACK TO:)\s*(📍[^\n]*)?/gim, (match) => {
    return `\n\n— ${match.trim()} —\n\n`;
  });
  if (text !== beforeDividers) changes.push("Normalised scene dividers and CUT TO markers");

  text = text.replace(/^>\s*/gm, "  ❝ ");

  const doubleBreaks = (text.match(/\n\n/g) || []).length;
  const singleBreaks = (text.match(/(?<!\n)\n(?!\n)/g) || []).length;
  if (doubleBreaks < 5 && singleBreaks > 8) {
    text = text.replace(/(?<!\n)\n(?!\n)/g, "\n\n");
    changes.push("Converted single line breaks to paragraph breaks");
  }

  const paras = text.split(/\n\n+/);
  let capsFixed = 0;
  const fixedParas = paras.map((para) => {
    const trimmed = para.trim();
    if (!trimmed) return "";
    if (/^[\[━—❝\-]/.test(trimmed)) return trimmed;
    const wordCount = trimmed.split(/\s+/).length;
    if (wordCount <= 6) return trimmed;
    const letters = trimmed.replace(/[^a-zA-Z]/g, "");
    const uppers = trimmed.replace(/[^A-Z]/g, "");
    if (letters.length > 0 && uppers.length / letters.length > 0.72 && letters.length > 20) {
      capsFixed++;
      return trimmed.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    }
    return trimmed;
  });
  if (capsFixed > 0)
    changes.push(`Fixed ${capsFixed} ALL-CAPS paragraph${capsFixed > 1 ? "s" : ""} to sentence case`);
  text = fixedParas.filter(Boolean).join("\n\n");

  const beforePunct = text;
  text = text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "—")
    .replace(/\u2013/g, "–")
    .replace(/\.{3}/g, "…");
  if (text !== beforePunct) changes.push("Normalised quotes and punctuation");

  text = text
    .split("\n")
    .map((l) => l.replace(/ {2,}/g, " ").trimEnd())
    .join("\n");

  text = text.replace(/\n{3,}/g, "\n\n");

  return { text: text.trim(), changes };
}

/* ─── Types ─────────────────────────────────────────────────── */
interface NovelChapter {
  id: string;
  chapter_number: number;
  title: string;
  created_at: string;
}

type MsgType = "success" | "error" | "warn" | "info";
interface Msg {
  text: string;
  type: MsgType;
}

const MSG_STYLES: Record<MsgType, { bg: string; border: string; text: string }> = {
  success: { bg: "rgba(56,189,248,0.07)", border: "rgba(56,189,248,0.28)", text: "#7DD3FC" },
  error: { bg: "rgba(248,113,113,0.07)", border: "rgba(248,113,113,0.3)", text: "#FCA5A5" },
  warn: { bg: "rgba(245,184,65,0.08)", border: "rgba(245,184,65,0.3)", text: "#FCD34D" },
  info: { bg: "rgba(167,139,250,0.07)", border: "rgba(167,139,250,0.25)", text: "#C4B5FD" },
};

/* ═══════════════════════════════════════════════════════════════ */
export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuth] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState<"novel" | "manga">("novel");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);

  const [novelTitle, setNovelTitle] = useState("");
  const [novelChapter, setNovelChapter] = useState("");
  const [novelContent, setNovelContent] = useState("");
  const [chaptersList, setChaptersList] = useState<NovelChapter[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFormatting, setIsFormatting] = useState(false);
  const [formatChanges, setFormatChanges] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [selectedMangaId, setMangaId] = useState("1");
  const [mangaChapter, setMangaChapter] = useState("");
  const [mangaFiles, setMangaFiles] = useState<FileList | null>(null);
  const [deleteMangaId, setDelMangaId] = useState("1");
  const [deleteChapter, setDeleteChapter] = useState("");

  /* Check existing session cookie on load */
  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((j) => setIsAuth(!!j.authenticated))
      .catch(() => setIsAuth(false))
      .finally(() => setCheckingSession(false));
  }, []);

  /* Server-side login */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ text: json.error || "Wrong password. Access denied.", type: "error" });
        return;
      }
      setIsAuth(true);
      setPassword("");
    } catch {
      setMsg({ text: "Could not reach the server. Try again.", type: "error" });
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => null);
    setIsAuth(false);
    setMsg(null);
  };

  const fetchChapters = useCallback(async () => {
    const { data, error } = await supabase
      .from("novel_chapters")
      .select("id, chapter_number, title, created_at")
      .order("chapter_number", { ascending: false });
    if (error) {
      setMsg({ text: `Could not load chapters: ${error.message}`, type: "error" });
    } else {
      setChaptersList(data || []);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) fetchChapters();
  }, [isAuthenticated, fetchChapters]);

  /* File parsing */
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    setFormatChanges([]);
    setMsg({ text: "Parsing document…", type: "info" });

    const ext = file.name.toLowerCase();
    let rawText = "";

    try {
      if (ext.endsWith(".txt")) {
        rawText = await file.text();
      } else if (ext.endsWith(".docx")) {
        const buf = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: buf });
        rawText = result.value;
      } else if (ext.endsWith(".pdf")) {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        const buf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const tc = await page.getTextContent();
          rawText += tc.items.map((it: any) => it.str).join(" ") + "\n\n";
        }
      } else {
        setMsg({ text: "Unsupported format. Use .pdf, .docx or .txt.", type: "error" });
        setIsProcessing(false);
        return;
      }

      setIsFormatting(true);
      const { text: formatted, changes } = smartFormatChapter(rawText);
      setNovelContent(formatted);
      setFormatChanges(changes);
      setIsFormatting(false);

      setMsg({
        text:
          changes.length > 0
            ? `Parsed and formatted. ${changes.length} fix${changes.length > 1 ? "es" : ""} applied.`
            : "Parsed successfully. Content looks clean.",
        type: "success",
      });
    } catch (err) {
      console.error(err);
      setMsg({ text: "Failed to read file. It may be corrupted.", type: "error" });
    }
    setIsProcessing(false);
  };

  const handleManualFormat = () => {
    if (!novelContent.trim()) return;
    setIsFormatting(true);
    setFormatChanges([]);
    setTimeout(() => {
      const { text, changes } = smartFormatChapter(novelContent);
      setNovelContent(text);
      setFormatChanges(changes);
      setIsFormatting(false);
      setMsg({
        text:
          changes.length > 0
            ? `${changes.length} fix${changes.length > 1 ? "es" : ""} applied.`
            : "Content already looks clean.",
        type: changes.length > 0 ? "success" : "info",
      });
    }, 80);
  };

  /* Novel upload */
  const handleNovelUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novelChapter || !novelContent.trim()) {
      setMsg({ text: "Chapter number and content are required.", type: "error" });
      return;
    }

    const chapNum = parseFloat(novelChapter);

    const { data: existing } = await supabase
      .from("novel_chapters")
      .select("id")
      .eq("chapter_number", chapNum)
      .maybeSingle();

    if (existing) {
      setMsg({ text: `Chapter ${chapNum} already exists. Delete it first or use a different number.`, type: "warn" });
      return;
    }

    setLoading(true);
    setMsg({ text: "Publishing…", type: "info" });

    const { error } = await supabase.from("novel_chapters").insert([
      {
        title: novelTitle.trim() || `Chapter ${chapNum}`,
        chapter_number: chapNum,
        content: novelContent.trim(),
      },
    ]);

    if (error) {
      setMsg({ text: `Upload failed: ${error.message}`, type: "error" });
    } else {
      setMsg({ text: `Chapter ${chapNum} published.`, type: "success" });
      setNovelTitle("");
      setNovelChapter("");
      setNovelContent("");
      setFormatChanges([]);
      await fetchChapters();
    }
    setLoading(false);
  };

  /* Novel delete (verifies against DB) */
  const handleDeleteNovel = async (id: string, chapNum: number) => {
    if (!window.confirm(`Delete Novel Chapter ${chapNum}? This cannot be undone.`)) return;

    setDeletingId(id);
    setMsg({ text: `Deleting chapter ${chapNum}…`, type: "info" });

    const { error: delError } = await supabase.from("novel_chapters").delete().eq("id", id);
    if (delError) {
      setMsg({ text: `Delete failed: ${delError.message}`, type: "error" });
      setDeletingId(null);
      return;
    }

    const { data: stillExists } = await supabase
      .from("novel_chapters")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (stillExists) {
      setMsg({
        text: `Chapter ${chapNum} was not deleted. This is usually a Supabase RLS policy issue. Allow DELETE for the anon role on novel_chapters, or use a service role key.`,
        type: "error",
      });
      setDeletingId(null);
      await fetchChapters();
      return;
    }

    setMsg({ text: `Chapter ${chapNum} deleted.`, type: "success" });
    await fetchChapters();
    setDeletingId(null);
  };

  /* Manga upload */
  const handleMangaUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mangaFiles || mangaFiles.length === 0 || !mangaChapter) return;
    setLoading(true);
    setMsg({ text: "Uploading pages to storage…", type: "info" });

    const chapterId = parseInt(mangaChapter);
    const mangaId = parseInt(selectedMangaId);
    let successCount = 0;

    const { data: existing } = await supabase
      .from("manga_chapters")
      .select("*")
      .eq("manga_id", mangaId)
      .eq("chapter_number", chapterId)
      .single();
    if (!existing) {
      await supabase.from("manga_chapters").insert([
        { manga_id: mangaId, chapter_number: chapterId, title: `Chapter ${chapterId}` },
      ]);
    }

    const { data: maxPageData } = await supabase
      .from("manga_pages")
      .select("page_number")
      .eq("manga_id", mangaId)
      .eq("chapter_id", chapterId)
      .order("page_number", { ascending: false })
      .limit(1);
    const offset = maxPageData?.length ? maxPageData[0].page_number : 0;

    for (let i = 0; i < mangaFiles.length; i++) {
      const file = mangaFiles[i];
      const r2Path = `manga-${mangaId}/ch-${chapterId}/${Date.now()}-${mangaId}-${file.name}`;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("path", r2Path);

      let publicUrl = "";
      try {
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || (await res.text()));
        }
        const json = await res.json();
        publicUrl = json.url;
      } catch (err: any) {
        console.error("R2 upload failed:", err);
        setMsg({ text: `Page ${i + 1} upload failed: ${err?.message || "check console"}`, type: "error" });
        continue;
      }

      const { error: dbErr } = await supabase.from("manga_pages").insert([
        { manga_id: mangaId, chapter_id: chapterId, page_number: offset + i + 1, image_url: publicUrl },
      ]);
      if (!dbErr) successCount++;
    }

    const mangaName = mangaId === 1 ? "Spectral Rift" : mangaId === 2 ? "Urithi" : "Katikati";
    if (offset === 0) {
      try {
        await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: `New ${mangaName} chapter`,
            body: `Chapter ${chapterId} is live. Read it now.`,
            url: `/read/${chapterId}?manga=${mangaId}`,
          }),
        });
      } catch {
        /* alerts are best-effort */
      }
    }

    setMsg({ text: `Uploaded ${successCount}/${mangaFiles.length} pages to ${mangaName} Ch. ${chapterId}.`, type: "success" });
    setMangaFiles(null);
    setMangaChapter("");
    setLoading(false);
  };

  /* Manga delete */
  const handleMangaDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    const chapId = parseInt(deleteChapter);
    const mId = parseInt(deleteMangaId);
    const mangaName = mId === 1 ? "Spectral Rift" : mId === 2 ? "Urithi" : "Katikati";
    if (!confirm(`Delete ${mangaName} Chapter ${chapId}? This is permanent.`)) return;

    setLoading(true);
    setMsg({ text: `Deleting ${mangaName} Ch. ${chapId}…`, type: "info" });

    const r2Prefix = `manga-${mId}/ch-${chapId}/`;
    try {
      await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefix: r2Prefix }),
      });
    } catch (err) {
      console.warn("R2 delete warning:", err);
    }

    await supabase.from("manga_pages").delete().match({ manga_id: mId, chapter_id: chapId });
    await supabase.from("manga_chapters").delete().match({ manga_id: mId, chapter_number: chapId });
    await supabase.from("comments").delete().match({ slug: `manga-${mId}-ch-${chapId}` });

    setMsg({ text: `${mangaName} Chapter ${chapId} erased.`, type: "success" });
    setDeleteChapter("");
    setLoading(false);
  };

  /* ── Checking session ── */
  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink">
        <Loader2 size={26} className="animate-spin text-flame" />
      </main>
    );
  }

  /* ── Login screen ── */
  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-6">
        <div className="dot-grid pointer-events-none fixed inset-0 opacity-40" />
        <form onSubmit={handleLogin} className="card relative w-full max-w-sm p-8">
          <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-flame text-ink">
            <Lock size={20} />
          </span>
          <p className="eyebrow">Jody-verse</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold uppercase leading-none tracking-tight">
            Admin studio
          </h1>
          <p className="mt-3 text-sm text-muted">
            Enter the admin key. The password is checked on the server, not in this page.
          </p>

          {msg && (
            <p className="mt-5 rounded-xl border px-4 py-3 text-xs" style={{ background: MSG_STYLES[msg.type].bg, borderColor: MSG_STYLES[msg.type].border, color: MSG_STYLES[msg.type].text }}>
              {msg.text}
            </p>
          )}

          <label htmlFor="admin-password" className="eyebrow mb-2 mt-6 block">
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            placeholder="Admin key"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            autoComplete="current-password"
          />
          <button type="submit" className="btn btn-flame mt-5 w-full">
            Unlock studio
          </button>
        </form>
      </main>
    );
  }

  /* ── Dashboard ── */
  return (
    <main className="min-h-screen bg-ink text-paper">
      {/* Top bar */}
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-flame font-display text-base font-bold text-ink">
              J
            </span>
            <div>
              <h1 className="font-display text-base font-bold uppercase tracking-[0.1em] leading-none">
                Admin studio
              </h1>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-faint">
                Publish chapters · Manage pages
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-line bg-ink-2 p-1">
              {(["novel", "manga"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setMsg(null);
                  }}
                  className={`rounded-full px-5 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                    activeTab === tab ? "bg-flame text-ink" : "text-muted hover:text-paper"
                  }`}
                >
                  {tab === "novel" ? "Novel" : "Manga"}
                </button>
              ))}
            </div>
            <button type="button" onClick={handleSignOut} className="btn btn-ghost btn-sm">
              <LogOut size={13} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8">
        {msg && (
          <div
            className="mb-6 flex items-start justify-between gap-4 rounded-2xl border px-4 py-3.5"
            style={{ background: MSG_STYLES[msg.type].bg, borderColor: MSG_STYLES[msg.type].border }}
          >
            <div className="flex items-start gap-2.5">
              {loading || isProcessing || isFormatting ? (
                <Loader2 size={15} className="mt-0.5 shrink-0 animate-spin" style={{ color: MSG_STYLES[msg.type].text }} />
              ) : msg.type === "error" || msg.type === "warn" ? (
                <AlertTriangle size={15} className="mt-0.5 shrink-0" style={{ color: MSG_STYLES[msg.type].text }} />
              ) : (
                <CheckCircle size={15} className="mt-0.5 shrink-0" style={{ color: MSG_STYLES[msg.type].text }} />
              )}
              <span className="text-xs leading-relaxed" style={{ color: MSG_STYLES[msg.type].text }}>
                {msg.text}
              </span>
            </div>
            <button type="button" onClick={() => setMsg(null)} className="shrink-0 opacity-60 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        )}

        {/* ═══ NOVEL TAB ═══ */}
        {activeTab === "novel" && (
          <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
            {/* Publish */}
            <section className="card p-6">
              <h2 className="mb-6 flex items-center gap-2 font-display text-base font-bold uppercase tracking-[0.1em] text-sky">
                <UploadCloud size={17} /> Publish chapter
              </h2>

              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="eyebrow mb-2 block">Chapter #</label>
                  <input
                    type="number"
                    value={novelChapter}
                    onChange={(e) => setNovelChapter(e.target.value)}
                    placeholder="e.g. 3"
                    className="field"
                  />
                </div>
                <div>
                  <label className="eyebrow mb-2 block">Title</label>
                  <input
                    type="text"
                    value={novelTitle}
                    onChange={(e) => setNovelTitle(e.target.value)}
                    placeholder="Optional"
                    className="field"
                  />
                </div>
              </div>

              {/* Dropzone */}
              <div className="relative mb-4">
                <input
                  type="file"
                  accept=".txt,.docx,.pdf"
                  onChange={handleFileUpload}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                <div className="rounded-2xl border-2 border-dashed border-sky/25 bg-sky/[0.03] px-4 py-5 text-center">
                  {isProcessing ? (
                    <Loader2 size={24} className="mx-auto mb-2 animate-spin text-sky" />
                  ) : (
                    <FileBox size={24} className="mx-auto mb-2 text-sky" />
                  )}
                  <p className="text-sm font-semibold">
                    {isProcessing ? "Parsing and formatting…" : "Upload manuscript"}
                  </p>
                  <p className="mt-1 text-[11px] text-faint">.pdf · .docx · .txt — cleaned up on load</p>
                </div>
              </div>

              {formatChanges.length > 0 && (
                <div className="mb-4 rounded-xl border border-sky/25 bg-sky/[0.05] px-4 py-3">
                  <p className="eyebrow mb-2 text-sky">Auto-fixes applied</p>
                  {formatChanges.map((c, i) => (
                    <p key={i} className="text-[11px] text-sky/80">✓ {c}</p>
                  ))}
                </div>
              )}

              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="eyebrow">Content</label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-faint">{novelContent.length} chars</span>
                    <button
                      type="button"
                      onClick={handleManualFormat}
                      disabled={!novelContent.trim() || isFormatting}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-muted hover:text-paper disabled:opacity-40"
                    >
                      {isFormatting ? <Loader2 size={11} className="animate-spin" /> : <Wand2 size={11} />}
                      Format
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPreview((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-muted hover:text-paper"
                    >
                      {showPreview ? <EyeOff size={11} /> : <Eye size={11} />}
                      {showPreview ? "Edit" : "Preview"}
                    </button>
                  </div>
                </div>

                {showPreview ? (
                  <div className="h-72 overflow-y-auto rounded-xl border border-line bg-ink p-5 text-sm leading-relaxed">
                    {novelContent.split(/\n\n+/).map((para, i) => {
                      const trimmed = para.trim();
                      if (trimmed.startsWith("━━━")) {
                        return (
                          <p key={i} className="my-5 text-center font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-flame">
                            {trimmed}
                          </p>
                        );
                      }
                      if (trimmed.startsWith("[LOCATION:") || trimmed.startsWith("[TIME:")) {
                        return (
                          <p key={i} className="mb-2 text-[11px] italic text-muted">
                            {trimmed}
                          </p>
                        );
                      }
                      if (trimmed === "—") {
                        return <hr key={i} className="my-4 border-line" />;
                      }
                      if (trimmed.startsWith("❝")) {
                        return (
                          <p key={i} className="mb-4 border-l-2 border-flame pl-3 italic text-paper/85">
                            {trimmed}
                          </p>
                        );
                      }
                      return (
                        <p key={i} className="mb-4" style={{ textIndent: i === 0 ? 0 : "1.5em" }}>
                          {trimmed}
                        </p>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    value={novelContent}
                    onChange={(e) => setNovelContent(e.target.value)}
                    placeholder="File content appears here. Paste directly or upload a file."
                    className="field h-72 resize-y font-mono text-xs leading-relaxed"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={handleNovelUpload}
                disabled={loading || isProcessing || !novelContent.trim() || !novelChapter}
                className="btn btn-flame w-full"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Publishing…
                  </>
                ) : (
                  <>
                    <UploadCloud size={15} /> Publish chapter
                  </>
                )}
              </button>
            </section>

            {/* Vault */}
            <section className="card flex flex-col p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-[0.1em] text-[#F87171]">
                  <Shield size={17} /> Chapter vault
                </h2>
                <button
                  type="button"
                  onClick={fetchChapters}
                  title="Refresh from database"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted hover:text-paper"
                >
                  <RefreshCw size={14} />
                </button>
              </div>

              <div className="mb-4 rounded-xl border border-line bg-ink px-4 py-3 text-[11px] leading-relaxed text-muted">
                <strong className="text-paper">Delete not working?</strong> Check Supabase → Policies →
                novel_chapters. The anon role needs a DELETE policy.
              </div>

              <div className="flex max-h-[520px] flex-1 flex-col gap-2 overflow-y-auto">
                {chaptersList.length === 0 ? (
                  <p className="py-10 text-center text-sm text-faint">No chapters published yet.</p>
                ) : (
                  chaptersList.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-ink px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold">Ch. {ch.chapter_number}</p>
                        <p className="truncate text-[11px] text-muted">{ch.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNovel(ch.id, ch.chapter_number)}
                        disabled={deletingId === ch.id}
                        aria-label={`Delete chapter ${ch.chapter_number}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F87171]/25 text-[#F87171] hover:bg-[#F87171]/10"
                      >
                        {deletingId === ch.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* ═══ MANGA TAB ═══ */}
        {activeTab === "manga" && (
          <div className="grid gap-5 md:grid-cols-2">
            {/* Upload */}
            <section className="card p-6">
              <h2 className="mb-6 flex items-center gap-2 font-display text-base font-bold uppercase tracking-[0.1em] text-violet">
                <ImageIcon size={17} /> Upload pages
              </h2>

              <div className="mb-4">
                <label className="eyebrow mb-2 block">Series</label>
                <select value={selectedMangaId} onChange={(e) => setMangaId(e.target.value)} className="field">
                  <option value="1">Spectral Rift</option>
                  <option value="2">Urithi</option>
                  <option value="3">Katikati</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="eyebrow mb-2 block">Chapter #</label>
                <input
                  type="number"
                  value={mangaChapter}
                  onChange={(e) => setMangaChapter(e.target.value)}
                  placeholder="e.g. 5"
                  className="field"
                />
              </div>

              <div className="mb-5 rounded-2xl border-2 border-dashed border-violet/25 bg-violet/[0.03] px-4 py-5 text-center">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setMangaFiles(e.target.files)}
                  className="block w-full cursor-pointer text-xs text-muted"
                />
                {mangaFiles && (
                  <p className="mt-3 text-xs font-semibold text-violet">
                    {mangaFiles.length} file{mangaFiles.length !== 1 ? "s" : ""} selected
                  </p>
                )}
                <p className="mt-1.5 text-[11px] text-faint">PNG · JPG · WEBP</p>
              </div>

              <button
                type="button"
                onClick={handleMangaUpload}
                disabled={loading || !mangaFiles || !mangaChapter}
                className="btn btn-flame w-full"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <Upload size={15} /> Upload batch
                  </>
                )}
              </button>
            </section>

            {/* Danger */}
            <section className="card border-[#F87171]/25 p-6">
              <h2 className="mb-6 flex items-center gap-2 font-display text-base font-bold uppercase tracking-[0.1em] text-[#F87171]">
                <AlertTriangle size={17} /> Danger zone
              </h2>

              <div className="mb-4">
                <label className="eyebrow mb-2 block">Series</label>
                <select value={deleteMangaId} onChange={(e) => setDelMangaId(e.target.value)} className="field">
                  <option value="1">Spectral Rift</option>
                  <option value="2">Urithi</option>
                  <option value="3">Katikati</option>
                </select>
              </div>

              <div className="mb-5">
                <label className="eyebrow mb-2 block">Chapter to delete</label>
                <input
                  type="number"
                  value={deleteChapter}
                  onChange={(e) => setDeleteChapter(e.target.value)}
                  placeholder="e.g. 8"
                  className="field"
                />
              </div>

              <button
                type="button"
                onClick={handleMangaDelete}
                disabled={loading || !deleteChapter}
                className="btn w-full border-[#F87171]/35 text-[#F87171] hover:bg-[#F87171]/10"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 size={15} /> Erase chapter
                  </>
                )}
              </button>
              <p className="mt-4 text-center text-[11px] leading-relaxed text-faint">
                Removes all pages from storage and the database. This cannot be undone.
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
