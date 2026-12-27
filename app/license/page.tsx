"use client";

import { useState, useRef, useEffect } from "react";
import { Download } from "lucide-react";
import { getRank } from "../../lib/gameLogic";
import { supabase } from "../../lib/supabaseClient";

const SQUAD_META: Record<string, { color: string; hex: string; motto: string }> = {
  "Squad 7": { color: "#38BDF8", hex: "38BDF8", motto: "SHADOW OPS" },
  "Thunder Lord": { color: "#F5B841", hex: "F5B841", motto: "HIGH VOLTAGE" },
  "Iron Wall": { color: "#F87171", hex: "F87171", motto: "UNBREAKABLE" },
  "Void Walkers": { color: "#A78BFA", hex: "A78BFA", motto: "NULL SECTOR" },
};

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return { r, g, b };
}

export default function LicenseGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("Unknown");
  const [xp, setXp] = useState(0);
  const [squad, setSquad] = useState("Squad 7");
  const [ability, setAbility] = useState("Shadow Step");

  const rank = getRank(xp);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
        if (data) {
          setName(user.email?.split("@")[0].toUpperCase() || "READER");
          setXp(data.xp || 0);
          if (data.squad) setSquad(data.squad);
        }
      }
      setLoading(false);
    })();
  }, []);

  /* ── Draw the card on canvas ── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const theme = SQUAD_META[squad] || SQUAD_META["Squad 7"];
    const accent = theme.color;
    const { r, g, b } = hexToRgb(theme.hex);
    const W = 600,
      H = 380;

    const display = "'Space Grotesk', Arial, sans-serif";
    const body = "'DM Sans', Arial, sans-serif";
    const serif = "'Instrument Serif', Georgia, serif";

    // Background
    ctx.fillStyle = "#0a0a0c";
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W, 0, 0, W, 0, 280);
    glow.addColorStop(0, `rgba(${r},${g},${b},0.22)`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Dot grid
    ctx.fillStyle = `rgba(${r},${g},${b},0.14)`;
    for (let x = 0; x < W; x += 18) {
      for (let y = 0; y < H; y += 18) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Frame
    ctx.strokeStyle = `rgba(${r},${g},${b},0.4)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, W - 32, H - 32);

    // Corner brackets
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    const cs = 22;
    (
      [
        [16, 16, 1, 1],
        [W - 16, 16, -1, 1],
        [16, H - 16, 1, -1],
        [W - 16, H - 16, -1, -1],
      ] as [number, number, number, number][]
    ).forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * cs, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * cs);
      ctx.stroke();
    });

    // Portrait placeholder
    const imgX = 38,
      imgY = 58,
      imgW = 132,
      imgH = 198;
    ctx.fillStyle = "rgba(245,241,232,0.04)";
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.strokeStyle = `rgba(${r},${g},${b},0.35)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = `rgba(${r},${g},${b},0.16)`;
    ctx.beginPath();
    ctx.arc(imgX + imgW / 2, imgY + 66, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(imgX + imgW / 2, imgY + 200, 48, 70, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = `rgba(${r},${g},${b},0.5)`;
    ctx.font = `600 9px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText("PORTRAIT", imgX + imgW / 2, imgY + imgH - 10);

    // Header
    ctx.textAlign = "left";
    ctx.fillStyle = `rgba(${r},${g},${b},0.8)`;
    ctx.font = `700 9px ${display}`;
    ctx.fillText("J O D Y — V E R S E", 190, 46);
    ctx.fillStyle = accent;
    ctx.fillRect(190, 52, 54, 2);

    // Motto badge
    ctx.fillStyle = `rgba(${r},${g},${b},0.16)`;
    ctx.fillRect(280, 36, 104, 20);
    ctx.strokeStyle = `rgba(${r},${g},${b},0.45)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(280, 36, 104, 20);
    ctx.fillStyle = accent;
    ctx.font = `700 8px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText(theme.motto, 332, 49);

    // Name
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(245,241,232,0.35)";
    ctx.font = `600 9px ${display}`;
    ctx.fillText("N A M E", 190, 82);
    ctx.fillStyle = "#f5f1e8";
    ctx.font = `700 40px ${display}`;
    const shortName = name.substring(0, 12);
    ctx.fillText(shortName, 190, 126);
    const nameWidth = Math.min(ctx.measureText(shortName).width, 330);
    ctx.fillStyle = accent;
    ctx.fillRect(190, 134, nameWidth, 2);

    // Rank
    ctx.fillStyle = "rgba(245,241,232,0.35)";
    ctx.font = `600 9px ${display}`;
    ctx.fillText("R A N K", 190, 162);
    ctx.fillStyle = `rgba(${r},${g},${b},0.18)`;
    ctx.fillRect(190, 170, 84, 34);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(190, 170, 84, 34);
    ctx.fillStyle = "#f5f1e8";
    ctx.font = `700 17px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText(rank, 232, 192);
    ctx.textAlign = "left";
    ctx.fillStyle = `rgba(${r},${g},${b},0.8)`;
    ctx.font = `600 10px ${display}`;
    ctx.fillText(`${xp.toLocaleString()} XP`, 288, 191);

    // Squad
    ctx.fillStyle = "rgba(245,241,232,0.35)";
    ctx.font = `600 9px ${display}`;
    ctx.fillText("S Q U A D", 190, 230);
    ctx.fillStyle = "#f5f1e8";
    ctx.font = `700 18px ${display}`;
    ctx.fillText(squad.toUpperCase(), 190, 252);

    // Ability
    ctx.fillStyle = "rgba(245,241,232,0.35)";
    ctx.font = `600 9px ${display}`;
    ctx.fillText("A B I L I T Y", 190, 280);
    ctx.fillStyle = accent;
    ctx.font = `italic 400 28px ${serif}`;
    ctx.fillText(ability, 190, 308);

    // Barcode + footer
    for (let i = 38; i < 230; i += 4) {
      ctx.fillStyle = `rgba(245,241,232,${Math.random() > 0.5 ? 0.6 : 0.3})`;
      ctx.fillRect(i, H - 52, Math.random() > 0.6 ? 2 : 1, 20);
    }
    ctx.fillStyle = `rgba(${r},${g},${b},0.6)`;
    ctx.font = `500 8px monospace`;
    ctx.textAlign = "left";
    ctx.fillText(`JV-${Math.floor(Math.random() * 90000 + 10000)}`, 38, H - 22);
    ctx.fillStyle = "rgba(245,241,232,0.3)";
    ctx.font = `500 9px ${body}`;
    ctx.textAlign = "right";
    ctx.fillText("jody-verse.vercel.app", W - 38, H - 22);
    ctx.textAlign = "left";
  }, [name, squad, rank, ability, xp]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `jody-verse-card-${name}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <span className="eyebrow">Loading reader card…</span>
      </main>
    );
  }

  const accentColor = SQUAD_META[squad]?.color || "#38BDF8";

  return (
    <main className="relative min-h-screen">
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(60% 70% at 80% 0%, ${accentColor}22, transparent 70%)` }}
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="wrap relative py-12 lg:py-16">
          <p className="eyebrow">Collectible</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none tracking-[-0.03em] sm:text-6xl">
            Reader{" "}
            <span className="font-serif font-normal italic normal-case tracking-normal" style={{ color: accentColor }}>
              card
            </span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
            Your Jody-verse identity card. Pick a squad, name your ability, then save it as an image.
          </p>
        </div>
      </section>

      <div className="wrap grid items-start gap-8 py-10 lg:grid-cols-[320px_1fr] lg:py-14">
        {/* Controls */}
        <div className="card p-6">
          <p className="eyebrow mb-6">Customise</p>

          <div className="mb-5 grid grid-cols-2 gap-3">
            <div>
              <p className="eyebrow mb-2">Name</p>
              <div className="truncate rounded-xl border border-line bg-ink px-3 py-2.5 text-sm font-semibold text-paper/80">
                {name}
              </div>
            </div>
            <div>
              <p className="eyebrow mb-2">Rank</p>
              <div
                className="rounded-xl border px-3 py-2.5 text-sm font-bold"
                style={{ borderColor: `${accentColor}55`, color: accentColor }}
              >
                {rank}
              </div>
            </div>
          </div>

          <div className="mb-5">
            <p className="eyebrow mb-2">XP</p>
            <div className="rounded-xl border border-line bg-ink px-3 py-2.5 text-sm font-semibold text-muted">
              {xp.toLocaleString()}
            </div>
          </div>

          <div className="mb-5">
            <label htmlFor="squad" className="eyebrow mb-2 block">Squad</label>
            <select id="squad" className="field" value={squad} onChange={(e) => setSquad(e.target.value)}>
              <option>Squad 7</option>
              <option>Thunder Lord</option>
              <option>Iron Wall</option>
              <option>Void Walkers</option>
            </select>
          </div>

          <div className="mb-6">
            <label htmlFor="ability" className="eyebrow mb-2 block">Ability</label>
            <input
              id="ability"
              className="field"
              value={ability}
              onChange={(e) => setAbility(e.target.value)}
              maxLength={22}
              placeholder="e.g. Gravity Bind"
            />
            <p className="mt-1.5 text-right text-[11px] text-faint">{ability.length}/22</p>
          </div>

          <button type="button" onClick={handleDownload} className="btn btn-flame w-full">
            <Download size={15} /> Download card
          </button>
          <p className="mt-3 text-center text-[11px] text-faint">Saves as a PNG image.</p>
        </div>

        {/* Preview */}
        <div>
          <p className="eyebrow mb-4">Live preview</p>
          <div
            className="overflow-hidden rounded-3xl border"
            style={{ borderColor: `${accentColor}44`, boxShadow: `0 24px 80px ${accentColor}18` }}
          >
            <canvas ref={canvasRef} width={600} height={380} className="block h-auto w-full" />
          </div>
          <p className="mt-3 text-xs text-faint">The card updates live as you edit.</p>
        </div>
      </div>
    </main>
  );
}
