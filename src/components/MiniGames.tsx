"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TASK_LABEL, TaskKind } from "@/game/maps";
import { sfx } from "@/game/sfx";

export type MiniKind = TaskKind | "switches";

interface GameProps {
  onDone: () => void;
}

const WIRE_COLORS = ["#ff4d4d", "#4d8dff", "#ffd84d", "#d64dff", "#4dff88"];

function Wires({ onDone }: GameProps) {
  const colors = useMemo(() => WIRE_COLORS.slice(0, 4), []);
  const right = useMemo(() => [...colors].sort(() => Math.random() - 0.5), [colors]);
  const [sel, setSel] = useState<number | null>(null);
  const [links, setLinks] = useState<Record<number, number>>({});
  const [shake, setShake] = useState(false);
  useEffect(() => {
    if (Object.keys(links).length === colors.length) {
      sfx.ok();
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [links, colors.length, onDone]);
  const y = (i: number) => 40 + i * 62;
  return (
    <div className={shake ? "animate-pulse" : ""}>
      <p className="mb-2 text-center text-sm text-cyan-100/80">Relie les fils de même couleur.</p>
      <svg width="360" height="290" className="mx-auto block rounded-2xl bg-slate-950/70">
        {Object.entries(links).map(([l, r]) => (
          <line key={l} x1={50} y1={y(Number(l))} x2={310} y2={y(r)} stroke={colors[Number(l)]} strokeWidth={10} strokeLinecap="round" />
        ))}
        {colors.map((c, i) => (
          <g key={`l${i}`} onClick={() => links[i] === undefined && (setSel(i), sfx.click())} className="cursor-pointer">
            <rect x={14} y={y(i) - 14} width={40} height={28} rx={6} fill={c} stroke={sel === i ? "#fff" : "#000"} strokeWidth={sel === i ? 4 : 2} />
          </g>
        ))}
        {right.map((c, i) => (
          <g
            key={`r${i}`}
            className="cursor-pointer"
            onClick={() => {
              if (sel === null) return;
              if (colors[sel] === c) {
                setLinks((s) => ({ ...s, [sel]: i }));
                setSel(null);
                sfx.click();
              } else {
                setShake(true);
                sfx.fail();
                setSel(null);
                setTimeout(() => setShake(false), 300);
              }
            }}
          >
            <rect x={306} y={y(i) - 14} width={40} height={28} rx={6} fill={c} stroke="#000" strokeWidth={2} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function Card({ onDone }: GameProps) {
  const [x, setX] = useState(0);
  const [msg, setMsg] = useState("Fais glisser la carte à vitesse moyenne.");
  const st = useRef<{ down: boolean; t: number | null; ox: number; done: boolean }>({ down: false, t: null, ox: 0, done: false });
  const track = useRef<HTMLDivElement>(null);
  const MAX = 270;
  return (
    <div>
      <p className="mb-3 text-center text-sm text-cyan-100/80">{msg}</p>
      <div
        ref={track}
        className="relative mx-auto h-28 w-[380px] touch-none select-none rounded-2xl bg-slate-950/70"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          st.current.down = true;
          st.current.t = null;
        }}
        onPointerMove={(e) => {
          const s = st.current;
          if (!s.down || s.done || !track.current) return;
          const r = track.current.getBoundingClientRect();
          const nx = Math.max(0, Math.min(MAX, e.clientX - r.left - 50));
          setX(nx);
          if (nx > 25 && s.t === null) s.t = performance.now();
          if (nx >= MAX - 2 && s.t !== null) {
            const el = performance.now() - s.t;
            s.down = false;
            if (el < 380) {
              setMsg("Trop rapide, réessaie.");
              sfx.fail();
              setX(0);
            } else if (el > 1150) {
              setMsg("Trop lent, réessaie.");
              sfx.fail();
              setX(0);
            } else {
              s.done = true;
              setMsg("Carte acceptée ✔");
              sfx.ok();
              setTimeout(onDone, 500);
            }
          }
        }}
        onPointerUp={() => {
          if (!st.current.done) {
            st.current.down = false;
            setX(0);
          }
        }}
      >
        <div className="absolute right-3 top-3 h-20 w-14 rounded-lg bg-slate-700 ring-2 ring-slate-500">
          <div className="m-2 h-3 w-3 animate-pulse rounded-full bg-emerald-400" />
        </div>
        <div className="absolute top-8 h-14 w-24 rounded-lg bg-gradient-to-br from-sky-300 to-indigo-500 shadow-lg ring-2 ring-black/40" style={{ left: x + 10 }}>
          <div className="m-2 h-3 w-8 rounded bg-white/70" />
          <div className="mx-2 h-2 w-14 rounded bg-white/40" />
        </div>
      </div>
    </div>
  );
}

function Code({ onDone }: GameProps) {
  const code = useMemo(() => String(Math.floor(10000 + Math.random() * 89999)), []);
  const [val, setVal] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const press = (d: string) => {
    if (ok) return;
    sfx.click();
    const nv = (val + d).slice(0, 5);
    setVal(nv);
    if (nv.length === 5) {
      if (nv === code) {
        setOk(true);
        sfx.ok();
        setTimeout(onDone, 500);
      } else {
        setOk(false);
        sfx.fail();
        setTimeout(() => {
          setVal("");
          setOk(null);
        }, 600);
      }
    }
  };
  return (
    <div className="mx-auto w-64 text-center">
      <div className="mb-2 rounded-xl bg-amber-100 py-2 text-3xl font-black tracking-[0.3em] text-slate-900">{code}</div>
      <div className={`mb-3 rounded-xl py-2 text-3xl font-black tracking-[0.3em] ${ok === false ? "bg-red-500/70" : ok ? "bg-emerald-500/70" : "bg-slate-950/80"} text-white`}>
        {val.padEnd(5, "•")}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "C"].map((d) => (
          <button
            key={d}
            className="rounded-xl bg-slate-700 py-3 text-xl font-bold text-white shadow active:scale-95 hover:bg-slate-600"
            onClick={() => (d === "C" || d === "⌫" ? setVal("") : press(d))}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

function Memory({ onDone, rounds = 5 }: GameProps & { rounds?: number }) {
  const seq = useMemo(() => Array.from({ length: rounds }, () => Math.floor(Math.random() * 9)), [rounds]);
  const [level, setLevel] = useState(1);
  const [show, setShow] = useState<number | null>(null);
  const [input, setInput] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setPlaying(true);
    setInput(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    seq.slice(0, level).forEach((c, i) => {
      timers.push(setTimeout(() => (setShow(c), sfx.click()), 600 + i * 650));
      timers.push(setTimeout(() => setShow(null), 600 + i * 650 + 400));
    });
    timers.push(setTimeout(() => setPlaying(false), 600 + level * 650));
    return () => timers.forEach(clearTimeout);
  }, [level, seq]);
  const tap = (i: number) => {
    if (playing) return;
    sfx.click();
    if (seq[input] !== i) {
      setBad(true);
      sfx.fail();
      setTimeout(() => {
        setBad(false);
        setLevel(1);
      }, 600);
      setPlaying(true);
      return;
    }
    if (input + 1 === level) {
      if (level === rounds) {
        sfx.ok();
        setTimeout(onDone, 400);
        setPlaying(true);
      } else {
        setPlaying(true);
        setTimeout(() => setLevel(level + 1), 500);
      }
    } else setInput(input + 1);
  };
  return (
    <div className="mx-auto w-64 text-center">
      <p className="mb-2 text-sm text-cyan-100/80">
        {playing ? "Mémorise la séquence..." : "À toi !"} ({level}/{rounds})
      </p>
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            onClick={() => tap(i)}
            className={`h-20 rounded-xl border-2 border-black/40 transition ${show === i ? "bg-cyan-300 shadow-[0_0_24px_#67e8f9]" : bad ? "bg-red-500" : "bg-slate-700 hover:bg-slate-600"}`}
          />
        ))}
      </div>
    </div>
  );
}

function Asteroids({ onDone }: GameProps) {
  const [rocks, setRocks] = useState<{ id: number; x: number; y: number; vx: number; vy: number; r: number }[]>([]);
  const [kills, setKills] = useState(0);
  const idRef = useRef(0);
  useEffect(() => {
    const iv = setInterval(() => {
      setRocks((rs) => {
        const next = rs.map((r) => ({ ...r, x: r.x + r.vx, y: r.y + r.vy })).filter((r) => r.x > -60 && r.x < 460 && r.y > -60 && r.y < 330);
        if (Math.random() < 0.09 && next.length < 7) {
          const fromLeft = Math.random() < 0.5;
          next.push({ id: idRef.current++, x: fromLeft ? -40 : 400, y: Math.random() * 250, vx: (fromLeft ? 1 : -1) * (1.5 + Math.random() * 2), vy: (Math.random() - 0.5) * 2, r: 20 + Math.random() * 14 });
        }
        return next;
      });
    }, 30);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    if (kills >= 8) {
      sfx.ok();
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
  }, [kills, onDone]);
  return (
    <div>
      <p className="mb-2 text-center text-sm text-cyan-100/80">Détruits : {kills}/8 — clique sur les météorites !</p>
      <div className="relative mx-auto h-[300px] w-[400px] cursor-crosshair overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 to-indigo-950">
        {rocks.map((r) => (
          <button
            key={r.id}
            className="absolute rounded-full bg-gradient-to-br from-stone-400 to-stone-700 ring-2 ring-black/50"
            style={{ left: r.x, top: r.y, width: r.r * 2, height: r.r * 2 }}
            onPointerDown={() => {
              setRocks((rs) => rs.filter((q) => q.id !== r.id));
              setKills((k) => k + 1);
              sfx.kill();
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Shields({ onDone }: GameProps) {
  const [cells, setCells] = useState(() => Array.from({ length: 9 }, () => Math.random() < 0.65));
  useEffect(() => {
    if (cells.every((c) => !c)) {
      sfx.ok();
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
  }, [cells, onDone]);
  useEffect(() => {
    if (cells.every((c) => !c) && false) onDone();
  }, [cells, onDone]);
  return (
    <div className="mx-auto w-72 text-center">
      <p className="mb-2 text-sm text-cyan-100/80">Active tous les panneaux rouges.</p>
      <div className="grid grid-cols-3 gap-2">
        {cells.map((c, i) => (
          <button
            key={i}
            onClick={() => {
              if (!c) return;
              sfx.click();
              setCells((s) => s.map((v, j) => (j === i ? false : v)));
            }}
            className={`h-20 rounded-xl border-2 border-black/40 text-3xl transition ${c ? "bg-red-500 shadow-[0_0_20px_#ef4444]" : "bg-cyan-400/80"}`}
          >
            {c ? "⚠️" : "🛡️"}
          </button>
        ))}
      </div>
    </div>
  );
}

function Calibrate({ onDone }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [locked, setLocked] = useState<number[]>([]);
  const [flash, setFlash] = useState(false);
  const speeds = useMemo(() => [1.4, 1.9, 2.4], []);
  const targets = useMemo(() => [0.5, 0.35, 0.65], []);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      setPos(0.5 + 0.5 * Math.sin(((t - t0) / 1000) * speeds[Math.min(idx, 2)] * 2));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [idx, speeds]);
  const stop = () => {
    if (idx > 2) return;
    if (Math.abs(pos - targets[idx]) < 0.07) {
      sfx.ok();
      setLocked((l) => [...l, pos]);
      if (idx === 2) {
        setIdx(3);
        setTimeout(onDone, 400);
      } else setIdx(idx + 1);
    } else {
      sfx.fail();
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
    }
  };
  return (
    <div className="mx-auto w-[360px] text-center">
      <p className="mb-3 text-sm text-cyan-100/80">Appuie sur STOP quand le curseur est dans la zone verte.</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className={`relative mb-3 h-8 rounded-full bg-slate-950/80 ${flash && i === idx ? "ring-4 ring-red-500" : ""}`}>
          <div className="absolute top-0 h-8 rounded-full bg-emerald-500/60" style={{ left: `${(targets[i] - 0.07) * 100}%`, width: "14%" }} />
          <div className="absolute top-0 h-8 w-2 rounded bg-white" style={{ left: `${(i < locked.length ? locked[i] : i === idx ? pos : 0) * 100}%`, opacity: i > idx ? 0.2 : 1 }} />
        </div>
      ))}
      <button onClick={stop} className="rounded-xl bg-red-500 px-8 py-3 text-xl font-black text-white shadow active:scale-95">
        STOP
      </button>
    </div>
  );
}

function Fuel({ onDone }: GameProps) {
  const [p, setP] = useState(0);
  const holding = useRef(false);
  const done = useRef(false);
  useEffect(() => {
    const iv = setInterval(() => {
      setP((v) => {
        if (holding.current && v < 100) {
          const nv = Math.min(100, v + 1.6);
          if (nv >= 100 && !done.current) {
            done.current = true;
            sfx.ok();
            setTimeout(onDone, 400);
          }
          return nv;
        }
        return v;
      });
    }, 30);
    return () => clearInterval(iv);
  }, [onDone]);
  return (
    <div className="mx-auto w-72 text-center">
      <p className="mb-3 text-sm text-cyan-100/80">Maintiens le bouton enfoncé pour remplir le réservoir.</p>
      <div className="mx-auto mb-4 h-40 w-24 overflow-hidden rounded-2xl border-4 border-slate-500 bg-slate-950/80">
        <div className="mt-auto h-full origin-bottom bg-gradient-to-t from-orange-500 to-yellow-300 transition-all" style={{ transform: `scaleY(${p / 100})` }} />
      </div>
      <button
        className="rounded-xl bg-orange-500 px-8 py-4 text-xl font-black text-white shadow active:scale-95"
        onPointerDown={() => (holding.current = true)}
        onPointerUp={() => (holding.current = false)}
        onPointerLeave={() => (holding.current = false)}
      >
        ⛽ REMPLIR
      </button>
    </div>
  );
}

function Download({ onDone, label = "Télécharger" }: GameProps & { label?: string }) {
  const [state, setState] = useState<"idle" | "run" | "done">("idle");
  const [p, setP] = useState(0);
  useEffect(() => {
    if (state !== "run") return;
    const iv = setInterval(() => {
      setP((v) => {
        if (v >= 100) {
          setState("done");
          return 100;
        }
        return v + 1.2;
      });
    }, 50);
    return () => clearInterval(iv);
  }, [state]);
  useEffect(() => {
    if (state === "done") {
      sfx.ok();
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [state, onDone]);
  return (
    <div className="mx-auto w-80 text-center">
      <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-950/70 px-4 py-3 text-3xl">
        <span>🖥️</span>
        <span className={state === "run" ? "animate-pulse" : ""}>{state === "run" ? "📄 ➜ ➜ ➜" : state === "done" ? "✅" : "…"}</span>
        <span>💾</span>
      </div>
      <div className="mb-3 h-4 overflow-hidden rounded-full bg-slate-950/80">
        <div className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{ width: `${p}%` }} />
      </div>
      {state === "idle" && (
        <button onClick={() => (sfx.click(), setState("run"))} className="rounded-xl bg-cyan-500 px-8 py-3 text-xl font-black text-white shadow active:scale-95">
          {label}
        </button>
      )}
      {state === "run" && <p className="text-sm text-cyan-100/80">Transfert en cours… {Math.round(p)}%</p>}
    </div>
  );
}

function Lever({ onDone }: GameProps) {
  const [y, setY] = useState(0);
  const drag = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const H = 190;
  return (
    <div className="mx-auto w-64 text-center">
      <p className="mb-3 text-sm text-cyan-100/80">Abaisse le levier jusqu&apos;en bas.</p>
      <div
        ref={track}
        className="relative mx-auto h-[260px] w-20 touch-none rounded-full bg-slate-950/80"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          drag.current = true;
        }}
        onPointerMove={(e) => {
          if (!drag.current || done.current || !track.current) return;
          const r = track.current.getBoundingClientRect();
          const ny = Math.max(0, Math.min(H, e.clientY - r.top - 35));
          setY(ny);
          if (ny >= H - 3) {
            done.current = true;
            sfx.ok();
            setTimeout(onDone, 400);
          }
        }}
        onPointerUp={() => {
          drag.current = false;
          if (!done.current) setY(0);
        }}
      >
        <div className="absolute left-1/2 top-4 h-[220px] w-3 -translate-x-1/2 rounded bg-slate-600" />
        <div className="absolute left-1/2 h-14 w-14 -translate-x-1/2 rounded-full bg-gradient-to-br from-red-400 to-red-700 ring-4 ring-black/40" style={{ top: y + 8 }} />
      </div>
    </div>
  );
}

function Scan({ onDone }: GameProps) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setP((v) => Math.min(100, v + 0.9)), 50);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    if (p >= 100) {
      sfx.ok();
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
  }, [p, onDone]);
  return (
    <div className="mx-auto w-72 text-center">
      <p className="mb-2 text-sm text-cyan-100/80">Reste immobile pendant l&apos;analyse… {Math.round(p)}%</p>
      <div className="relative mx-auto h-52 w-40 overflow-hidden rounded-2xl bg-slate-950/80">
        <div className="absolute inset-0 flex items-center justify-center text-8xl opacity-70">🧍</div>
        <div className="absolute left-0 h-1 w-full bg-cyan-300 shadow-[0_0_16px_#67e8f9]" style={{ top: `${(1 - Math.abs(Math.sin(p / 14))) * 100}%` }} />
      </div>
    </div>
  );
}

function Align({ onDone }: GameProps) {
  const target = useMemo(() => [20 + Math.random() * 60, 20 + Math.random() * 60], []);
  const [v, setV] = useState([50, 50]);
  const ok = Math.abs(v[0] - target[0]) < 3 && Math.abs(v[1] - target[1]) < 3;
  useEffect(() => {
    if (ok) {
      sfx.ok();
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [ok, onDone]);
  return (
    <div className="mx-auto w-[340px] text-center">
      <p className="mb-2 text-sm text-cyan-100/80">Place le viseur sur la cible avec les deux curseurs.</p>
      <div className="relative mx-auto mb-3 h-44 w-72 overflow-hidden rounded-2xl bg-slate-950/80">
        <div className="absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-dashed border-emerald-400/80" style={{ left: `${target[0]}%`, top: `${target[1]}%` }} />
        <div className={`absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full ${ok ? "bg-emerald-400" : "bg-amber-400"} shadow-[0_0_14px_currentColor]`} style={{ left: `${v[0]}%`, top: `${v[1]}%` }} />
      </div>
      <input type="range" min={0} max={100} value={v[0]} onChange={(e) => setV([Number(e.target.value), v[1]])} className="mb-2 w-72 accent-cyan-400" />
      <br />
      <input type="range" min={0} max={100} value={v[1]} onChange={(e) => setV([v[0], Number(e.target.value)])} className="w-72 accent-amber-400" />
    </div>
  );
}

function Switches({ onDone }: GameProps) {
  const [s, setS] = useState(() => Array.from({ length: 5 }, () => Math.random() < 0.5));
  useEffect(() => {
    setS((cur) => (cur.every(Boolean) ? [false, true, false, true, false] : cur));
  }, []);
  useEffect(() => {
    if (s.every(Boolean)) {
      sfx.ok();
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [s, onDone]);
  return (
    <div className="mx-auto w-[360px] text-center">
      <p className="mb-3 text-sm text-cyan-100/80">Allume tous les interrupteurs pour rétablir la lumière.</p>
      <div className="flex justify-center gap-3">
        {s.map((on, i) => (
          <button
            key={i}
            onClick={() => (sfx.click(), setS((c) => c.map((v, j) => (j === i ? !v : v))))}
            className={`relative h-32 w-12 rounded-xl border-2 border-black/50 ${on ? "bg-emerald-500/60" : "bg-slate-800"}`}
          >
            <span className={`absolute left-1 right-1 h-12 rounded-lg bg-slate-200 shadow transition-all ${on ? "top-1" : "bottom-1"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MiniGame({ kind, onDone, onClose }: { kind: MiniKind; onDone: () => void; onClose: () => void }) {
  const finish = useCallback(() => onDone(), [onDone]);
  const title = kind === "switches" ? "Rétablir l'électricité" : TASK_LABEL[kind];
  let body: React.ReactNode = null;
  switch (kind) {
    case "wires":
      body = <Wires onDone={finish} />;
      break;
    case "card":
      body = <Card onDone={finish} />;
      break;
    case "code":
      body = <Code onDone={finish} />;
      break;
    case "memory":
      body = <Memory onDone={finish} />;
      break;
    case "asteroids":
      body = <Asteroids onDone={finish} />;
      break;
    case "shields":
      body = <Shields onDone={finish} />;
      break;
    case "calibrate":
      body = <Calibrate onDone={finish} />;
      break;
    case "fuel":
      body = <Fuel onDone={finish} />;
      break;
    case "download":
      body = <Download onDone={finish} />;
      break;
    case "lever":
      body = <Lever onDone={finish} />;
      break;
    case "scan":
      body = <Scan onDone={finish} />;
      break;
    case "align":
      body = <Align onDone={finish} />;
      break;
    case "switches":
      body = <Switches onDone={finish} />;
      break;
  }
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-full overflow-auto rounded-3xl border-4 border-slate-900 bg-gradient-to-b from-slate-700 to-slate-800 p-5 shadow-[0_0_0_4px_#5b6a8f,0_20px_60px_rgba(0,0,0,0.6)]">
        <button onClick={onClose} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-red-500 text-lg font-black text-white shadow hover:bg-red-400">
          ✕
        </button>
        <h3 className="mb-4 pr-10 text-xl font-black uppercase tracking-wide text-white drop-shadow">{title}</h3>
        {body}
      </div>
    </div>
  );
}
