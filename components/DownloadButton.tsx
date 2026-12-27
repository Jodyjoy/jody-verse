"use client";

import { Download, Trash2, RefreshCw, Loader2 } from "lucide-react";
import { useDownload } from "./DownloadProvider";

interface DownloadButtonProps {
  mangaId: number;
  chapterId: number;
  chapterNumber: string;
  title?: string;
}

export default function DownloadButton({ mangaId, chapterId, chapterNumber, title }: DownloadButtonProps) {
  const { startDownload, deleteDownload, checkStatus } = useDownload();
  const { status, progress } = checkStatus(mangaId, chapterNumber);

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (status === "saved") {
      if (confirm(`Remove Chapter ${chapterNumber} from offline?`)) {
        deleteDownload(mangaId, chapterNumber);
      }
    } else if (status === "idle" || status === "error") {
      startDownload(mangaId, chapterId, chapterNumber, title);
    }
  };

  const busy = status === "downloading" || status === "fetching";
  const saved = status === "saved";

  return (
    <button
      type="button"
      onClick={handleAction}
      disabled={busy}
      title={saved ? "Remove from offline" : "Save for offline reading"}
      className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
        saved
          ? "border-[#F87171]/35 bg-[#F87171]/10 text-[#F87171]"
          : "border-line text-muted hover:border-[#3d3d4a] hover:text-paper"
      } ${busy ? "cursor-wait opacity-70" : ""}`}
    >
      {status === "idle" && (
        <>
          <Download size={13} /> Offline
        </>
      )}
      {status === "fetching" && (
        <>
          <Loader2 size={13} className="animate-spin" /> Finding
        </>
      )}
      {status === "downloading" && (
        <>
          <Loader2 size={13} className="animate-spin" /> {progress}%
        </>
      )}
      {status === "saved" && (
        <>
          <Trash2 size={13} /> Saved
        </>
      )}
      {status === "error" && (
        <>
          <RefreshCw size={13} /> Retry
        </>
      )}
    </button>
  );
}
