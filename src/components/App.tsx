"use client";

import { useCallback, useEffect, useState } from "react";
import { Controller, createClient, createOnlineHost, createSolo } from "@/game/controllers";
import { DEFAULT_SETTINGS, Settings } from "@/game/engine";
import { GameScreen } from "./GameScreen";
import { Lobby, RoomInfo } from "./Lobby";
import { Customize, HowTo, MainMenu, Profile } from "./Menu";
import { OnlineHub, SoloSetup } from "./Setup";

type Screen = "menu" | "solo" | "online" | "custom" | "howto" | "lobby" | "game";

function loadProfile(): Profile {
  let id = sessionStorage.getItem("st_id");
  if (!id) {
    id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    sessionStorage.setItem("st_id", id);
  }
  let name = localStorage.getItem("st_name") ?? "";
  if (!name) name = "Joueur" + Math.floor(Math.random() * 90 + 10);
  const color = Number(localStorage.getItem("st_color") ?? Math.floor(Math.random() * 15)) || 0;
  return { id, name, color };
}

export function App() {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [screen, setScreen] = useState<Screen>("menu");
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [roomCode, setRoomCode] = useState<string>("");
  const [ctl, setCtl] = useState<Controller | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"solo" | "online">("solo");

  useEffect(() => {
    setProfileState(loadProfile());
    try {
      const s = localStorage.getItem("st_settings");
      if (s) setSettingsState({ ...DEFAULT_SETTINGS, ...(JSON.parse(s) as Partial<Settings>) });
    } catch {
      /* ignore */
    }
  }, []);

  const setProfile = (p: Profile) => {
    setProfileState(p);
    localStorage.setItem("st_name", p.name);
    localStorage.setItem("st_color", String(p.color));
  };
  const setSettings = (s: Settings) => {
    setSettingsState(s);
    localStorage.setItem("st_settings", JSON.stringify(s));
  };

  const cleanName = (p: Profile) => ({ ...p, name: p.name.trim() || "Joueur" });

  const startSolo = useCallback(() => {
    if (!profile) return;
    const p = cleanName(profile);
    setMode("solo");
    setCtl(createSolo(settings, p.name, p.color));
    setGameKey((k) => k + 1);
    setScreen("game");
  }, [profile, settings]);

  const api = useCallback(async (code: string, body: Record<string, unknown>) => {
    const r = await fetch(`/api/rooms/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r;
  }, []);

  const createRoom = async (isPublic: boolean) => {
    if (!profile) return;
    const p = cleanName(profile);
    setError("");
    const r = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId: p.id, name: p.name, color: p.color, isPublic, settings: { ...settings, players: Math.max(settings.players, 6), myRole: "random" } }),
    });
    if (!r.ok) {
      setError("Impossible de créer le salon.");
      return;
    }
    const d = (await r.json()) as { code: string };
    setRoomCode(d.code);
    setScreen("lobby");
  };

  const joinRoom = async (code: string) => {
    if (!profile) return;
    const p = cleanName(profile);
    setError("");
    const r = await api(code.toUpperCase(), { action: "join", playerId: p.id, name: p.name, color: p.color });
    if (r.status === 404) return setError("Salon introuvable.");
    if (r.status === 409) {
      const d = (await r.json()) as { error: string };
      return setError(d.error === "full" ? "Ce salon est plein." : "La partie a déjà commencé.");
    }
    if (!r.ok) return setError("Erreur de connexion.");
    setRoomCode(code.toUpperCase());
    setScreen("lobby");
  };

  const leaveRoom = useCallback(async () => {
    if (profile && roomCode) {
      try {
        await api(roomCode, { action: "leave", playerId: profile.id });
      } catch {
        /* ignore */
      }
    }
    setRoomCode("");
    setScreen("online");
  }, [api, profile, roomCode]);

  const onStartHost = useCallback(
    (info: RoomInfo) => {
      if (!profile) return;
      setMode("online");
      setCtl(createOnlineHost(info.code, info.settings, info.players, profile.id));
      setGameKey((k) => k + 1);
      setScreen("game");
    },
    [profile],
  );
  const onStartClient = useCallback(
    (info: RoomInfo) => {
      if (!profile) return;
      setMode("online");
      setCtl(createClient(info.code, info.settings, profile.id));
      setGameKey((k) => k + 1);
      setScreen("game");
    },
    [profile],
  );

  if (!profile) return <div className="min-h-screen bg-[#05060f]" />;

  if (screen === "game" && ctl) {
    const isHost = ctl.isHost;
    return (
      <GameScreen
        key={gameKey}
        controller={ctl}
        replayLabel={mode === "solo" ? "Rejouer" : "Retour au salon"}
        onReplay={
          mode === "solo"
            ? startSolo
            : isHost
              ? async () => {
                  await api(roomCode, { action: "reset", playerId: profile.id });
                  setScreen("lobby");
                }
              : undefined
        }
        onExit={async (to) => {
          if (mode === "online") {
            if (to === "lobby") {
              setScreen("lobby");
              return;
            }
            try {
              if (isHost) await api(roomCode, { action: "reset", playerId: profile.id });
              await api(roomCode, { action: "leave", playerId: profile.id });
            } catch {
              /* ignore */
            }
            setRoomCode("");
          }
          setCtl(null);
          setScreen("menu");
        }}
      />
    );
  }
  if (screen === "lobby" && roomCode)
    return <Lobby key={roomCode + gameKey} code={roomCode} profile={cleanName(profile)} onLeave={leaveRoom} onStartHost={onStartHost} onStartClient={onStartClient} />;
  if (screen === "solo") return <SoloSetup settings={settings} setSettings={setSettings} start={startSolo} back={() => setScreen("menu")} />;
  if (screen === "online") return <OnlineHub profile={profile} create={createRoom} join={joinRoom} back={() => setScreen("menu")} error={error} />;
  if (screen === "custom") return <Customize profile={profile} setProfile={setProfile} back={() => setScreen("menu")} />;
  if (screen === "howto") return <HowTo back={() => setScreen("menu")} />;
  return <MainMenu profile={profile} setProfile={setProfile} go={(s) => setScreen(s)} />;
}
