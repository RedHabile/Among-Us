"use client";

import { useEffect, useRef, useState } from "react";
import { Action, View } from "@/game/engine";
import { CREW } from "@/game/characters";
import { CrewIcon } from "./CrewIcon";
import { sfx } from "@/game/sfx";

export function Meeting({ view, act }: { view: View; act: (a: Action) => void }) {
  const { pub, me } = view;
  const m = pub.meeting!;
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState("");
  const chatRef = useRef<HTMLDivElement>(null);
  const caller = pub.players.find((p) => p.id === m.callerId);
  const isBody = !!m.bodyId;
  const iVoted = m.voted.includes(me.id);
  const chat = m.chat.filter((c) => !c.ghost || !me.alive);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: 99999 });
  }, [chat.length]);
  useEffect(() => {
    if (m.stage === "alert") (isBody ? sfx.alarm : sfx.meeting)();
  }, [m.stage, isBody]);

  if (m.stage === "alert") {
    return (
      <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-red-950/90">
        <div className="animate-pulse text-center">
          <div className="text-6xl font-black uppercase tracking-widest text-red-400 drop-shadow-[0_4px_0_#000] md:text-8xl">{isBody ? "Corps découvert" : "Réunion d'urgence"}</div>
          <div className="mt-6 flex items-center justify-center gap-3 text-2xl font-bold text-white">
            {caller && <CrewIcon color={caller.color} size={70} />}
            <span>{isBody ? "signalé par" : "convoquée par"} {caller?.name}</span>
          </div>
        </div>
      </div>
    );
  }

  const remaining = Math.max(0, Math.ceil(m.dur - m.t));
  const stageLabel = m.stage === "discuss" ? "Discussion" : m.stage === "vote" ? "Votez !" : "Résultats";
  const canVote = m.stage === "vote" && me.alive && !iVoted;
  const votesOn = (id: string) => (m.votes ? Object.entries(m.votes).filter(([, t]) => t === id).map(([v]) => v) : []);
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    act({ t: "chat", text: v });
    setText("");
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm md:p-6">
      <div className="flex h-full max-h-[720px] w-full max-w-5xl flex-col rounded-3xl border-4 border-slate-900 bg-gradient-to-b from-sky-900 to-slate-900 p-3 shadow-[0_0_0_4px_#5b83b8,0_30px_80px_rgba(0,0,0,0.7)] md:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-black uppercase tracking-wide text-white md:text-3xl">{stageLabel}</h2>
          <div className="flex items-center gap-3 text-white">
            <span className="rounded-full bg-black/40 px-3 py-1 text-sm">{m.stage === "result" ? "…" : `${remaining}s`}</span>
            {!me.alive && <span className="rounded-full bg-slate-500/60 px-3 py-1 text-sm">👻 Fantôme : tu ne peux pas voter</span>}
          </div>
        </div>
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-black/40">
          <div className={`h-full ${m.stage === "vote" ? "bg-amber-400" : "bg-cyan-400"}`} style={{ width: `${Math.min(100, (m.t / m.dur) * 100)}%` }} />
        </div>
        <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[1.1fr_1fr]">
          <div className="flex min-h-0 flex-col">
            <div className="grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-auto pr-1">
              {pub.players.map((p) => {
                const voters = votesOn(p.id);
                const ejected = m.result?.ejectedId === p.id;
                return (
                  <button
                    key={p.id}
                    disabled={!canVote || !p.alive}
                    onClick={() => {
                      setSel(p.id);
                      sfx.click();
                    }}
                    className={`relative flex items-center gap-2 rounded-2xl border-2 px-2 py-1.5 text-left transition ${
                      sel === p.id ? "border-amber-300 bg-amber-200/20" : "border-black/40 bg-slate-100/90"
                    } ${!p.alive ? "opacity-45 grayscale" : ""} ${ejected ? "ring-4 ring-red-500" : ""}`}
                  >
                    <CrewIcon color={p.color} size={38} dead={!p.alive} animate={false} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black text-slate-900">
                        {p.name}
                        {p.id === me.id ? " (toi)" : ""}
                      </span>
                      <span className="block text-[10px] font-bold uppercase text-slate-500">{CREW[p.color % CREW.length].name}</span>
                    </span>
                    {m.voted.includes(p.id) && m.stage !== "result" && <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-white">A VOTÉ</span>}
                    {me.mates.includes(p.id) && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white">COMPLICE</span>}
                    {m.stage === "result" && (
                      <span className="flex max-w-[45%] flex-wrap justify-end gap-0.5">
                        {voters.map((v) => {
                          const vp = pub.players.find((q) => q.id === v);
                          return <span key={v} className="h-3.5 w-3.5 rounded-full border border-black" style={{ background: CREW[(vp?.color ?? 0) % CREW.length].body }} />;
                        })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-2">
              {canVote ? (
                <>
                  <button
                    disabled={!sel}
                    onClick={() => {
                      if (sel) {
                        act({ t: "vote", target: sel });
                        sfx.vote();
                        setSel(null);
                      }
                    }}
                    className="rounded-xl bg-emerald-500 px-4 py-2 font-black text-white shadow disabled:opacity-40"
                  >
                    ✔ Voter
                  </button>
                  <button
                    onClick={() => {
                      act({ t: "vote", target: "skip" });
                      sfx.vote();
                    }}
                    className="rounded-xl bg-slate-300 px-4 py-2 font-black text-slate-800 shadow"
                  >
                    Passer
                  </button>
                </>
              ) : m.stage === "vote" ? (
                <span className="text-sm text-white/80">{iVoted ? "Vote enregistré, en attente des autres…" : "Les fantômes ne votent pas."}</span>
              ) : m.stage === "discuss" ? (
                <span className="text-sm text-white/80">Discute : le vote s&apos;ouvrira dans {remaining}s.</span>
              ) : (
                <span className="text-sm font-bold text-white">
                  {m.result?.ejectedId ? `${pub.players.find((p) => p.id === m.result?.ejectedId)?.name} est éjecté(e)…` : m.result?.tie ? "Égalité !" : "Aucun éjecté."}
                  {m.votes && Object.values(m.votes).includes("skip") ? ` (${Object.values(m.votes).filter((v) => v === "skip").length} abstention(s))` : ""}
                </span>
              )}
            </div>
          </div>
          <div className="flex min-h-0 flex-col rounded-2xl bg-black/35 p-2">
            <div ref={chatRef} className="min-h-0 flex-1 space-y-1.5 overflow-auto pr-1">
              {chat.length === 0 && <p className="p-2 text-sm text-white/50">Personne n&apos;a encore parlé…</p>}
              {chat.map((c, i) => (
                <div key={i} className="flex items-start gap-2 rounded-xl bg-white/90 px-2 py-1 text-sm text-slate-900">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full border border-black" style={{ background: CREW[c.color % CREW.length].body }} />
                  <span>
                    <b>{c.name}</b>
                    {c.ghost ? " 👻" : ""} : {c.text}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={text}
                disabled={m.stage === "result"}
                maxLength={120}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") submit();
                }}
                placeholder="Accuse quelqu'un (ex : « Rouge est louche »)"
                className="min-w-0 flex-1 rounded-xl border-2 border-slate-700 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-cyan-400"
              />
              <button onClick={submit} className="rounded-xl bg-cyan-500 px-3 font-black text-white">
                ➤
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
