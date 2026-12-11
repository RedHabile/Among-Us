"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CREW, drawCrew } from "@/game/characters";
import { Settings } from "@/game/engine";
import { Profile } from "./Menu";
import { SettingsPanel } from "./Setup";

export interface RoomInfo {
  code: string;
  status: string;
  hostId: string;
  isPublic: boolean;
  settings: Settings;
  gameNo: number;
  players: { id: string; name: string; color: number }[];
}

function LobbyScene({ players, myId }: { players: RoomInfo["players"]; myId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const playersRef = useRef(players);
  playersRef.current = players;
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const st = new Map<string, { x: number; y: number; tx: number; ty: number; angle: number; walk: number; wait: number; moving: boolean }>();
    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const w = (cv.width = cv.clientWidth);
      const h = (cv.height = cv.clientHeight);
      // sol du vaisseau
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#2a3558");
      g.addColorStop(1, "#1a2140");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 40) {
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        ctx.fillRect(x, 0, 2, h);
      }
      for (let y = 60; y < h; y += 40) {
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        ctx.fillRect(0, y, w, 2);
      }
      // hublots
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "#070a18";
        ctx.beginPath();
        ctx.roundRect(w * (0.1 + i * 0.22), 10, w * 0.16, 36, 18);
        ctx.fill();
        ctx.strokeStyle = "#7f93c9";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        for (let k = 0; k < 6; k++) ctx.fillRect(w * (0.11 + i * 0.22) + ((k * 37 + i * 11) % (w * 0.14)), 16 + ((k * 13) % 24), 1.5, 1.5);
      }
      const list = playersRef.current;
      for (const p of list) {
        let s = st.get(p.id);
        if (!s) {
          s = { x: w * (0.2 + Math.random() * 0.6), y: h * (0.5 + Math.random() * 0.4), tx: 0, ty: 0, angle: Math.PI / 2, walk: 0, wait: Math.random() * 2, moving: false };
          s.tx = s.x;
          s.ty = s.y;
          st.set(p.id, s);
        }
        const d = Math.hypot(s.tx - s.x, s.ty - s.y);
        if (d < 4) {
          s.moving = false;
          s.wait -= dt;
          if (s.wait <= 0) {
            s.tx = w * 0.08 + Math.random() * w * 0.84;
            s.ty = h * 0.4 + Math.random() * h * 0.52;
            s.wait = 1 + Math.random() * 3;
          }
        } else {
          s.moving = true;
          const sp = 80;
          const a = Math.atan2(s.ty - s.y, s.tx - s.x);
          s.x += Math.cos(a) * sp * dt;
          s.y += Math.sin(a) * sp * dt;
          const da = Math.atan2(Math.sin(a - s.angle), Math.cos(a - s.angle));
          s.angle += da * Math.min(1, dt * 12);
          s.walk += sp * dt * 0.14;
        }
      }
      for (const id of [...st.keys()]) if (!list.some((p) => p.id === id)) st.delete(id);
      const sorted = [...list].sort((a, b) => st.get(a.id)!.y - st.get(b.id)!.y);
      for (const p of sorted) {
        const s = st.get(p.id)!;
        drawCrew(ctx, s.x, s.y, { color: p.color, angle: s.angle, walk: s.walk, moving: s.moving, t, scale: 1.5 });
        ctx.font = "800 13px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(p.name + (p.id === myId ? " (toi)" : ""), s.x, s.y - 70);
        ctx.fillStyle = "#fff";
        ctx.fillText(p.name + (p.id === myId ? " (toi)" : ""), s.x, s.y - 70);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [myId]);
  return <canvas ref={ref} className="h-64 w-full rounded-2xl border-4 border-black/60 md:h-80" />;
}

export function Lobby({
  code,
  profile,
  onLeave,
  onStartHost,
  onStartClient,
}: {
  code: string;
  profile: Profile;
  onLeave: () => void;
  onStartHost: (info: RoomInfo) => void;
  onStartClient: (info: RoomInfo) => void;
}) {
  const [info, setInfo] = useState<RoomInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const startedRef = useRef(false);
  const infoRef = useRef<RoomInfo | null>(null);
  infoRef.current = info;
  const isHost = info?.hostId === profile.id;

  const post = useCallback(
    async (body: Record<string, unknown>) => {
      const r = await fetch(`/api/rooms/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ playerId: profile.id, ...body }) });
      if (r.ok) setInfo((await r.json()) as RoomInfo);
      return r.ok;
    },
    [code, profile.id],
  );

  // sondage du salon
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const r = await fetch(`/api/rooms/${code}?playerId=${profile.id}`);
        if (r.status === 404) {
          if (alive) onLeave();
          return;
        }
        const d = (await r.json()) as RoomInfo;
        if (!alive) return;
        if (!d.players.some((p) => p.id === profile.id)) {
          // éjecté ou expiré : on retente de rejoindre une fois si le salon est en attente
          if (d.status === "lobby") {
            await fetch(`/api/rooms/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "join", playerId: profile.id, name: profile.name, color: profile.color }) });
            return;
          }
          onLeave();
          return;
        }
        setInfo(d);
        if (d.status === "playing" && d.hostId !== profile.id && !startedRef.current) {
          startedRef.current = true;
          onStartClient(d);
        }
      } catch {
        /* ignore */
      }
    };
    void poll();
    const iv = setInterval(poll, 1000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [code, profile.id, profile.name, profile.color, onLeave, onStartClient]);

  const launch = useCallback(async () => {
    if (startedRef.current || !infoRef.current) return;
    startedRef.current = true;
    const ok = await post({ action: "start" });
    if (ok && infoRef.current) onStartHost(infoRef.current);
    else startedRef.current = false;
  }, [post, onStartHost]);

  // lancement automatique quand le salon est plein
  const full = !!info && info.players.length >= info.settings.players;
  useEffect(() => {
    if (!isHost || !full) {
      setCountdown(null);
      return;
    }
    let n = 5;
    setCountdown(n);
    const iv = setInterval(() => {
      n--;
      setCountdown(n);
      if (n <= 0) {
        clearInterval(iv);
        void launch();
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [isHost, full, launch]);

  if (!info) return <div className="grid min-h-screen place-items-center bg-[#05060f] text-xl font-bold">Connexion au salon…</div>;
  const taken = new Set(info.players.filter((p) => p.id !== profile.id).map((p) => p.color));
  const me = info.players.find((p) => p.id === profile.id);

  return (
    <div className="relative min-h-screen overflow-auto bg-gradient-to-b from-[#0a0f24] to-[#05060f] p-3 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={onLeave} className="rounded-xl bg-red-500 px-4 py-2 font-black shadow-[0_4px_0_#7f1d1d] active:translate-y-1 active:shadow-none">
            ◀ Quitter
          </button>
          <div className="panel flex items-center gap-3 px-5 py-2">
            <span className="text-xs font-bold uppercase tracking-widest text-white/60">Code</span>
            <span className="text-3xl font-black tracking-[0.35em] text-amber-300">{info.code}</span>
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(info.code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="rounded-lg bg-white/15 px-2 py-1 text-xs font-bold hover:bg-white/25"
            >
              {copied ? "Copié ✔" : "Copier"}
            </button>
          </div>
          <div className="rounded-full bg-black/40 px-4 py-2 text-sm font-bold">
            {info.players.length}/{info.settings.players} joueurs
          </div>
        </div>

        <LobbyScene players={info.players} myId={profile.id} />

        <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <div className="panel p-4">
              <div className="mb-2 text-sm font-black uppercase tracking-wider text-cyan-200">Ta couleur</div>
              <div className="grid grid-cols-5 gap-1.5">
                {CREW.map((c, i) => (
                  <button
                    key={c.id}
                    disabled={taken.has(i)}
                    onClick={() => post({ action: "color", color: i })}
                    title={c.name}
                    className={`h-10 rounded-xl border-4 transition ${me?.color === i ? "border-white scale-110" : "border-black/50"} ${taken.has(i) ? "opacity-25" : "hover:scale-110"}`}
                    style={{ background: c.body }}
                  />
                ))}
              </div>
            </div>
            <div className="panel p-4">
              <div className="mb-2 text-sm font-black uppercase tracking-wider text-cyan-200">Équipage ({info.players.length})</div>
              <div className="space-y-1.5">
                {info.players.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-1.5">
                    <span className="h-4 w-4 rounded-full border-2 border-black" style={{ background: CREW[p.color % CREW.length].body }} />
                    <span className="flex-1 truncate font-bold">{p.name}</span>
                    {p.id === info.hostId && <span className="rounded bg-amber-400 px-2 text-[10px] font-black text-slate-900">ADMIN</span>}
                    {isHost && p.id !== profile.id && (
                      <button onClick={() => post({ action: "kick", targetId: p.id })} className="rounded bg-red-500/80 px-2 text-xs font-black hover:bg-red-500">
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                {info.players.length < info.settings.players && <p className="px-1 pt-1 text-xs text-white/60">⏳ En attente de joueurs… {isHost ? "Lance quand tu veux : les bots complèteront l'équipage." : "L'administrateur lancera la partie."}</p>}
              </div>
            </div>
          </div>
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-black uppercase tracking-wider text-cyan-200">Paramètres {isHost ? "" : "(lecture seule)"}</div>
              {isHost && (
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input type="checkbox" checked={info.isPublic} onChange={(e) => post({ action: "settings", settings: info.settings, isPublic: e.target.checked })} className="accent-emerald-400" />
                  Public
                </label>
              )}
            </div>
            <div className="max-h-[52vh] overflow-auto pr-1">
              <SettingsPanel s={info.settings} disabled={!isHost} onChange={(s) => post({ action: "settings", settings: s })} />
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          {isHost ? (
            <button onClick={launch} className="btn-chunk btn-green !w-80 !text-center !text-2xl">
              {countdown !== null ? `Départ dans ${countdown}…` : info.players.length < info.settings.players ? "▶ Lancer (avec bots)" : "▶ Lancer"}
            </button>
          ) : (
            <div className="rounded-2xl bg-black/40 px-6 py-3 text-lg font-bold">En attente du lancement par l&apos;administrateur…</div>
          )}
        </div>
      </div>
    </div>
  );
}
