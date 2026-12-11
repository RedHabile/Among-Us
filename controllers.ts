import { Action, Engine, MePrivate, PublicState, RosterEntry, Settings, View, makeRoster } from "./engine";
import { MapDef, getMap } from "./maps";
import { BASE_SPEED, moveEntity } from "./physics";

export interface Controller {
  map: MapDef;
  myId: string;
  online: boolean;
  isHost: boolean;
  closed: string | null;
  update(dt: number, input: { dx: number; dy: number }): void;
  view(): View | null;
  act(a: Action): void;
  dispose(): void;
}

export function createSolo(settings: Settings, name: string, color: number): Controller {
  const roster = makeRoster([{ id: "me", name, color }], settings.players);
  const engine = new Engine(settings, roster, "me");
  return new HostController(engine, "me", null);
}

export function createOnlineHost(
  code: string,
  settings: Settings,
  humans: { id: string; name: string; color: number }[],
  myId: string,
): Controller {
  const roster: RosterEntry[] = makeRoster(humans, Math.max(settings.players, humans.length));
  const engine = new Engine({ ...settings, myRole: "random" }, roster, myId);
  return new HostController(engine, myId, code);
}

export function createClient(code: string, settings: Settings, myId: string): Controller {
  return new ClientController(code, settings, myId);
}

class HostController implements Controller {
  map: MapDef;
  online: boolean;
  isHost = true;
  closed: string | null = null;
  private acc = 0;
  private inflight = false;
  private lastView: View | null = null;

  constructor(
    private engine: Engine,
    public myId: string,
    private code: string | null,
  ) {
    this.map = engine.map;
    this.online = code !== null;
  }

  update(dt: number, input: { dx: number; dy: number }) {
    this.engine.setInput(this.myId, input.dx, input.dy);
    this.engine.update(dt);
    this.lastView = this.engine.view(this.myId);
    if (this.code) {
      this.acc += dt;
      if (this.acc >= 0.1) {
        this.acc = 0;
        void this.sync();
      }
    }
  }

  private async sync() {
    if (this.inflight || !this.code) return;
    this.inflight = true;
    try {
      const e = this.engine;
      const privates: Record<string, MePrivate> = {};
      for (const p of e.players) if (!p.bot && p.id !== this.myId) privates[p.id] = e.priv(p.id);
      const me = e.get(this.myId)!;
      const res = await fetch(`/api/rooms/${this.code}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: this.myId, pos: { x: me.x, y: me.y }, snapshot: e.pub(), privates }),
      });
      if (!res.ok) return;
      const d = (await res.json()) as {
        events: (Action & { pid: string })[];
        players: { id: string; x: number; y: number; age: number }[];
      };
      for (const ev of d.events) e.handle(ev.pid, ev);
      const present = new Set<string>();
      for (const pl of d.players) {
        present.add(pl.id);
        if (pl.id === this.myId) continue;
        if (pl.age > 8) e.makeBot(pl.id);
        else e.setRemote(pl.id, pl.x, pl.y);
      }
      for (const p of e.players) if (p.remote && !present.has(p.id)) e.makeBot(p.id);
    } catch {
      /* réseau instable : on réessaie au prochain tick */
    } finally {
      this.inflight = false;
    }
  }

  view() {
    return this.lastView ?? this.engine.view(this.myId);
  }
  act(a: Action) {
    this.engine.handle(this.myId, a);
  }
  dispose() {
    /* rien */
  }
}

class ClientController implements Controller {
  map: MapDef;
  online = true;
  isHost = false;
  closed: string | null = null;
  private pos = { x: 0, y: 0 };
  private tpN = -1;
  private pub: PublicState | null = null;
  private me: MePrivate | null = null;
  private outbox: Action[] = [];
  private done = new Set<number>();
  private acc = 0;
  private inflight = false;
  private disposed = false;
  private speed: number;

  constructor(
    private code: string,
    settings: Settings,
    public myId: string,
  ) {
    this.map = getMap(settings.mapId);
    this.speed = BASE_SPEED * settings.speed;
  }

  update(dt: number, input: { dx: number; dy: number }) {
    if (this.pub && this.me) {
      if (this.me.tp.n !== this.tpN) {
        this.tpN = this.me.tp.n;
        this.pos = { x: this.me.tp.x, y: this.me.tp.y };
      }
      if (this.pub.phase === "playing" && this.me.vent < 0) {
        moveEntity(this.map, this.pos, input.dx, input.dy, dt, this.speed, !this.me.alive);
      }
    }
    this.acc += dt;
    if (this.acc >= 0.1) {
      this.acc = 0;
      void this.sync();
    }
  }

  private async sync() {
    if (this.inflight || this.disposed) return;
    this.inflight = true;
    const events = this.outbox.splice(0);
    try {
      const res = await fetch(`/api/rooms/${this.code}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: this.myId, pos: { x: this.pos.x, y: this.pos.y }, events }),
      });
      if (res.status === 404) {
        this.closed = "Le salon n'existe plus.";
        return;
      }
      if (!res.ok) {
        this.outbox.unshift(...events);
        return;
      }
      const d = (await res.json()) as { status: string; hostAge: number; pub: PublicState | null; me: MePrivate | null };
      if (d.status === "lobby") {
        this.closed = "lobby";
        return;
      }
      if (d.pub && d.hostAge > 20) {
        this.closed = "L'hôte a quitté la partie.";
        return;
      }
      if (d.pub && d.me) {
        this.pub = d.pub;
        this.me = d.me;
      }
    } catch {
      this.outbox.unshift(...events);
    } finally {
      this.inflight = false;
    }
  }

  view(): View | null {
    if (!this.pub || !this.me) return null;
    return {
      pub: this.pub,
      me: { ...this.me, tasks: this.me.tasks.map((t) => ({ ...t, done: t.done || this.done.has(t.id) })), x: this.pos.x, y: this.pos.y },
    };
  }

  act(a: Action) {
    if (a.t === "task") this.done.add(a.id);
    this.outbox.push(a);
  }
  dispose() {
    this.disposed = true;
  }
}
