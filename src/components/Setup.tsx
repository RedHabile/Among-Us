"use client";

import { useEffect, useRef, useState } from "react";
import { MAPS } from "@/game/maps";
import { Settings } from "@/game/engine";
import { drawMapPreview } from "@/game/render";
import { Planets, Profile, Starfield } from "./Menu";

function MapThumb({ mapId }: { mapId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const m = MAPS.find((x) => x.id === mapId)!;
    if (ref.current) drawMapPreview(ref.current, m);
  }, [mapId]);
  return <canvas ref={ref} width={240} height={150} className="h-auto w-full rounded-lg bg-black/60" />;
}

function Stepper({ label, value, min, max, step = 1, suffix = "", onChange, disabled }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2">
      <span className="text-sm font-bold">{label}</span>
      <div className="flex items-center gap-2">
        <button disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))} className="h-8 w-8 rounded-lg bg-slate-200 font-black text-slate-900 disabled:opacity-30">
          −
        </button>
        <span className="w-14 text-center font-black text-amber-300">
          {value}
          {suffix}
        </span>
        <button disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, +(value + step).toFixed(2)))} className="h-8 w-8 rounded-lg bg-slate-200 font-black text-slate-900 disabled:opacity-30">
          +
        </button>
      </div>
    </div>
  );
}

export function SettingsPanel({ s, onChange, solo, disabled }: { s: Settings; onChange: (s: Settings) => void; solo?: boolean; disabled?: boolean }) {
  const set = (p: Partial<Settings>) => onChange({ ...s, ...p });
  const maxImp = Math.max(1, Math.floor((s.players - 1) / 2));
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 text-sm font-black uppercase tracking-wider text-cyan-200">Carte</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {MAPS.map((m) => (
            <button
              key={m.id}
              disabled={disabled}
              onClick={() => set({ mapId: m.id })}
              className={`rounded-2xl border-4 p-2 text-left transition ${s.mapId === m.id ? "border-amber-300 bg-white/15" : "border-black/40 bg-black/25 hover:bg-white/10"}`}
            >
              <MapThumb mapId={m.id} />
              <div className="mt-1 text-sm font-black" style={{ color: m.accent }}>
                {m.name}
              </div>
              <div className="text-[11px] leading-tight text-white/70">{m.tagline}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-black uppercase tracking-wider text-cyan-200">Vision</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            disabled={disabled}
            onClick={() => set({ vision: "classic" })}
            className={`rounded-xl border-4 p-3 text-left ${s.vision === "classic" ? "border-amber-300 bg-white/15" : "border-black/40 bg-black/25"}`}
          >
            <div className="font-black">👁️ Classique</div>
            <div className="text-xs text-white/70">Cercle de vision autour de toi, bloqué par les murs. Réglage par défaut.</div>
          </button>
          <button
            disabled={disabled}
            onClick={() => set({ vision: "torch" })}
            className={`rounded-xl border-4 p-3 text-left ${s.vision === "torch" ? "border-amber-300 bg-white/15" : "border-black/40 bg-black/25"}`}
          >
            <div className="font-black">🔦 Lampe torche</div>
            <div className="text-xs text-white/70">Un cône de lumière dans la direction où tu regardes. Beaucoup plus tendu !</div>
          </button>
        </div>
      </div>

      {solo && (
        <div>
          <div className="mb-2 text-sm font-black uppercase tracking-wider text-cyan-200">Mon rôle</div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["random", "🎲 Aléatoire"],
                ["crew", "🧑‍🚀 Équipier"],
                ["impostor", "🔪 Imposteur"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} onClick={() => set({ myRole: v })} className={`rounded-xl border-4 p-2 text-sm font-black ${s.myRole === v ? "border-amber-300 bg-white/15" : "border-black/40 bg-black/25"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Stepper label={solo ? "Joueurs (toi + bots)" : "Joueurs (bots en renfort)"} value={s.players} min={4} max={15} disabled={disabled} onChange={(v) => set({ players: v, impostors: Math.min(s.impostors, Math.max(1, Math.floor((v - 1) / 2))) })} />
        <Stepper label="Imposteurs" value={s.impostors} min={1} max={Math.min(3, maxImp)} disabled={disabled} onChange={(v) => set({ impostors: v })} />
        <Stepper label="Tâches par joueur" value={s.tasks} min={1} max={8} disabled={disabled} onChange={(v) => set({ tasks: v })} />
        <Stepper label="Délai de meurtre" value={s.killCd} min={10} max={60} step={5} suffix="s" disabled={disabled} onChange={(v) => set({ killCd: v })} />
        <Stepper label="Vitesse" value={s.speed} min={0.75} max={1.5} step={0.25} suffix="x" disabled={disabled} onChange={(v) => set({ speed: v })} />
        <Stepper label="Réunions d'urgence" value={s.emergencies} min={0} max={3} disabled={disabled} onChange={(v) => set({ emergencies: v })} />
        <Stepper label="Discussion" value={s.discussion} min={5} max={60} step={5} suffix="s" disabled={disabled} onChange={(v) => set({ discussion: v })} />
        <Stepper label="Vote" value={s.voting} min={10} max={90} step={5} suffix="s" disabled={disabled} onChange={(v) => set({ voting: v })} />
      </div>
    </div>
  );
}

export function SoloSetup({ settings, setSettings, start, back }: { settings: Settings; setSettings: (s: Settings) => void; start: () => void; back: () => void }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Starfield />
      <Planets />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-4 p-4">
        <h2 className="game-title text-4xl md:text-5xl">Partie solo</h2>
        <div className="panel pop max-h-[72vh] w-full overflow-auto p-4">
          <SettingsPanel s={settings} onChange={setSettings} solo />
        </div>
        <div className="flex w-full max-w-md gap-3">
          <button className="btn-chunk !text-center" onClick={back}>
            ◀ Retour
          </button>
          <button className="btn-chunk btn-green !text-center" onClick={start}>
            ▶ Jouer
          </button>
        </div>
      </div>
    </div>
  );
}

interface PublicRoom {
  code: string;
  count: number;
  hostName: string;
  settings: Partial<Settings>;
}

export function OnlineHub({
  profile,
  create,
  join,
  back,
  error,
}: {
  profile: Profile;
  create: (isPublic: boolean) => void;
  join: (code: string) => void;
  back: () => void;
  error: string;
}) {
  const [code, setCode] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [list, setList] = useState<PublicRoom[]>([]);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/rooms");
        const d = (await r.json()) as { rooms: PublicRoom[] };
        if (alive) setList(d.rooms);
      } catch {
        /* ignore */
      }
    };
    void load();
    const iv = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Starfield />
      <Planets />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-4 p-4">
        <h2 className="game-title text-4xl md:text-5xl">En ligne</h2>
        <p className="text-sm text-white/70">Connecté en tant que <b className="text-amber-300">{profile.name || "Joueur"}</b></p>
        {error && <div className="rounded-xl bg-red-600/80 px-4 py-2 font-bold">{error}</div>}
        <div className="grid w-full gap-4 md:grid-cols-2">
          <div className="panel pop space-y-3 p-4">
            <h3 className="text-xl font-black text-emerald-300">Créer un salon</h3>
            <p className="text-sm text-white/70">Tu deviens l&apos;administrateur : tu règles la partie et tu la lances quand tu veux.</p>
            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-5 w-5 accent-emerald-400" />
              Salon public (visible dans la liste)
            </label>
            <button className="btn-chunk btn-green !text-center" onClick={() => create(isPublic)}>
              ＋ Créer
            </button>
            <h3 className="pt-2 text-xl font-black text-cyan-300">Rejoindre avec un code</h3>
            <div className="flex gap-2">
              <input
                value={code}
                maxLength={5}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCDE"
                className="min-w-0 flex-1 rounded-xl border-4 border-black bg-white px-3 py-2 text-center text-2xl font-black uppercase tracking-[0.3em] text-slate-900 outline-none"
              />
              <button disabled={code.length < 4} className="btn-chunk btn-blue !w-auto !text-center" onClick={() => join(code)}>
                Go
              </button>
            </div>
          </div>
          <div className="panel pop p-4">
            <h3 className="mb-2 text-xl font-black text-amber-300">Salons publics</h3>
            <div className="max-h-72 space-y-2 overflow-auto">
              {list.length === 0 && <p className="rounded-xl bg-black/25 p-4 text-center text-sm text-white/60">Aucun salon pour le moment. Crée le premier !</p>}
              {list.map((r) => (
                <button key={r.code} onClick={() => join(r.code)} className="flex w-full items-center justify-between rounded-xl bg-black/30 px-3 py-2 text-left hover:bg-white/15">
                  <span>
                    <span className="block text-lg font-black tracking-widest">{r.code}</span>
                    <span className="text-xs text-white/60">Hôte : {r.hostName}</span>
                  </span>
                  <span className="rounded-full bg-emerald-500 px-3 py-1 text-sm font-black">
                    {r.count}/{r.settings.players ?? 10}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <button className="btn-chunk !w-64 !text-center" onClick={back}>
          ◀ Retour
        </button>
      </div>
    </div>
  );
}
