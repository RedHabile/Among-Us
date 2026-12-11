"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Controller } from "@/game/controllers";
import { Action, View } from "@/game/engine";
import { TASK_LABEL, tc } from "@/game/maps";
import { hasLOS } from "@/game/physics";
import { DrawHints, Renderer, TASK_ICON, drawMapOverlay } from "@/game/render";
import { isMuted, setMuted, sfx } from "@/game/sfx";
import { MiniGame, MiniKind } from "./MiniGames";
import { Meeting } from "./Meeting";
import { EjectScene, EndScreen, IntroOverlay } from "./Overlays";

interface Hud {
  use: { type: "task" | "fix" | "button"; id: number; x: number; y: number; kind?: MiniKind } | null;
  killTarget: string | null;
  bodyNear: string | null;
  vent: number;
  sab: boolean;
}

function computeHud(v: View, ctl: Controller): Hud {
  const { pub, me } = v;
  const map = ctl.map;
  const hud: Hud = { use: null, killTarget: null, bodyNear: null, vent: -1, sab: false };
  if (pub.phase !== "playing") return hud;
  const near = (x: number, y: number, r: number) => Math.hypot(x - me.x, y - me.y) < r;
  if (pub.sab && me.alive && me.vent < 0) {
    const panels = pub.sab.kind === "lights" ? [map.lights] : map.reactor;
    for (let i = 0; i < panels.length; i++) {
      if (pub.sab.fixed[i]) continue;
      const x = tc(panels[i].tx);
      const y = tc(panels[i].ty);
      if (near(x, y, 52)) {
        hud.use = { type: "fix", id: i, x, y, kind: pub.sab.kind === "lights" ? "switches" : "memory" };
        break;
      }
    }
  }
  if (!hud.use && me.vent < 0) {
    for (const t of me.tasks) {
      if (t.done) continue;
      const st = map.stations[t.st];
      const x = tc(st.tx);
      const y = tc(st.ty);
      if (near(x, y, 48)) {
        hud.use = { type: "task", id: t.id, x, y, kind: t.kind };
        break;
      }
    }
  }
  if (!hud.use && me.alive && me.vent < 0 && me.emerg > 0 && me.meetingCd <= 0 && pub.sab?.kind !== "reactor") {
    const x = tc(map.button.tx);
    const y = tc(map.button.ty);
    if (near(x, y, 64)) hud.use = { type: "button", id: -1, x, y };
  }
  if (me.role === "impostor" && me.alive && me.vent < 0) {
    let bd = 62;
    for (const p of pub.players) {
      if (p.id === me.id || !p.alive || p.vent || me.mates.includes(p.id)) continue;
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d < bd && hasLOS(map, me.x, me.y, p.x, p.y)) {
        bd = d;
        hud.killTarget = p.id;
      }
    }
    let vd = 58;
    map.vents.forEach((vt, i) => {
      const d = Math.hypot(tc(vt.tx) - me.x, tc(vt.ty) - me.y);
      if (d < vd) {
        vd = d;
        hud.vent = i;
      }
    });
  }
  if (me.alive && me.vent < 0) {
    for (const b of pub.bodies) if (near(b.x, b.y, 115) && hasLOS(map, me.x, me.y, b.x, b.y)) hud.bodyNear = b.id;
  }
  hud.sab = me.role === "impostor" && me.alive && !pub.sab;
  return hud;
}

interface Props {
  controller: Controller;
  onExit: (to: "menu" | "lobby") => void;
  onReplay?: () => void;
  replayLabel?: string;
}

export function GameScreen({ controller, onExit, onReplay, replayLabel = "Rejouer" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View | null>(null);
  const [hud, setHud] = useState<Hud>({ use: null, killTarget: null, bodyNear: null, vent: -1, sab: false });
  const [task, setTask] = useState<{ kind: MiniKind; type: "task" | "fix"; id: number } | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [sabMenu, setSabMenu] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [closed, setClosed] = useState<string | null>(null);
  const hudRef = useRef(hud);
  const viewRef = useRef<View | null>(null);
  const taskRef = useRef(task);
  const showMapRef = useRef(showMap);
  const lastNote = useRef(0);
  const keys = useRef(new Set<string>());
  const joy = useRef<{ id: number; ox: number; oy: number; dx: number; dy: number } | null>(null);
  const [joyUi, setJoyUi] = useState<{ ox: number; oy: number; x: number; y: number } | null>(null);
  const lastSab = useRef<string | null>(null);

  taskRef.current = task;
  showMapRef.current = showMap;

  const act = useCallback(
    (a: Action) => {
      controller.act(a);
    },
    [controller],
  );

  const doUse = useCallback(() => {
    const h = hudRef.current;
    if (!h.use) return;
    if (h.use.type === "button") {
      act({ t: "emergency" });
      return;
    }
    if (h.use.kind) {
      sfx.click();
      setTask({ kind: h.use.kind, type: h.use.type === "fix" ? "fix" : "task", id: h.use.id });
    }
  }, [act]);

  const doKill = useCallback(() => {
    if (hudRef.current.killTarget && viewRef.current && viewRef.current.me.killCd <= 0) {
      act({ t: "kill" });
      sfx.kill();
    }
  }, [act]);
  const doReport = useCallback(() => {
    if (hudRef.current.bodyNear) act({ t: "report" });
  }, [act]);
  const doVent = useCallback(() => {
    const v = viewRef.current;
    if (!v) return;
    if (v.me.vent >= 0) act({ t: "vent", op: "exit" });
    else if (hudRef.current.vent >= 0) act({ t: "vent", op: "enter" });
  }, [act]);

  // clavier
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) e.preventDefault();
      if (e.repeat) return;
      keys.current.add(k);
      if (k === "e" || k === " ") doUse();
      else if (k === "f") doKill();
      else if (k === "r") doReport();
      else if (k === "v") doVent();
      else if (k === "x") setSabMenu((s) => !s);
      else if (k === "m" || k === "tab") setShowMap((s) => !s);
      else if (k === "escape") {
        setTask(null);
        setShowMap(false);
        setSabMenu(false);
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [doUse, doKill, doReport, doVent]);

  // boucle principale
  useEffect(() => {
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    const renderer = new Renderer();
    let raf = 0;
    let last = performance.now();
    let hudAcc = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.floor(cv.clientWidth * dpr);
      cv.height = Math.floor(cv.clientHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = keys.current;
      let dx = 0;
      let dy = 0;
      if (k.has("arrowleft") || k.has("a") || k.has("q")) dx -= 1;
      if (k.has("arrowright") || k.has("d")) dx += 1;
      if (k.has("arrowup") || k.has("w") || k.has("z")) dy -= 1;
      if (k.has("arrowdown") || k.has("s")) dy += 1;
      if (joy.current) {
        dx += joy.current.dx;
        dy += joy.current.dy;
      }
      const m = Math.hypot(dx, dy);
      if (m > 1) {
        dx /= m;
        dy /= m;
      }
      const blocked = taskRef.current !== null || showMapRef.current;
      controller.update(dt, blocked ? { dx: 0, dy: 0 } : { dx, dy });
      const v = controller.view();
      viewRef.current = v;
      if (controller.closed) {
        setClosed(controller.closed);
        return;
      }
      if (v) {
        const h = computeHud(v, controller);
        hudRef.current = h;
        const hints: DrawHints = { killTarget: h.killTarget, bodyNear: h.bodyNear, useTarget: h.use ? { x: h.use.x, y: h.use.y } : null };
        const zoom = Math.max(0.75, Math.min(1.5, Math.min(cv.clientWidth, cv.clientHeight) / 640)) * dpr * 1.05;
        renderer.draw(ctx, cv.width, cv.height, v, controller.map, dt, zoom, hints);
        hudAcc += dt;
        if (hudAcc > 0.1) {
          hudAcc = 0;
          setView(v);
          setHud(h);
          const notes = v.pub.notes.filter((n) => n.id > lastNote.current);
          if (notes.length) {
            lastNote.current = notes[notes.length - 1].id;
            setToasts((t) => [...t, ...notes].slice(-4));
            notes.forEach((n) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== n.id)), 5000));
          }
          const sk = v.pub.sab?.kind ?? null;
          if (sk !== lastSab.current) {
            if (sk) sfx.sabotage();
            lastSab.current = sk;
          }
        }
        if (v.pub.phase !== "playing" && taskRef.current) setTask(null);
        if (showMapRef.current && mapRef.current) {
          const mc = mapRef.current;
          if (mc.width !== mc.clientWidth) {
            mc.width = mc.clientWidth;
            mc.height = mc.clientHeight;
          }
          drawMapOverlay(mc.getContext("2d")!, mc.width, mc.height, controller.map, v, now / 1000);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      controller.dispose();
    };
  }, [controller]);

  // joystick tactile / souris
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).tagName !== "CANVAS") return;
    joy.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
    setJoyUi({ ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const j = joy.current;
    if (!j || j.id !== e.pointerId) return;
    const vx = e.clientX - j.ox;
    const vy = e.clientY - j.oy;
    const d = Math.hypot(vx, vy);
    const R = 60;
    if (d > 8) {
      j.dx = vx / Math.max(d, 30);
      j.dy = vy / Math.max(d, 30);
      const c = Math.min(d, R);
      setJoyUi({ ox: j.ox, oy: j.oy, x: j.ox + (vx / d) * c, y: j.oy + (vy / d) * c });
    } else {
      j.dx = 0;
      j.dy = 0;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (joy.current && joy.current.id === e.pointerId) {
      joy.current = null;
      setJoyUi(null);
    }
  };

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };

  if (closed && closed !== "lobby") {
    return (
      <div className="fixed inset-0 grid place-items-center bg-slate-950 text-white">
        <div className="rounded-3xl bg-slate-800 p-8 text-center">
          <p className="mb-4 text-xl font-bold">{closed}</p>
          <button onClick={() => onExit("menu")} className="rounded-xl bg-cyan-500 px-6 py-3 font-black">
            Retour au menu
          </button>
        </div>
      </div>
    );
  }
  if (closed === "lobby") {
    setTimeout(() => onExit("lobby"), 0);
  }

  const me = view?.me;
  const pub = view?.pub;
  const playing = pub?.phase === "playing";
  const imp = me?.role === "impostor";
  const myTasks = me?.tasks ?? [];
  const pct = pub && pub.taskTotal ? (pub.taskDone / pub.taskTotal) * 100 : 0;

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-black text-white" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      {!view && <div className="absolute inset-0 grid place-items-center bg-slate-950 text-xl font-bold">Connexion à la partie…</div>}

      {view && pub && me && (
        <>
          {/* tâches */}
          <div className="pointer-events-none absolute left-2 top-2 w-64 max-w-[55vw] md:left-4 md:top-4">
            <div className="mb-2 overflow-hidden rounded-xl border-2 border-black/60 bg-slate-900/80 p-2 shadow-lg">
              <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-emerald-300">Tâches de l&apos;équipage</div>
              <div className="h-4 overflow-hidden rounded-full border border-black bg-slate-700">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="rounded-xl border-2 border-black/60 bg-slate-900/70 p-2 text-xs shadow-lg">
              <div className="mb-1 font-black uppercase tracking-wider text-amber-300">{imp ? "Fausses tâches" : "Mes tâches"}</div>
              {myTasks.map((t) => (
                <div key={t.id} className={`flex items-center gap-1 ${t.done ? "text-emerald-300 line-through opacity-70" : "text-white"}`}>
                  <span>{TASK_ICON[t.kind]}</span>
                  <span className="truncate">
                    {t.room} : {TASK_LABEL[t.kind]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* actions haut droite */}
          <div className="absolute right-2 top-2 flex gap-2 md:right-4 md:top-4">
            <RoundBtn onClick={() => setShowMap((s) => !s)} label="🗺️" title="Carte (M)" />
            <RoundBtn onClick={toggleMute} label={muted ? "🔇" : "🔊"} title="Son" />
            <RoundBtn
              onClick={() => {
                if (confirm("Quitter la partie ?")) onExit("menu");
              }}
              label="⏻"
              title="Quitter"
            />
          </div>

          {/* bandeau sabotage */}
          {pub.sab && playing && (
            <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 animate-pulse rounded-2xl border-4 border-red-900 bg-red-600/90 px-6 py-2 text-center shadow-xl">
              <div className="text-lg font-black uppercase">{pub.sab.kind === "lights" ? "⚡ Lumières sabotées" : `☢ Réacteur critique : ${Math.ceil(pub.sab.t)}s`}</div>
              <div className="text-xs font-semibold">{pub.sab.kind === "lights" ? "Rends-toi au panneau électrique" : `Répare les 2 panneaux (${pub.sab.fixed.filter(Boolean).length}/2)`}</div>
            </div>
          )}
          {!me.alive && playing && <div className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 rounded-full bg-slate-700/80 px-4 py-1 text-sm font-bold">👻 Tu es un fantôme — termine tes tâches !</div>}

          {/* toasts */}
          <div className="pointer-events-none absolute left-1/2 top-24 flex -translate-x-1/2 flex-col items-center gap-1">
            {toasts.map((t) => (
              <div key={t.id} className="rounded-full bg-black/70 px-4 py-1 text-sm font-bold">
                {t.text}
              </div>
            ))}
          </div>

          {/* boutons d'action */}
          {playing && (
            <div className="absolute bottom-3 right-3 flex flex-wrap items-end justify-end gap-3 md:bottom-6 md:right-6">
              {imp && me.alive && (
                <>
                  {me.vent >= 0 ? (
                    <div className="flex flex-col gap-2 rounded-2xl bg-black/60 p-3">
                      <div className="text-center text-xs font-bold text-white/70">Conduit — aller à :</div>
                      {controller.map.vents[me.vent].links.map((l) => (
                        <button key={l} onClick={() => act({ t: "vent", op: "move", to: l })} className="rounded-xl bg-slate-600 px-4 py-2 text-sm font-black hover:bg-slate-500">
                          ➜ {controller.map.vents[l].room}
                        </button>
                      ))}
                      <button onClick={doVent} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-black text-slate-900">
                        Sortir (V)
                      </button>
                    </div>
                  ) : (
                    <>
                      <ActionBtn label="CONDUIT" hotkey="V" icon="🕳️" enabled={hud.vent >= 0} onClick={doVent} />
                      <div className="relative">
                        {sabMenu && hud.sab && (
                          <div className="absolute bottom-full right-0 mb-2 flex w-44 flex-col gap-2 rounded-2xl bg-black/80 p-2">
                            <button onClick={() => (act({ t: "sab", kind: "lights" }), setSabMenu(false))} className="rounded-xl bg-yellow-500 px-3 py-2 text-sm font-black text-slate-900">
                              ⚡ Éteindre les lumières
                            </button>
                            <button onClick={() => (act({ t: "sab", kind: "reactor" }), setSabMenu(false))} className="rounded-xl bg-red-500 px-3 py-2 text-sm font-black">
                              ☢ Surchauffe réacteur
                            </button>
                          </div>
                        )}
                        <ActionBtn label={me.sabCd > 0 && !pub.sab ? `${Math.ceil(me.sabCd)}s` : "SABOTER"} hotkey="X" icon="⚠️" enabled={hud.sab && me.sabCd <= 0} onClick={() => setSabMenu((s) => !s)} />
                      </div>
                      <ActionBtn label={me.killCd > 0 ? `${Math.ceil(me.killCd)}s` : "TUER"} hotkey="F" icon="🔪" enabled={!!hud.killTarget && me.killCd <= 0} onClick={doKill} danger />
                    </>
                  )}
                </>
              )}
              {me.vent < 0 && <ActionBtn label="SIGNALER" hotkey="R" icon="📢" enabled={!!hud.bodyNear} onClick={doReport} warn />}
              {me.vent < 0 && <ActionBtn label={hud.use?.type === "button" ? "URGENCE" : "UTILISER"} hotkey="E" icon={hud.use?.type === "button" ? "🚨" : "✋"} enabled={!!hud.use} onClick={doUse} big />}
            </div>
          )}

          {imp && playing && <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-red-700/80 px-3 py-1 text-xs font-black uppercase tracking-wider">Imposteur</div>}
          <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-lg bg-black/45 px-3 py-1 text-[11px] text-white/70 md:block">
            ZQSD/Flèches : bouger • E : utiliser • R : signaler • M : carte {imp ? "• F : tuer • V : conduit • X : saboter" : ""}
          </div>

          {joyUi && (
            <>
              <div className="pointer-events-none fixed h-32 w-32 rounded-full border-4 border-white/25 bg-white/5" style={{ left: joyUi.ox - 64, top: joyUi.oy - 64 }} />
              <div className="pointer-events-none fixed h-14 w-14 rounded-full bg-white/40" style={{ left: joyUi.x - 28, top: joyUi.y - 28 }} />
            </>
          )}

          {showMap && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4" onClick={() => setShowMap(false)}>
              <canvas ref={mapRef} className="h-full max-h-[80vh] w-full max-w-5xl rounded-2xl border-4 border-cyan-400/50 bg-slate-950/80" />
            </div>
          )}

          {task && playing && (
            <MiniGame
              kind={task.kind}
              onClose={() => setTask(null)}
              onDone={() => {
                if (task.type === "task") act({ t: "task", id: task.id });
                else act({ t: "fix", idx: task.id });
                sfx.task();
                setTask(null);
              }}
            />
          )}

          {pub.phase === "intro" && <IntroOverlay view={view} />}
          {pub.phase === "meeting" && pub.meeting && <Meeting view={view} act={act} />}
          {pub.phase === "ejection" && pub.ejection && <EjectScene key="ej" view={view} />}
          {pub.phase === "end" && (
            <EndScreen
              view={view}
              canReplay={!!onReplay}
              replayLabel={replayLabel}
              onReplay={() => onReplay?.()}
              onMenu={() => onExit("menu")}
            />
          )}
        </>
      )}
    </div>
  );
}

function RoundBtn({ label, onClick, title }: { label: string; onClick: () => void; title: string }) {
  return (
    <button title={title} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-full border-2 border-black/70 bg-slate-800/85 text-xl shadow-lg hover:bg-slate-700">
      {label}
    </button>
  );
}

function ActionBtn({ label, hotkey, icon, enabled, onClick, danger, warn, big }: { label: string; hotkey: string; icon: string; enabled: boolean; onClick: () => void; danger?: boolean; warn?: boolean; big?: boolean }) {
  const col = danger ? "from-red-500 to-red-800" : warn ? "from-amber-400 to-orange-600" : "from-slate-300 to-slate-500";
  return (
    <button
      onClick={onClick}
      disabled={!enabled}
      className={`relative flex ${big ? "h-24 w-24 md:h-28 md:w-28" : "h-[72px] w-[72px] md:h-20 md:w-20"} flex-col items-center justify-center rounded-2xl border-4 border-black/70 bg-gradient-to-b ${col} text-slate-900 shadow-[0_5px_0_rgba(0,0,0,0.5)] transition active:translate-y-1 active:shadow-none ${enabled ? "brightness-110" : "opacity-45 grayscale"}`}
    >
      <span className="text-2xl md:text-3xl">{icon}</span>
      <span className="text-[10px] font-black uppercase leading-tight">{label}</span>
      <span className="absolute -right-1 -top-1 hidden rounded bg-black px-1 text-[10px] font-bold text-white md:block">{hotkey}</span>
    </button>
  );
}
