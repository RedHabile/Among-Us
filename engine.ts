import { CREW } from "./characters";
import { MapDef, TILE, TaskKind, getMap, roomNameAt, tc } from "./maps";
import { BASE_SPEED, clearLine, findFreeNear, findPath, hasLOS, moveEntity } from "./physics";

export type Role = "crew" | "impostor";
export type Phase = "intro" | "playing" | "meeting" | "ejection" | "end";
export type VisionMode = "classic" | "torch";
export type SabKind = "lights" | "reactor";

export interface Settings {
  mapId: string;
  impostors: number;
  players: number;
  vision: VisionMode;
  killCd: number;
  tasks: number;
  speed: number;
  discussion: number;
  voting: number;
  emergencies: number;
  myRole: "random" | "crew" | "impostor";
}

export const DEFAULT_SETTINGS: Settings = {
  mapId: "aurora",
  impostors: 1,
  players: 8,
  vision: "classic",
  killCd: 25,
  tasks: 5,
  speed: 1,
  discussion: 20,
  voting: 30,
  emergencies: 1,
  myRole: "random",
};

export interface TaskInst {
  id: number;
  kind: TaskKind;
  st: number;
  room: string;
  done: boolean;
}

export type Action =
  | { t: "kill" }
  | { t: "report" }
  | { t: "emergency" }
  | { t: "task"; id: number }
  | { t: "sab"; kind: SabKind }
  | { t: "fix"; idx: number }
  | { t: "vote"; target: string }
  | { t: "chat"; text: string }
  | { t: "vent"; op: "enter" | "move" | "exit"; to?: number };

export interface PubPlayer {
  id: string;
  name: string;
  color: number;
  x: number;
  y: number;
  alive: boolean;
  vent: boolean;
  bot: boolean;
}
export interface PubBody {
  id: string;
  x: number;
  y: number;
  color: number;
}
export interface ChatMsg {
  from: string;
  name: string;
  color: number;
  text: string;
  ghost: boolean;
}
export interface PubMeeting {
  stage: "alert" | "discuss" | "vote" | "result";
  t: number;
  dur: number;
  callerId: string;
  bodyId: string | null;
  voted: string[];
  votes: Record<string, string> | null;
  chat: ChatMsg[];
  result: { ejectedId: string | null; tie: boolean } | null;
}
export interface PubEjection {
  id: string | null;
  name: string;
  color: number;
  lines: string[];
}
export interface PubSab {
  kind: SabKind;
  t: number;
  max: number;
  fixed: boolean[];
}
export interface PublicState {
  phase: Phase;
  pt: number;
  players: PubPlayer[];
  bodies: PubBody[];
  taskDone: number;
  taskTotal: number;
  sab: PubSab | null;
  meeting: PubMeeting | null;
  ejection: PubEjection | null;
  winner: Role | null;
  winReason: string;
  roles: Record<string, Role> | null;
  settings: Settings;
  notes: { id: number; text: string }[];
}
export interface MePrivate {
  id: string;
  role: Role;
  alive: boolean;
  tasks: TaskInst[];
  killCd: number;
  sabCd: number;
  emerg: number;
  meetingCd: number;
  vent: number;
  mates: string[];
  tp: { n: number; x: number; y: number };
}
export interface View {
  pub: PublicState;
  me: MePrivate & { x: number; y: number };
}

interface Ai {
  goal: "idle" | "task" | "wander" | "report" | "button" | "fix" | "hunt";
  path: { x: number; y: number }[];
  tx: number;
  ty: number;
  wait: number;
  doing: number;
  dur: number;
  taskId: number;
  think: number;
  sus: Record<string, number>;
  target: string;
  chatAt: number[];
  voteAt: number;
  voted: boolean;
  stuck: number;
  lx: number;
  ly: number;
  fixIdx: number;
}

export interface EPlayer {
  id: string;
  name: string;
  color: number;
  x: number;
  y: number;
  alive: boolean;
  bot: boolean;
  remote: boolean;
  role: Role;
  tasks: TaskInst[];
  killCd: number;
  vent: number;
  emerg: number;
  input: { dx: number; dy: number };
  tp: { n: number; x: number; y: number };
  room: string;
  ai: Ai;
}

export interface RosterEntry {
  id: string;
  name: string;
  color: number;
  bot: boolean;
}

const BOT_NAMES = ["Zorg", "Pixel", "Nova", "Luna", "Kiko", "Tango", "Mochi", "Zéphyr", "Biscotte", "Orion", "Cosmo", "Pepper", "Rocket", "Ziggy", "Milo"];

export function makeRoster(
  humans: { id: string; name: string; color: number }[],
  total: number,
): RosterEntry[] {
  const roster: RosterEntry[] = humans.map((h) => ({ ...h, bot: false }));
  const used = new Set(humans.map((h) => h.color));
  const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
  let i = 0;
  while (roster.length < Math.min(total, CREW.length)) {
    let c = Math.floor(Math.random() * CREW.length);
    while (used.has(c)) c = (c + 1) % CREW.length;
    used.add(c);
    roster.push({ id: `bot${i}`, name: names[i % names.length], color: c, bot: true });
    i++;
  }
  return roster;
}

function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

function newAi(): Ai {
  return {
    goal: "idle",
    path: [],
    tx: 0,
    ty: 0,
    wait: 0,
    doing: 0,
    dur: 0,
    taskId: -1,
    think: Math.random(),
    sus: {},
    target: "",
    chatAt: [],
    voteAt: 0,
    voted: false,
    stuck: 0,
    lx: 0,
    ly: 0,
    fixIdx: 0,
  };
}

export const REACTOR_TIME = 45;

export class Engine {
  map: MapDef;
  settings: Settings;
  players: EPlayer[] = [];
  bodies: { id: string; x: number; y: number; color: number; room: string }[] = [];
  phase: Phase = "intro";
  pt = 0;
  sab: PubSab | null = null;
  sabCd = 20;
  meetingCd = 8;
  meeting: (PubMeeting & { tally?: Record<string, number>; bodyRoom: string; chatSeed: number }) | null = null;
  ejection: PubEjection | null = null;
  winner: Role | null = null;
  winReason = "";
  notes: { id: number; text: string }[] = [];
  noteId = 0;
  humanId: string;

  constructor(settings: Settings, roster: RosterEntry[], humanId: string) {
    this.settings = settings;
    this.map = getMap(settings.mapId);
    this.humanId = humanId;
    const n = roster.length;
    const nImp = Math.max(1, Math.min(settings.impostors, Math.floor((n - 1) / 2) || 1));
    let order = shuffle(roster.map((r) => r.id));
    const human = roster.find((r) => r.id === humanId && !r.bot);
    if (human && settings.myRole === "impostor") order = [humanId, ...order.filter((i) => i !== humanId)];
    if (human && settings.myRole === "crew") order = [...order.filter((i) => i !== humanId), humanId];
    const imps = new Set(order.slice(0, nImp));
    const stations = this.map.stations.map((_, i) => i);
    roster.forEach((r) => {
      const ts = shuffle(stations)
        .slice(0, Math.min(settings.tasks, stations.length))
        .map((st, i): TaskInst => ({ id: i, kind: this.map.stations[st].kind, st, room: this.map.stations[st].room, done: false }));
      const p: EPlayer = {
        id: r.id,
        name: r.name,
        color: r.color,
        x: 0,
        y: 0,
        alive: true,
        bot: r.bot,
        remote: !r.bot && r.id !== humanId,
        role: imps.has(r.id) ? "impostor" : "crew",
        tasks: ts,
        killCd: 12,
        vent: -1,
        emerg: settings.emergencies,
        input: { dx: 0, dy: 0 },
        tp: { n: 0, x: 0, y: 0 },
        room: "",
        ai: newAi(),
      };
      this.players.push(p);
    });
    this.gather();
    this.players.forEach((p) => {
      p.tp = { n: 1, x: p.x, y: p.y };
    });
  }

  // ------------------------------------------------------------ utilitaires
  get speed() {
    return BASE_SPEED * this.settings.speed;
  }
  get(id: string) {
    return this.players.find((p) => p.id === id);
  }
  get buttonPos() {
    return { x: tc(this.map.button.tx), y: tc(this.map.button.ty) };
  }
  note(text: string) {
    this.notes.push({ id: ++this.noteId, text });
    if (this.notes.length > 6) this.notes.shift();
  }
  gather() {
    const b = this.buttonPos;
    const n = this.players.length;
    this.players.forEach((p, i) => {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const r = 62 + (i % 2) * 26;
      const pos = findFreeNear(this.map, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
      p.x = pos.x;
      p.y = pos.y;
      p.vent = -1;
      p.tp = { n: p.tp.n + 1, x: p.x, y: p.y };
      p.ai.path = [];
      p.ai.goal = "idle";
      p.room = roomNameAt(this.map, p.x, p.y);
    });
  }
  taskTotals() {
    let total = 0;
    let done = 0;
    for (const p of this.players)
      if (p.role === "crew") {
        total += p.tasks.length;
        done += p.tasks.filter((t) => t.done).length;
      }
    return { total, done };
  }
  colorName(p: EPlayer) {
    return CREW[p.color % CREW.length].name;
  }

  // ------------------------------------------------------------ actions
  handle(pid: string, a: Action) {
    const p = this.get(pid);
    if (!p) return;
    switch (a.t) {
      case "kill":
        this.kill(p);
        break;
      case "report":
        this.report(p);
        break;
      case "emergency":
        this.emergency(p);
        break;
      case "task":
        this.completeTask(p, a.id);
        break;
      case "sab":
        this.sabotage(p, a.kind);
        break;
      case "fix":
        this.fixPanel(p, a.idx);
        break;
      case "vote":
        this.vote(p, a.target);
        break;
      case "chat":
        this.chat(p, a.text);
        break;
      case "vent":
        this.ventAction(p, a.op, a.to);
        break;
    }
  }

  setInput(id: string, dx: number, dy: number) {
    const p = this.get(id);
    if (p) p.input = { dx, dy };
  }
  setRemote(id: string, x: number, y: number) {
    const p = this.get(id);
    if (!p || !p.remote || this.phase !== "playing" || p.vent >= 0) return;
    p.x = x;
    p.y = y;
    p.room = roomNameAt(this.map, x, y);
  }
  makeBot(id: string) {
    const p = this.get(id);
    if (!p || p.bot) return;
    p.bot = true;
    p.remote = false;
    p.ai = newAi();
    this.note(`${p.name} s'est déconnecté (remplacé par un bot)`);
  }

  kill(k: EPlayer) {
    if (this.phase !== "playing" || !k.alive || k.role !== "impostor" || k.killCd > 0 || k.vent >= 0) return false;
    let best: EPlayer | null = null;
    let bd = 64;
    for (const v of this.players) {
      if (!v.alive || v.role !== "crew" || v.vent >= 0) continue;
      const d = Math.hypot(v.x - k.x, v.y - k.y);
      if (d < bd && hasLOS(this.map, k.x, k.y, v.x, v.y)) {
        bd = d;
        best = v;
      }
    }
    if (!best) return false;
    best.alive = false;
    this.bodies.push({ id: best.id, x: best.x, y: best.y, color: best.color, room: roomNameAt(this.map, best.x, best.y) });
    k.x = best.x;
    k.y = best.y;
    k.tp = { n: k.tp.n + 1, x: k.x, y: k.y };
    k.killCd = this.settings.killCd;
    k.ai.path = [];
    for (const w of this.players) {
      if (w === k || w === best || !w.alive || w.role !== "crew") continue;
      if (Math.hypot(w.x - k.x, w.y - k.y) < 340 && hasLOS(this.map, w.x, w.y, k.x, k.y)) w.ai.sus[k.id] = 3;
    }
    this.checkWin();
    return true;
  }

  report(p: EPlayer) {
    if (this.phase !== "playing" || !p.alive || p.vent >= 0) return;
    const b = this.bodies.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < 115 && hasLOS(this.map, p.x, p.y, b.x, b.y));
    if (!b) return;
    // suspicion : qui était près du corps ?
    for (const o of this.players) {
      if (!o.alive || o === p) continue;
      if (Math.hypot(o.x - b.x, o.y - b.y) < 220) for (const w of this.players) if (w.bot && w !== o) w.ai.sus[o.id] = (w.ai.sus[o.id] ?? 0) + 0.6;
    }
    this.startMeeting(p, b);
  }

  emergency(p: EPlayer) {
    if (this.phase !== "playing" || !p.alive || p.emerg <= 0 || this.meetingCd > 0 || p.vent >= 0) return;
    if (this.sab?.kind === "reactor") return;
    const b = this.buttonPos;
    if (Math.hypot(b.x - p.x, b.y - p.y) > 80) return;
    p.emerg--;
    this.startMeeting(p, null);
  }

  completeTask(p: EPlayer, id: number) {
    const t = p.tasks.find((t) => t.id === id);
    if (!t || t.done) return;
    t.done = true;
    if (p.role === "crew") this.checkWin();
  }

  sabotage(p: EPlayer, kind: SabKind) {
    if (this.phase !== "playing" || !p.alive || p.role !== "impostor" || this.sab || this.sabCd > 0) return;
    this.sab = kind === "reactor" ? { kind, t: REACTOR_TIME, max: REACTOR_TIME, fixed: [false, false] } : { kind, t: 0, max: 0, fixed: [false] };
    this.sabCd = 35;
    this.note(kind === "lights" ? "Les lumières ont été sabotées !" : "Le réacteur surchauffe ! Réparez les deux panneaux !");
  }

  fixPanel(p: EPlayer, idx: number) {
    if (!this.sab || this.phase !== "playing" || !p.alive) return;
    const panel = this.sab.kind === "lights" ? this.map.lights : this.map.reactor[idx];
    if (!panel) return;
    if (Math.hypot(tc(panel.tx) - p.x, tc(panel.ty) - p.y) > 90) return;
    this.sab.fixed[this.sab.kind === "lights" ? 0 : idx] = true;
    if (this.sab.fixed.every(Boolean)) {
      this.note("Sabotage réparé !");
      this.sab = null;
    }
  }

  ventAction(p: EPlayer, op: "enter" | "move" | "exit", to?: number) {
    if (this.phase !== "playing" || !p.alive || p.role !== "impostor") return;
    if (op === "enter") {
      if (p.vent >= 0) return;
      let bi = -1;
      let bd = 60;
      this.map.vents.forEach((v, i) => {
        const d = Math.hypot(tc(v.tx) - p.x, tc(v.ty) - p.y);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      if (bi < 0) return;
      p.vent = bi;
      p.x = tc(this.map.vents[bi].tx);
      p.y = tc(this.map.vents[bi].ty);
    } else if (op === "move") {
      if (p.vent < 0 || to === undefined || !this.map.vents[p.vent].links.includes(to)) return;
      p.vent = to;
      p.x = tc(this.map.vents[to].tx);
      p.y = tc(this.map.vents[to].ty);
    } else {
      if (p.vent < 0) return;
      p.vent = -1;
    }
    p.tp = { n: p.tp.n + 1, x: p.x, y: p.y };
  }

  chat(p: EPlayer, text: string) {
    const m = this.meeting;
    if (!m || (m.stage !== "discuss" && m.stage !== "vote")) return;
    text = String(text).slice(0, 120).trim();
    if (!text) return;
    m.chat.push({ from: p.id, name: p.name, color: p.color, text, ghost: !p.alive });
    if (m.chat.length > 60) m.chat.shift();
    if (!p.bot && p.alive) {
      const nt = norm(text);
      for (const o of this.players) {
        if (o.id === p.id || !o.alive) continue;
        if (nt.includes(norm(CREW[o.color % CREW.length].name)) || nt.includes(norm(o.name))) {
          const sus = /(suspect|imposteur|louche|vu|tue|tué|vote|c'est|mort)/.test(nt) ? 0.7 : 0.1;
          for (const b of this.players) if (b.bot && b.alive && b.role === "crew" && b.id !== o.id) b.ai.sus[o.id] = (b.ai.sus[o.id] ?? 0) + sus;
        }
      }
    }
  }

  vote(p: EPlayer, target: string) {
    const m = this.meeting;
    if (!m || m.stage !== "vote" || !p.alive || m.votes === null) return;
    if (m.votes[p.id]) return;
    if (target !== "skip" && !this.get(target)?.alive) return;
    m.votes[p.id] = target;
    m.voted = Object.keys(m.votes);
    this.checkAllVoted();
  }

  // ------------------------------------------------------------ réunion
  startMeeting(caller: EPlayer, body: { id: string; room: string } | null) {
    this.phase = "meeting";
    this.pt = 0;
    const bodyRoom = body?.room ?? "";
    this.bodies = [];
    if (this.sab?.kind === "lights") this.sab = null;
    this.meeting = {
      stage: "alert",
      t: 0,
      dur: 2.6,
      callerId: caller.id,
      bodyId: body?.id ?? null,
      voted: [],
      votes: {},
      chat: [],
      result: null,
      bodyRoom,
      chatSeed: 0,
    };
    this.gather();
    for (const p of this.players) p.ai.voted = false;
  }

  private botMessage(p: EPlayer): string {
    const m = this.meeting!;
    const others = this.players.filter((o) => o.alive && o.id !== p.id);
    const nm = (o: EPlayer) => CREW[o.color % CREW.length].name;
    if (p.role === "crew") {
      const top = Object.entries(p.ai.sus).sort((a, b) => b[1] - a[1])[0];
      const topP = top ? this.get(top[0]) : undefined;
      if (topP && top[1] >= 3 && topP.alive) return `J'ai VU ${nm(topP)} tuer quelqu'un ! C'est lui l'imposteur !`;
      if (m.bodyId && m.callerId === p.id) return `J'ai trouvé ${CREW[(this.get(m.bodyId)?.color ?? 0) % CREW.length].name} en ${m.bodyRoom}.`;
      if (topP && topP.alive && top[1] >= 0.5) return `${nm(topP)} me paraît très suspect...`;
      return pick([
        `J'étais en ${p.room || "Couloir"}, je n'ai rien vu.`,
        `Je faisais mes tâches (${p.room || "Couloir"}).`,
        "Personne n'a rien vu ? On skip ?",
        m.bodyRoom ? `Qui était vers ${m.bodyRoom} ?` : "Pourquoi cette réunion ?",
        "Restons calmes, on cherche ensemble.",
      ]);
    }
    const crew = others.filter((o) => o.role === "crew");
    const t = crew.length ? pick(crew) : undefined;
    if (t && Math.random() < 0.6) return pick([`Je suis presque sûr que c'est ${nm(t)}.`, `${nm(t)} rôdait bizarrement tout à l'heure...`, `Moi je vote ${nm(t)}, il est louche.`]);
    return pick([`J'étais en ${p.room || "Couloir"} avec mes tâches.`, "Je n'ai rien vu du tout.", "Ce n'est pas moi, je vous le jure !"]);
  }

  private checkAllVoted() {
    const m = this.meeting;
    if (!m || m.stage !== "vote" || !m.votes) return;
    const alive = this.players.filter((p) => p.alive);
    if (alive.every((p) => m.votes![p.id])) this.resolveVotes();
  }

  private resolveVotes() {
    const m = this.meeting!;
    const tally: Record<string, number> = {};
    Object.values(m.votes ?? {}).forEach((v) => (tally[v] = (tally[v] ?? 0) + 1));
    const entries = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    let ejected: string | null = null;
    let tie = false;
    if (entries.length) {
      if (entries.length > 1 && entries[0][1] === entries[1][1]) tie = true;
      else if (entries[0][0] !== "skip") ejected = entries[0][0];
    }
    m.stage = "result";
    m.t = 0;
    m.dur = 6;
    m.result = { ejectedId: ejected, tie };
  }

  private startEjection() {
    const m = this.meeting!;
    const id = m.result?.ejectedId ?? null;
    const p = id ? this.get(id) : undefined;
    const impLeftBefore = this.players.filter((x) => x.alive && x.role === "impostor").length;
    if (p) p.alive = false;
    const impLeft = this.players.filter((x) => x.alive && x.role === "impostor").length;
    const lines: string[] = [];
    if (p) {
      lines.push(`${p.name} a été éjecté(e).`);
      lines.push(p.role === "impostor" ? `${p.name} était un Imposteur.` : `${p.name} n'était pas un Imposteur.`);
      lines.push(impLeft === 1 ? "Il reste 1 Imposteur." : `Il reste ${impLeft} Imposteurs.`);
    } else {
      lines.push(m.result?.tie ? "Égalité : personne n'a été éjecté." : "Personne n'a été éjecté.");
      lines.push(impLeftBefore === 1 ? "Il reste 1 Imposteur." : `Il reste ${impLeftBefore} Imposteurs.`);
    }
    this.ejection = { id: p?.id ?? null, name: p?.name ?? "", color: p?.color ?? 0, lines };
    this.phase = "ejection";
    this.pt = 0;
  }

  private resume() {
    this.ejection = null;
    this.meeting = null;
    this.checkWin();
    if (this.winner) return;
    this.phase = "playing";
    this.pt = 0;
    this.gather();
    for (const p of this.players) p.killCd = Math.max(p.killCd, this.settings.killCd * 0.6);
    this.meetingCd = 6;
    this.sabCd = Math.max(this.sabCd, 15);
  }

  checkWin() {
    if (this.winner) return;
    const imp = this.players.filter((p) => p.alive && p.role === "impostor").length;
    const crew = this.players.filter((p) => p.alive && p.role === "crew").length;
    const { total, done } = this.taskTotals();
    if (imp === 0) this.end("crew", "Tous les imposteurs ont été éliminés.");
    else if (imp >= crew) this.end("impostor", "Les imposteurs sont désormais en supériorité numérique.");
    else if (total > 0 && done >= total) this.end("crew", "Toutes les tâches ont été accomplies.");
  }
  private end(w: Role, reason: string) {
    this.winner = w;
    this.winReason = reason;
    this.phase = "end";
    this.pt = 0;
    this.sab = null;
  }

  // ------------------------------------------------------------ boucle
  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1);
    this.pt += dt;
    if (this.phase === "intro") {
      if (this.pt > 4.2) {
        this.phase = "playing";
        this.pt = 0;
      }
      return;
    }
    if (this.phase === "meeting" && this.meeting) {
      this.updateMeeting(dt);
      return;
    }
    if (this.phase === "ejection") {
      if (this.pt > 7) this.resume();
      return;
    }
    if (this.phase !== "playing") return;

    this.meetingCd = Math.max(0, this.meetingCd - dt);
    this.sabCd = Math.max(0, this.sabCd - dt);
    if (this.sab?.kind === "reactor") {
      this.sab.t -= dt;
      if (this.sab.t <= 0) {
        this.end("impostor", "Le réacteur a explosé !");
        return;
      }
    }
    for (const p of this.players) {
      if (p.role === "impostor" && p.alive) p.killCd = Math.max(0, p.killCd - dt);
      if (p.bot) this.botThink(p, dt);
      if (p.remote) continue;
      if (p.vent < 0) {
        const moved = moveEntity(this.map, p, p.input.dx, p.input.dy, dt, this.speed, !p.alive);
        if (moved) p.room = roomNameAt(this.map, p.x, p.y);
      }
    }
  }

  private updateMeeting(dt: number) {
    const m = this.meeting!;
    m.t += dt;
    if (m.stage === "alert") {
      if (m.t >= m.dur) {
        m.stage = "discuss";
        m.t = 0;
        m.dur = this.settings.discussion;
        for (const p of this.players)
          if (p.bot && p.alive) {
            const n = 1 + (Math.random() < 0.5 ? 1 : 0);
            p.ai.chatAt = Array.from({ length: n }, () => 2 + Math.random() * Math.max(3, m.dur - 5)).sort((a, b) => a - b);
          }
      }
    } else if (m.stage === "discuss") {
      for (const p of this.players)
        if (p.bot && p.alive && p.ai.chatAt.length && m.t >= p.ai.chatAt[0]) {
          p.ai.chatAt.shift();
          this.chat(p, this.botMessage(p));
        }
      if (m.t >= m.dur) {
        m.stage = "vote";
        m.t = 0;
        m.dur = this.settings.voting;
        for (const p of this.players) if (p.bot) p.ai.voteAt = 1.5 + Math.random() * Math.max(2, m.dur * 0.55);
      }
    } else if (m.stage === "vote") {
      for (const p of this.players)
        if (p.bot && p.alive && !p.ai.voted && m.t >= p.ai.voteAt) {
          p.ai.voted = true;
          this.vote(p, this.botVote(p));
          if (this.meeting?.stage !== "vote") return;
        }
      if (m.t >= m.dur) this.resolveVotes();
    } else if (m.stage === "result") {
      if (m.t >= m.dur) this.startEjection();
    }
  }

  private botVote(p: EPlayer): string {
    const alive = this.players.filter((o) => o.alive && o.id !== p.id);
    if (p.role === "crew") {
      const top = alive.sort((a, b) => (p.ai.sus[b.id] ?? 0) - (p.ai.sus[a.id] ?? 0))[0];
      const s = top ? (p.ai.sus[top.id] ?? 0) : 0;
      if (top && s >= 0.9) return top.id;
      if (top && s >= 0.4 && Math.random() < 0.6) return top.id;
      return Math.random() < 0.3 && alive.length ? pick(alive).id : "skip";
    }
    const crew = alive.filter((o) => o.role === "crew");
    if (crew.length && Math.random() < 0.7) {
      const top = crew.sort((a, b) => (p.ai.sus[b.id] ?? 0) - (p.ai.sus[a.id] ?? 0))[0];
      return (p.ai.sus[top.id] ?? 0) > 0.3 ? top.id : pick(crew).id;
    }
    return "skip";
  }

  // ------------------------------------------------------------ IA des bots
  private goTo(p: EPlayer, x: number, y: number) {
    p.ai.path = findPath(this.map, p.x, p.y, x, y);
    p.ai.tx = x;
    p.ai.ty = y;
  }

  private follow(p: EPlayer) {
    const ai = p.ai;
    if (!ai.path.length) {
      p.input = { dx: 0, dy: 0 };
      return;
    }
    while (ai.path.length > 1 && clearLine(this.map, p.x, p.y, ai.path[1].x, ai.path[1].y)) ai.path.shift();
    const t = ai.path[0];
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (d < 5) {
      ai.path.shift();
      p.input = { dx: 0, dy: 0 };
      return;
    }
    p.input = { dx: (t.x - p.x) / d, dy: (t.y - p.y) / d };
  }

  private arrived(p: EPlayer, x: number, y: number, r = 26) {
    return Math.hypot(p.x - x, p.y - y) < r;
  }

  private botThink(p: EPlayer, dt: number) {
    const ai = p.ai;
    ai.think -= dt;
    // détection de blocage
    if (ai.path.length) {
      if (Math.hypot(p.x - ai.lx, p.y - ai.ly) < 2 * dt * 10) ai.stuck += dt;
      else ai.stuck = 0;
      if (ai.stuck > 1.2) {
        ai.stuck = 0;
        this.goTo(p, ai.tx, ai.ty);
      }
    }
    ai.lx = p.x;
    ai.ly = p.y;
    if (p.role === "crew") this.crewBot(p, dt);
    else this.impostorBot(p, dt);
    this.follow(p);
  }

  private nextStation(p: EPlayer) {
    const pending = p.tasks.filter((t) => !t.done);
    if (pending.length) {
      const t = pick(pending);
      const st = this.map.stations[t.st];
      p.ai.goal = "task";
      p.ai.taskId = t.id;
      p.ai.doing = 0;
      p.ai.dur = 2.5 + Math.random() * 4.5;
      this.goTo(p, tc(st.tx), tc(st.ty));
      return true;
    }
    return false;
  }

  private wander(p: EPlayer) {
    const r = pick(this.map.rooms);
    const t = findFreeNear(this.map, tc(r.x + 1 + Math.floor(Math.random() * (r.w - 2))), tc(r.y + 1 + Math.floor(Math.random() * (r.h - 2))));
    p.ai.goal = "wander";
    p.ai.wait = 1.5 + Math.random() * 3;
    this.goTo(p, t.x, t.y);
  }

  private crewBot(p: EPlayer, dt: number) {
    const ai = p.ai;
    if (ai.think <= 0) {
      ai.think = 0.3 + Math.random() * 0.2;
      if (p.alive && ai.goal !== "report" && ai.goal !== "button") {
        const b = this.bodies.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < 300 && hasLOS(this.map, p.x, p.y, b.x, b.y));
        if (b) {
          ai.goal = "report";
          ai.target = b.id;
          this.goTo(p, b.x, b.y);
        } else {
          const killer = Object.entries(ai.sus).find(([, v]) => v >= 3);
          if (killer && p.emerg > 0 && this.meetingCd <= 0 && Math.random() < 0.5 && !this.sab) {
            ai.goal = "button";
            const bp = this.buttonPos;
            this.goTo(p, bp.x, bp.y);
          }
        }
      }
      if (this.sab && p.alive && ai.goal !== "fix" && ai.goal !== "report" && ai.goal !== "button" && Math.random() < 0.5) {
        const panels = this.sab.kind === "lights" ? [this.map.lights] : this.map.reactor;
        const idxs = panels.map((_, i) => i).filter((i) => !this.sab!.fixed[i]);
        if (idxs.length) {
          ai.goal = "fix";
          ai.fixIdx = pick(idxs);
          ai.wait = 0;
          this.goTo(p, tc(panels[ai.fixIdx].tx), tc(panels[ai.fixIdx].ty));
        }
      }
    }
    switch (ai.goal) {
      case "report": {
        const b = this.bodies.find((b) => b.id === ai.target);
        if (!b) ai.goal = "idle";
        else if (this.arrived(p, b.x, b.y, 80)) this.report(p);
        break;
      }
      case "button": {
        const bp = this.buttonPos;
        if (this.arrived(p, bp.x, bp.y, 60)) {
          this.emergency(p);
          ai.goal = "idle";
        }
        break;
      }
      case "fix": {
        if (!this.sab) {
          ai.goal = "idle";
          break;
        }
        const panels = this.sab.kind === "lights" ? [this.map.lights] : this.map.reactor;
        const pn = panels[ai.fixIdx];
        if (pn && this.arrived(p, tc(pn.tx), tc(pn.ty), 40)) {
          ai.wait += dt;
          if (ai.wait > 2.2) {
            this.fixPanel(p, ai.fixIdx);
            ai.goal = "idle";
          }
        }
        break;
      }
      case "task": {
        const t = p.tasks.find((t) => t.id === ai.taskId);
        if (!t || t.done) {
          ai.goal = "idle";
          break;
        }
        const st = this.map.stations[t.st];
        if (this.arrived(p, tc(st.tx), tc(st.ty), 30)) {
          ai.path = [];
          ai.doing += dt;
          if (ai.doing >= ai.dur) {
            this.completeTask(p, t.id);
            ai.goal = "idle";
          }
        }
        break;
      }
      case "wander":
        if (!ai.path.length) {
          ai.wait -= dt;
          if (ai.wait <= 0) ai.goal = "idle";
        }
        break;
      default:
        if (!this.nextStation(p)) this.wander(p);
    }
  }

  private impostorBot(p: EPlayer, dt: number) {
    const ai = p.ai;
    if (!p.alive) {
      if (ai.goal === "idle" || (ai.goal === "wander" && !ai.path.length)) this.wander(p);
      return;
    }
    if (ai.think <= 0) {
      ai.think = 0.3 + Math.random() * 0.2;
      if (p.killCd <= 0) {
        let best: EPlayer | null = null;
        let bd = 420;
        for (const v of this.players) {
          if (!v.alive || v.role !== "crew" || v.vent >= 0) continue;
          const d = Math.hypot(v.x - p.x, v.y - p.y);
          if (d < bd && hasLOS(this.map, p.x, p.y, v.x, v.y)) {
            bd = d;
            best = v;
          }
        }
        if (best) {
          const witnesses = this.players.filter(
            (w) =>
              w.alive &&
              w.role === "crew" &&
              w.id !== best!.id &&
              Math.hypot(w.x - best!.x, w.y - best!.y) < 330 &&
              hasLOS(this.map, w.x, w.y, best!.x, best!.y),
          ).length;
          if (witnesses === 0) {
            if (ai.goal !== "hunt" || ai.target !== best.id || ai.path.length === 0) this.goTo(p, best.x, best.y);
            ai.goal = "hunt";
            ai.target = best.id;
            if (bd < 50) {
              if (this.kill(p)) {
                ai.goal = "idle";
              }
            }
          } else if (ai.goal === "hunt") ai.goal = "idle";
        } else if (ai.goal === "hunt") ai.goal = "idle";
      }
      if (!this.sab && this.sabCd <= 0 && Math.random() < 0.02) this.sabotage(p, Math.random() < 0.5 ? "lights" : "reactor");
      // les imposteurs signalent parfois un corps qu'ils viennent de laisser
      if (this.bodies.length && Math.random() < 0.01) {
        const b = this.bodies.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < 100);
        if (b) this.report(p);
      }
    }
    if (ai.goal === "hunt") {
      const v = this.get(ai.target);
      if (v && v.alive && Math.hypot(v.x - p.x, v.y - p.y) < 48 && ai.think > 0.28) this.kill(p);
      if (v && v.alive && ai.think > 0.27) this.goTo(p, v.x, v.y);
      return;
    }
    if (ai.goal === "task") {
      const t = p.tasks.find((t) => t.id === ai.taskId);
      if (!t || t.done) ai.goal = "idle";
      else {
        const st = this.map.stations[t.st];
        if (this.arrived(p, tc(st.tx), tc(st.ty), 30)) {
          ai.path = [];
          ai.doing += dt;
          if (ai.doing >= ai.dur) {
            t.done = true;
            ai.goal = "idle";
          }
        }
      }
    } else if (ai.goal === "wander") {
      if (!ai.path.length) {
        ai.wait -= dt;
        if (ai.wait <= 0) ai.goal = "idle";
      }
    } else if (!this.nextStation(p)) this.wander(p);
  }

  // ------------------------------------------------------------ vues
  pub(): PublicState {
    const { total, done } = this.taskTotals();
    const m = this.meeting;
    return {
      phase: this.phase,
      pt: this.pt,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        x: p.x,
        y: p.y,
        alive: p.alive,
        vent: p.vent >= 0,
        bot: p.bot,
      })),
      bodies: this.bodies.map((b) => ({ id: b.id, x: b.x, y: b.y, color: b.color })),
      taskDone: done,
      taskTotal: total,
      sab: this.sab,
      meeting: m
        ? {
            stage: m.stage,
            t: m.t,
            dur: m.dur,
            callerId: m.callerId,
            bodyId: m.bodyId,
            voted: m.voted,
            votes: m.stage === "result" ? m.votes : null,
            chat: m.chat,
            result: m.result,
          }
        : null,
      ejection: this.ejection,
      winner: this.winner,
      winReason: this.winReason,
      roles: this.phase === "end" ? Object.fromEntries(this.players.map((p) => [p.id, p.role])) : null,
      settings: this.settings,
      notes: this.notes,
    };
  }

  priv(id: string): MePrivate {
    const p = this.get(id)!;
    return {
      id: p.id,
      role: p.role,
      alive: p.alive,
      tasks: p.tasks,
      killCd: p.killCd,
      sabCd: this.sabCd,
      emerg: p.emerg,
      meetingCd: this.meetingCd,
      vent: p.vent,
      mates: p.role === "impostor" ? this.players.filter((o) => o.role === "impostor" && o.id !== p.id).map((o) => o.id) : [],
      tp: p.tp,
    };
  }

  view(id: string): View {
    const p = this.get(id)!;
    return { pub: this.pub(), me: { ...this.priv(id), x: p.x, y: p.y } };
  }
}

export { TILE };
