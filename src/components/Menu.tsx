"use client";

import { useEffect, useRef } from "react";
import { CREW, drawCrew } from "@/game/characters";
import { CrewIcon } from "./CrewIcon";

export interface Profile {
  id: string;
  name: string;
  color: number;
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 }));
    const floaters = Array.from({ length: 9 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      c: (i * 5 + 3) % CREW.length,
      v: 0.008 + Math.random() * 0.012,
      r: Math.random() * 6,
      rv: (Math.random() - 0.5) * 0.8,
      s: 0.9 + Math.random() * 1.1,
    }));
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = (cv.width = cv.clientWidth);
      const h = (cv.height = cv.clientHeight);
      ctx.fillStyle = "#05060f";
      ctx.fillRect(0, 0, w, h);
      for (const s of stars) {
        s.x -= dt * 0.012 * s.z;
        if (s.x < 0) s.x += 1;
        ctx.fillStyle = `rgba(255,255,255,${0.25 + s.z * 0.6})`;
        ctx.fillRect(s.x * w, s.y * h, s.z * 2.2, s.z * 2.2);
      }
      for (const f of floaters) {
        f.x -= f.v * dt;
        f.r += f.rv * dt;
        if (f.x < -0.1) {
          f.x = 1.1;
          f.y = Math.random();
        }
        ctx.save();
        ctx.translate(f.x * w, f.y * h);
        ctx.rotate(f.r);
        ctx.globalAlpha = 0.9;
        drawCrew(ctx, 0, 20 * f.s, { color: f.c, angle: Math.PI / 2, walk: 0, moving: false, t: now / 1000 + f.c, scale: f.s * 1.2, shadow: false });
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

export function Planets() {
  return (
    <>
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-[520px] w-[520px] rounded-full opacity-90" style={{ background: "radial-gradient(circle at 30% 25%, #7e5bff, #2a1a6e 60%, #0b0820)" }} />
      <div className="pointer-events-none absolute -right-24 top-10 h-64 w-64 rounded-full opacity-90" style={{ background: "radial-gradient(circle at 30% 30%, #ffb25e, #c4452b 65%, #4a1208)" }} />
      <div className="pointer-events-none absolute right-1/3 top-[12%] h-10 w-10 rounded-full opacity-80" style={{ background: "radial-gradient(circle at 30% 30%, #b7f5ff, #3a8fb7)" }} />
    </>
  );
}

export function MainMenu({
  profile,
  setProfile,
  go,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
  go: (s: "solo" | "online" | "custom" | "howto") => void;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Starfield />
      <Planets />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center gap-8 px-5 py-8 md:flex-row md:justify-between">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center md:text-left">
            <h1 className="game-title text-6xl md:text-7xl">
              Star
              <br />
              Traitors
            </h1>
            <p className="mt-4 text-lg font-bold text-cyan-200/90">Un traître se cache parmi l&apos;équipage…</p>
          </div>
          <div className="flex flex-col gap-4">
            <button className="btn-chunk btn-green" onClick={() => go("online")}>
              🌐 En ligne
            </button>
            <button className="btn-chunk btn-blue" onClick={() => go("solo")}>
              🤖 Solo avec bots
            </button>
            <button className="btn-chunk btn-amber" onClick={() => go("custom")}>
              🎨 Personnaliser
            </button>
            <button className="btn-chunk" onClick={() => go("howto")}>
              ❓ Comment jouer
            </button>
          </div>
        </div>
        <div className="flex flex-col items-center">
          <div className="floaty">
            <CrewIcon color={profile.color} size={230} spin />
          </div>
          <div className="-mt-2 h-5 w-48 rounded-[50%] bg-black/50 blur-sm" />
          <input
            value={profile.name}
            maxLength={12}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            className="mt-5 w-56 rounded-2xl border-4 border-black bg-white px-4 py-2 text-center text-2xl font-black text-slate-900 outline-none focus:border-cyan-400"
            placeholder="Ton nom"
          />
          <div className="mt-3 flex items-center gap-2 text-white/70">
            <button className="rounded-full bg-white/10 px-3 py-1 text-xl hover:bg-white/20" onClick={() => setProfile({ ...profile, color: (profile.color + CREW.length - 1) % CREW.length })}>
              ◀
            </button>
            <span className="w-24 text-center font-black text-white">{CREW[profile.color].name}</span>
            <button className="rounded-full bg-white/10 px-3 py-1 text-xl hover:bg-white/20" onClick={() => setProfile({ ...profile, color: (profile.color + 1) % CREW.length })}>
              ▶
            </button>
          </div>
        </div>
      </div>
      <div className="absolute bottom-2 left-0 right-0 z-10 text-center text-xs text-white/40">Star Traitors — jeu de déduction sociale • 3 cartes • 12 mini-jeux • multijoueur</div>
    </div>
  );
}

export function Customize({ profile, setProfile, back }: { profile: Profile; setProfile: (p: Profile) => void; back: () => void }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Starfield />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-6 p-5">
        <h2 className="game-title text-5xl">Personnalisation</h2>
        <div className="panel pop grid w-full gap-6 p-5 md:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-black/30 p-4">
            <CrewIcon color={profile.color} size={190} spin />
            <div className="mt-2 text-2xl font-black">{CREW[profile.color].name}</div>
            <div className="text-xs uppercase tracking-widest text-white/50">Accessoire : {CREW[profile.color].acc}</div>
          </div>
          <div>
            <div className="mb-2 text-sm font-bold uppercase tracking-wider text-cyan-200">Choisis ton personnage</div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
              {CREW.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setProfile({ ...profile, color: i })}
                  className={`flex flex-col items-center rounded-2xl border-4 p-1 transition hover:scale-105 ${profile.color === i ? "border-amber-300 bg-white/15" : "border-black/40 bg-black/25"}`}
                >
                  <CrewIcon color={i} size={62} animate={false} />
                  <span className="text-[11px] font-bold">{c.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 text-sm font-bold uppercase tracking-wider text-cyan-200">Ton nom</div>
            <input
              value={profile.name}
              maxLength={12}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="mt-1 w-full rounded-xl border-4 border-black bg-white px-4 py-2 text-xl font-black text-slate-900 outline-none"
            />
          </div>
        </div>
        <button className="btn-chunk btn-green !w-64 !text-center" onClick={back}>
          ✔ Valider
        </button>
      </div>
    </div>
  );
}

export function HowTo({ back }: { back: () => void }) {
  const items: [string, string][] = [
    ["🧑‍🚀 Équipage", "Termine toutes tes tâches (jaune « ! ») pour remplir la barre verte, ou démasque tous les imposteurs. Plus tu es nombreux à finir, plus vite on gagne."],
    ["🔪 Imposteur", "Élimine les équipiers (F), utilise les conduits (V) pour te déplacer en secret et sabote (X) : lumières ou réacteur. Fais semblant de faire des tâches."],
    ["📢 Corps & réunions", "Trouve un corps ? Signale-le (R). Tu peux aussi appuyer sur le bouton d'urgence (E, au centre de la carte). Discute dans le chat puis vote pour éjecter quelqu'un."],
    ["🔦 Vision", "Mode classique : un cercle de vision limité par les murs. Mode lampe torche : un cône de lumière dans la direction où tu regardes. Les imposteurs voient plus loin."],
    ["🌐 En ligne", "Crée un salon, partage le code à tes amis ou rejoins un salon public. L'administrateur lance la partie quand il veut (les bots complètent), ou automatiquement quand le salon est plein."],
    ["🎮 Commandes", "ZQSD / WASD / flèches : bouger • E / Espace : utiliser • R : signaler • F : tuer • V : conduit • X : saboter • M : carte. Sur mobile : glisse le doigt pour bouger."],
  ];
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Starfield />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-5 p-5">
        <h2 className="game-title text-5xl">Comment jouer</h2>
        <div className="panel pop w-full space-y-3 p-5">
          {items.map(([t, d]) => (
            <div key={t} className="rounded-xl bg-black/25 p-3">
              <div className="text-lg font-black text-amber-300">{t}</div>
              <div className="text-sm text-white/85">{d}</div>
            </div>
          ))}
        </div>
        <button className="btn-chunk !w-64 !text-center" onClick={back}>
          ◀ Retour
        </button>
      </div>
    </div>
  );
}
