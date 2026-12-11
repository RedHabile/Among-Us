"use client";

import { useEffect, useRef, useState } from "react";
import { View } from "@/game/engine";
import { CREW, drawCrew } from "@/game/characters";
import { CrewIcon } from "./CrewIcon";
import { sfx } from "@/game/sfx";

export function IntroOverlay({ view }: { view: View }) {
  const { pub, me } = view;
  const imp = me.role === "impostor";
  const nImp = pub.settings.impostors;
  const team = imp ? pub.players.filter((p) => p.id === me.id || me.mates.includes(p.id)) : pub.players;
  useEffect(() => {
    sfx.meeting();
  }, []);
  return (
    <div className={`absolute inset-0 z-40 flex flex-col items-center justify-center ${imp ? "bg-red-950" : "bg-sky-950"}`}>
      <div className="mb-2 text-sm font-bold uppercase tracking-[0.4em] text-white/60">{imp ? "Ton rôle" : "Ton rôle"}</div>
      <div className={`text-6xl font-black uppercase tracking-wider drop-shadow-[0_5px_0_#000] md:text-8xl ${imp ? "text-red-500" : "text-cyan-300"}`}>{imp ? "Imposteur" : "Équipier"}</div>
      <p className="mt-3 max-w-md px-4 text-center text-lg text-white/85">
        {imp
          ? `Élimine l'équipage sans te faire repérer. Sabote, utilise les conduits, et mens pendant les réunions.`
          : `Il y a ${nImp} imposteur${nImp > 1 ? "s" : ""} parmi nous. Termine tes tâches et démasque-les !`}
      </p>
      <div className="mt-8 flex max-w-3xl flex-wrap items-end justify-center gap-2 px-4">
        {team.map((p, i) => (
          <div key={p.id} className="flex flex-col items-center" style={{ transform: `translateY(${i % 2 ? 8 : 0}px)` }}>
            <CrewIcon color={p.color} size={imp ? 90 : 64} />
            <span className="rounded bg-black/50 px-2 text-xs font-bold text-white">{p.name}</span>
          </div>
        ))}
      </div>
      <div className="mt-8 h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-white/70" style={{ width: `${Math.min(100, (pub.pt / 4.2) * 100)}%` }} />
      </div>
    </div>
  );
}

export function EjectScene({ view }: { view: View }) {
  const { pub } = view;
  const ej = pub.ejection!;
  const ref = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const total = ej.lines.join("\n").length;
  const startRef = useRef(performance.now());
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    const stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 2, v: 0.2 + Math.random() }));
    const loop = (now: number) => {
      const t = (now - startRef.current) / 1000;
      const w = (cv.width = cv.clientWidth);
      const h = (cv.height = cv.clientHeight);
      ctx.fillStyle = "#03040c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      for (const s of stars) {
        const x = (((s.x - t * 0.05 * s.v) % 1) + 1) % 1;
        ctx.globalAlpha = 0.4 + s.v * 0.5;
        ctx.fillRect(x * w, s.y * h, s.s, s.s);
      }
      ctx.globalAlpha = 1;
      if (ej.id) {
        const p = Math.min(1, Math.max(0, (t - 0.4) / 4.4));
        const x = -80 + p * (w + 160);
        const y = h * 0.45 + Math.sin(t * 2) * 14 - Math.sin(p * Math.PI) * 40;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 3);
        drawCrew(ctx, 0, 40, { color: ej.color, angle: Math.PI / 2, walk: 0, moving: false, t, scale: 2.6, shadow: false });
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ej.id, ej.color]);
  useEffect(() => {
    const iv = setInterval(() => {
      const t = (performance.now() - startRef.current) / 1000;
      setShown(Math.max(0, Math.floor((t - (ej.id ? 1.4 : 0.6)) * 28)));
    }, 40);
    return () => clearInterval(iv);
  }, [ej.id]);
  const text = ej.lines.join("\n").slice(0, Math.min(shown, total));
  return (
    <div className="absolute inset-0 z-40 bg-black">
      <canvas ref={ref} className="h-full w-full" />
      <div className="absolute inset-x-0 bottom-[18%] px-4 text-center">
        <p className="whitespace-pre-line text-2xl font-black text-white drop-shadow-[0_3px_0_#000] md:text-4xl">{text}</p>
      </div>
    </div>
  );
}

export function EndScreen({ view, onReplay, onMenu, canReplay, replayLabel }: { view: View; onReplay: () => void; onMenu: () => void; canReplay: boolean; replayLabel: string }) {
  const { pub, me } = view;
  const won = pub.winner === me.role;
  useEffect(() => {
    (won ? sfx.win : sfx.lose)();
  }, [won]);
  const impostors = pub.players.filter((p) => pub.roles?.[p.id] === "impostor");
  const crew = pub.players.filter((p) => pub.roles?.[p.id] !== "impostor");
  return (
    <div className={`absolute inset-0 z-50 flex flex-col items-center justify-center p-4 ${won ? "bg-sky-950/95" : "bg-red-950/95"}`}>
      <div className={`text-6xl font-black uppercase tracking-widest drop-shadow-[0_5px_0_#000] md:text-8xl ${won ? "text-cyan-300" : "text-red-500"}`}>{won ? "Victoire" : "Défaite"}</div>
      <p className="mt-2 text-lg font-bold text-white/90">{pub.winner === "crew" ? "L'équipage l'emporte !" : "Les imposteurs l'emportent !"}</p>
      <p className="text-sm text-white/60">{pub.winReason}</p>
      <div className="mt-6 flex flex-wrap items-end justify-center gap-3">
        {[...impostors, ...crew].map((p) => {
          const imp = pub.roles?.[p.id] === "impostor";
          return (
            <div key={p.id} className="flex flex-col items-center">
              <CrewIcon color={p.color} size={imp ? 80 : 60} ghost={!p.alive} />
              <span className={`rounded px-2 text-xs font-black ${imp ? "bg-red-600 text-white" : "bg-black/50 text-white"}`}>
                {p.name} {imp ? "• IMPOSTEUR" : ""}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-8 flex gap-3">
        {canReplay && (
          <button onClick={onReplay} className="rounded-2xl bg-emerald-500 px-8 py-3 text-xl font-black text-white shadow-[0_5px_0_#047857] active:translate-y-1 active:shadow-none">
            {replayLabel}
          </button>
        )}
        <button onClick={onMenu} className="rounded-2xl bg-slate-200 px-8 py-3 text-xl font-black text-slate-800 shadow-[0_5px_0_#94a3b8] active:translate-y-1 active:shadow-none">
          Menu
        </button>
      </div>
    </div>
  );
}

export function nameOfColor(c: number) {
  return CREW[c % CREW.length].name;
}
