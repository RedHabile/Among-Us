import { CREW, drawBody, drawCrew } from "./characters";
import { View } from "./engine";
import { Decor, MapDef, TILE, TaskKind, Theme, tc } from "./maps";
import { hasLOS, visPoly } from "./physics";

const FLOOR: Record<Theme | "hall", [string, string]> = {
  steel: ["#5b6478", "#525a6d"],
  blue: ["#3d5a8c", "#365182"],
  green: ["#3f7a62", "#386f58"],
  warm: ["#8a6a50", "#7f6049"],
  ice: ["#8fb8cf", "#84adc5"],
  purple: ["#6a4f9a", "#604790"],
  dark: ["#464a58", "#3f4350"],
  lab: ["#5f8a8f", "#578186"],
  hall: ["#6f7587", "#676d7f"],
};

const ICON: Record<TaskKind, string> = {
  wires: "🔌",
  card: "💳",
  code: "🔢",
  memory: "🧠",
  asteroids: "☄️",
  shields: "🛡️",
  calibrate: "🎛️",
  fuel: "⛽",
  download: "💾",
  lever: "🕹️",
  scan: "🩺",
  align: "🎯",
};
export const TASK_ICON = ICON;

const caches = new Map<string, HTMLCanvasElement>();

function drawDecor(c: CanvasRenderingContext2D, d: Decor) {
  const x = d.x * TILE;
  const y = d.y * TILE;
  const w = d.w * TILE;
  const h = d.h * TILE;
  c.save();
  c.lineJoin = "round";
  c.fillStyle = "rgba(0,0,0,0.3)";
  c.beginPath();
  c.roundRect(x + 3, y + 8, w, h, 6);
  c.fill();
  switch (d.kind) {
    case "table": {
      c.fillStyle = "#5a432e";
      c.beginPath();
      c.roundRect(x + 2, y + 8, w - 4, h - 6, 7);
      c.fill();
      const g = c.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, "#c49a6a");
      g.addColorStop(1, "#a07b50");
      c.fillStyle = g;
      c.strokeStyle = "#3a2a1b";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 2, y + 2, w - 4, h - 8, 8);
      c.fill();
      c.stroke();
      c.fillStyle = "rgba(255,255,255,0.15)";
      c.fillRect(x + 8, y + 7, w - 16, 3);
      c.fillStyle = "#e9eef5";
      c.beginPath();
      c.arc(x + w * 0.3, y + h * 0.4, 4, 0, 7);
      c.arc(x + w * 0.7, y + h * 0.45, 4, 0, 7);
      c.fill();
      break;
    }
    case "console": {
      c.fillStyle = "#222a3f";
      c.strokeStyle = "#0e1220";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 2, y + 6, w - 4, h - 6, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "#2f3a57";
      c.beginPath();
      c.roundRect(x + 2, y + 2, w - 4, h - 10, 6);
      c.fill();
      c.stroke();
      for (let i = 0; i < Math.floor(w / 28); i++) {
        c.fillStyle = i % 3 === 0 ? "#7cf2c6" : i % 3 === 1 ? "#6fb7ff" : "#ffd36b";
        c.fillRect(x + 10 + i * 28, y + 8, 20, 10);
        c.fillStyle = "rgba(255,255,255,0.35)";
        c.fillRect(x + 10 + i * 28, y + 8, 20, 3);
      }
      break;
    }
    case "engine": {
      const g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#39414f");
      g.addColorStop(0.35, "#a7b0c2");
      g.addColorStop(1, "#2a303c");
      c.fillStyle = g;
      c.strokeStyle = "#10131b";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 3, y + 3, w - 6, h - 6, 10);
      c.fill();
      c.stroke();
      c.fillStyle = "#ff9a3d";
      c.shadowColor = "#ff7a00";
      c.shadowBlur = 12;
      c.beginPath();
      c.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.2, 0, 7);
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = "rgba(0,0,0,0.5)";
      for (let i = 1; i < d.h * 2; i++) {
        c.beginPath();
        c.moveTo(x + 4, y + i * 16);
        c.lineTo(x + w - 4, y + i * 16);
        c.stroke();
      }
      break;
    }
    case "crate": {
      c.fillStyle = "#6d5b3d";
      c.strokeStyle = "#2c2316";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 2, y + 6, w - 4, h - 6, 4);
      c.fill();
      c.stroke();
      c.fillStyle = "#a28a5e";
      c.beginPath();
      c.roundRect(x + 2, y + 2, w - 4, h - 10, 4);
      c.fill();
      c.stroke();
      c.strokeStyle = "#4a3b24";
      c.beginPath();
      c.moveTo(x + 6, y + 6);
      c.lineTo(x + w - 6, y + h - 12);
      c.moveTo(x + w - 6, y + 6);
      c.lineTo(x + 6, y + h - 12);
      c.stroke();
      break;
    }
    case "bed": {
      c.fillStyle = "#e6ecf4";
      c.strokeStyle = "#18202e";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 3, y + 3, w - 6, h - 6, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "#6fb7ff";
      c.beginPath();
      c.roundRect(x + 3, y + h * 0.4, w - 6, h * 0.6 - 3, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "#fff";
      c.beginPath();
      c.roundRect(x + 8, y + 8, w - 16, 14, 5);
      c.fill();
      break;
    }
    case "planter": {
      c.fillStyle = "#4a3426";
      c.strokeStyle = "#1c120b";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 2, y + 4, w - 4, h - 4, 6);
      c.fill();
      c.stroke();
      for (let i = 0; i < d.w * d.h * 2; i++) {
        const px = x + 10 + ((i * 37) % (w - 20));
        const py = y + 12 + ((i * 53) % (h - 24));
        c.fillStyle = i % 2 ? "#3fbf5c" : "#2a9a49";
        c.beginPath();
        c.arc(px, py, 7, 0, 7);
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.25)";
        c.beginPath();
        c.arc(px - 2, py - 3, 2.5, 0, 7);
        c.fill();
      }
      break;
    }
    case "pillar": {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.min(w, h) / 2 - 2;
      c.fillStyle = "#2b3242";
      c.strokeStyle = "#0d1018";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy + 4, r, 0, 7);
      c.fill();
      c.stroke();
      const g = c.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, r);
      g.addColorStop(0, "#c9f3ff");
      g.addColorStop(0.5, "#5ac8fa");
      g.addColorStop(1, "#27506e");
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy - 2, r - 3, 0, 7);
      c.fill();
      c.stroke();
      break;
    }
  }
  c.restore();
}

export function getMapCanvas(map: MapDef): HTMLCanvasElement {
  const hit = caches.get(map.id);
  if (hit) return hit;
  const W = map.w * TILE;
  const H = map.h * TILE;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#04050d";
  c.fillRect(0, 0, W, H);
  // étoiles
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`;
    c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  const floorAt = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.grid[ty * map.w + tx] !== 0;

  // sol
  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      if (!floorAt(tx, ty)) continue;
      const ri = map.roomGrid[ty * map.w + tx];
      const pal = ri >= 0 ? FLOOR[map.rooms[ri].theme] : FLOOR.hall;
      c.fillStyle = pal[(tx + ty) % 2];
      c.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      c.strokeStyle = "rgba(0,0,0,0.16)";
      c.lineWidth = 1;
      c.strokeRect(tx * TILE + 0.5, ty * TILE + 0.5, TILE - 1, TILE - 1);
      c.fillStyle = "rgba(255,255,255,0.05)";
      c.fillRect(tx * TILE + 2, ty * TILE + 2, TILE - 4, 2);
      if (ri < 0 && (tx + ty) % 4 === 0) {
        c.fillStyle = "rgba(255,210,80,0.22)";
        c.fillRect(tx * TILE + 13, ty * TILE + 13, 6, 6);
      }
    }
  // noms des salles
  c.textAlign = "center";
  c.textBaseline = "middle";
  map.rooms.forEach((r) => {
    c.font = "900 26px Trebuchet MS, Arial Rounded MT Bold, sans-serif";
    c.fillStyle = "rgba(255,255,255,0.13)";
    c.fillText(r.name.toUpperCase(), (r.x + r.w / 2) * TILE, (r.y + r.h / 2 + (r.h > 9 ? 3.4 : 0.6)) * TILE);
  });

  // murs
  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      if (floorAt(tx, ty)) continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (floorAt(tx + dx, ty + dy)) near = true;
      if (!near) continue;
      const x = tx * TILE;
      const y = ty * TILE;
      if (floorAt(tx, ty + 1)) {
        const g = c.createLinearGradient(0, y, 0, y + TILE);
        g.addColorStop(0, "#5a6690");
        g.addColorStop(1, "#2e3658");
        c.fillStyle = g;
        c.fillRect(x, y, TILE, TILE);
        c.fillStyle = "rgba(255,255,255,0.2)";
        c.fillRect(x, y, TILE, 3);
        c.fillStyle = "rgba(0,0,0,0.35)";
        c.fillRect(x, y + TILE - 5, TILE, 5);
        c.strokeStyle = "rgba(0,0,0,0.3)";
        c.beginPath();
        c.moveTo(x + 0.5, y);
        c.lineTo(x + 0.5, y + TILE);
        c.stroke();
        c.fillStyle = "rgba(210,220,255,0.5)";
        c.fillRect(x + 4, y + 12, 2, 2);
        c.fillRect(x + TILE - 6, y + 12, 2, 2);
      } else {
        c.fillStyle = "#171d33";
        c.fillRect(x, y, TILE, TILE);
        c.fillStyle = "#222a48";
        c.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        if (floorAt(tx, ty - 1)) {
          c.fillStyle = "#3c4670";
          c.fillRect(x, y, TILE, 4);
        }
      }
    }
  // écrans muraux dans les salles
  map.rooms.forEach((r) => {
    for (let tx = r.x + 1; tx < r.x + r.w - 1; tx += 3) {
      if (floorAt(tx, r.y - 1) || floorAt(tx + 1, r.y - 1)) continue;
      const x = tx * TILE + 4;
      const y = (r.y - 1) * TILE + 7;
      c.fillStyle = "#0b1020";
      c.beginPath();
      c.roundRect(x, y, 48, 14, 3);
      c.fill();
      c.fillStyle = ["#59f0c0", "#6fb7ff", "#ffd36b"][tx % 3];
      c.fillRect(x + 4, y + 3, 10 + ((tx * 7) % 20), 3);
      c.fillRect(x + 4, y + 8, 20 + ((tx * 5) % 16), 3);
    }
  });
  // décors
  map.decor.forEach((d) => drawDecor(c, d));
  // conduits
  map.vents.forEach((v) => {
    const x = tc(v.tx);
    const y = tc(v.ty);
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.beginPath();
    c.ellipse(x, y + 4, 17, 9, 0, 0, 7);
    c.fill();
    c.fillStyle = "#30364a";
    c.strokeStyle = "#0b0e18";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - 15, y - 11, 30, 22, 4);
    c.fill();
    c.stroke();
    c.strokeStyle = "#8f99b5";
    c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(x - 11, y + i * 4);
      c.lineTo(x + 11, y + i * 4);
      c.stroke();
    }
  });
  // stations de tâches
  map.stations.forEach((s) => {
    const x = tc(s.tx);
    const y = tc(s.ty);
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.beginPath();
    c.ellipse(x, y + 12, 14, 5, 0, 0, 7);
    c.fill();
    c.fillStyle = "#1b2236";
    c.strokeStyle = "#0a0d17";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - 12, y - 14, 24, 26, 5);
    c.fill();
    c.stroke();
    c.fillStyle = "#3de0ff";
    c.globalAlpha = 0.35;
    c.fillRect(x - 9, y - 11, 18, 14);
    c.globalAlpha = 1;
    c.font = "13px sans-serif";
    c.fillStyle = "#fff";
    c.fillText(ICON[s.kind], x, y - 3);
  });
  // panneaux de sabotage
  const panel = (tx: number, ty: number, col: string) => {
    const x = tc(tx);
    const y = tc(ty);
    c.fillStyle = "#222";
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - 11, y - 12, 22, 24, 4);
    c.fill();
    c.stroke();
    c.fillStyle = col;
    c.fillRect(x - 6, y - 6, 12, 4);
    c.fillRect(x - 6, y + 1, 12, 4);
  };
  panel(map.lights.tx, map.lights.ty, "#ffd94d");
  map.reactor.forEach((r) => panel(r.tx, r.ty, "#ff6a4d"));
  // bouton d'urgence
  {
    const x = tc(map.button.tx);
    const y = tc(map.button.ty);
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.beginPath();
    c.ellipse(x, y + 8, 20, 8, 0, 0, 7);
    c.fill();
    c.fillStyle = "#3b4258";
    c.strokeStyle = "#0c0f1a";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, y + 2, 18, 10, 0, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = "#a21d24";
    c.beginPath();
    c.ellipse(x, y - 2, 12, 7, 0, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = "#ff4650";
    c.beginPath();
    c.ellipse(x, y - 5, 10, 6, 0, 0, 7);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.beginPath();
    c.ellipse(x - 3, y - 7, 4, 1.8, 0, 0, 7);
    c.fill();
  }
  caches.set(map.id, cv);
  return cv;
}

interface Anim {
  rx: number;
  ry: number;
  px: number;
  py: number;
  angle: number;
  walk: number;
  moving: boolean;
  step: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
}

export interface DrawHints {
  killTarget?: string | null;
  bodyNear?: string | null;
  useTarget?: { x: number; y: number } | null;
}

export class Renderer {
  anim = new Map<string, Anim>();
  particles: Particle[] = [];
  time = 0;
  fog: HTMLCanvasElement | null = null;
  lastMeAngle = Math.PI / 2;

  private updateAnim(id: string, tx: number, ty: number, dt: number, local: boolean) {
    let a = this.anim.get(id);
    if (!a) {
      a = { rx: tx, ry: ty, px: tx, py: ty, angle: Math.PI / 2, walk: 0, moving: false, step: 0 };
      this.anim.set(id, a);
    }
    if (local || Math.hypot(tx - a.rx, ty - a.ry) > 160) {
      a.rx = tx;
      a.ry = ty;
    } else {
      const k = 1 - Math.exp(-dt * 16);
      a.rx += (tx - a.rx) * k;
      a.ry += (ty - a.ry) * k;
    }
    const mx = a.rx - a.px;
    const my = a.ry - a.py;
    const speed = dt > 0 ? Math.hypot(mx, my) / dt : 0;
    if (Math.hypot(tx - a.px, ty - a.py) > 160 && speed > 600) {
      a.moving = false;
    } else {
      a.moving = a.moving ? speed > 12 : speed > 26;
    }
    if (a.moving) {
      const target = Math.atan2(my, mx);
      const d = Math.atan2(Math.sin(target - a.angle), Math.cos(target - a.angle));
      a.angle += d * Math.min(1, dt * 15);
      a.walk += Math.min(speed, 220) * dt * 0.14;
      const stepN = Math.floor(a.walk / Math.PI);
      if (stepN !== a.step) {
        a.step = stepN;
        for (let i = 0; i < 2; i++)
          this.particles.push({
            x: a.rx + (Math.random() - 0.5) * 8,
            y: a.ry + 1,
            vx: -Math.cos(a.angle) * 14 + (Math.random() - 0.5) * 14,
            vy: -Math.sin(a.angle) * 8 - Math.random() * 6,
            life: 0.45,
            max: 0.45,
            r: 2 + Math.random() * 2,
          });
      }
    }
    a.px = a.rx;
    a.py = a.ry;
    return a;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, view: View, map: MapDef, dt: number, zoom: number, hints: DrawHints) {
    this.time += dt;
    const { pub, me } = view;
    const mapCv = getMapCanvas(map);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#04050d";
    ctx.fillRect(0, 0, w, h);

    const meAnim = this.updateAnim(me.id, me.x, me.y, dt, true);
    this.lastMeAngle = meAnim.angle;
    for (const p of pub.players) if (p.id !== me.id) this.updateAnim(p.id, p.x, p.y, dt, false);

    const camX = me.x;
    const camY = me.y - 10;
    const setCam = () => ctx.setTransform(zoom, 0, 0, zoom, w / 2 - camX * zoom, h / 2 - camY * zoom);
    setCam();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mapCv, 0, 0);

    const alive = me.alive;
    const lightsOut = pub.sab?.kind === "lights";
    const imp = me.role === "impostor";
    const torch = pub.settings.vision === "torch";

    // paramètres de vision
    let R = imp ? 470 : lightsOut ? 95 : 310;
    let ambient = imp ? 110 : lightsOut ? 40 : 75;
    let coneLen = imp ? 600 : lightsOut ? 190 : 500;
    const half = 0.6;
    const angle = meAnim.angle;
    const visible = (x: number, y: number) => {
      if (!alive) return true;
      const d = Math.hypot(x - me.x, y - me.y);
      if (d < 24) return true;
      if (!hasLOS(map, me.x, me.y, x, y)) return false;
      if (!torch) return d <= R * 0.97;
      if (d <= ambient) return true;
      if (d > coneLen) return false;
      const a = Math.atan2(y - me.y, x - me.x);
      return Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))) < half + 0.05;
    };

    // marqueurs de tâches
    const t = this.time;
    for (const task of me.tasks) {
      if (task.done) continue;
      const st = map.stations[task.st];
      const x = tc(st.tx);
      const y = tc(st.ty);
      if (!visible(x, y)) continue;
      ctx.save();
      ctx.shadowColor = "#ffe14d";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#ffe14d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 1, 19 + Math.sin(t * 4) * 1.5, 0, 7);
      ctx.stroke();
      ctx.restore();
      ctx.font = "900 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe14d";
      ctx.strokeStyle = "#3a2d00";
      ctx.lineWidth = 3;
      ctx.strokeText("!", x, y - 28 - Math.abs(Math.sin(t * 5)) * 4);
      ctx.fillText("!", x, y - 28 - Math.abs(Math.sin(t * 5)) * 4);
    }
    // sabotage : panneaux
    if (pub.sab) {
      const panels = pub.sab.kind === "lights" ? [map.lights] : map.reactor;
      panels.forEach((p, i) => {
        if (pub.sab!.fixed[i]) return;
        const x = tc(p.tx);
        const y = tc(p.ty);
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(t * 8) * 0.4;
        ctx.strokeStyle = pub.sab!.kind === "lights" ? "#ffd94d" : "#ff4d4d";
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 26, 0, 7);
        ctx.stroke();
        ctx.restore();
      });
    }
    // bouton d'urgence : halo
    {
      const x = tc(map.button.tx);
      const y = tc(map.button.ty);
      if (visible(x, y)) {
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(t * 3) * 0.12;
        ctx.fillStyle = "#ff4650";
        ctx.beginPath();
        ctx.arc(x, y - 3, 26, 0, 7);
        ctx.fill();
        ctx.restore();
      }
    }
    if (hints.useTarget) {
      ctx.save();
      ctx.strokeStyle = "#7cf2c6";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 20;
      ctx.beginPath();
      ctx.arc(hints.useTarget.x, hints.useTarget.y, 24, 0, 7);
      ctx.stroke();
      ctx.restore();
    }

    // corps
    for (const b of pub.bodies) {
      if (!visible(b.x, b.y)) continue;
      drawBody(ctx, b.x, b.y, b.color);
      if (hints.bodyNear === b.id) {
        ctx.save();
        ctx.strokeStyle = "#ff4650";
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(b.x, b.y - 4, 28, 0, 7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // joueurs triés par profondeur
    type Item = { id: string; name: string; color: number; x: number; y: number; ghost: boolean; mate: boolean; self: boolean };
    const items: Item[] = [];
    for (const p of pub.players) {
      const a = this.anim.get(p.id);
      const self = p.id === me.id;
      if (!self) {
        if (p.vent) continue;
        if (!p.alive && alive) continue;
        if (!visible(a ? a.rx : p.x, a ? a.ry : p.y)) continue;
      }
      if (self && me.vent >= 0) continue;
      items.push({
        id: p.id,
        name: p.name,
        color: p.color,
        x: self ? me.x : a ? a.rx : p.x,
        y: self ? me.y : a ? a.ry : p.y,
        ghost: !p.alive,
        mate: imp && me.mates.includes(p.id),
        self,
      });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      const a = this.anim.get(it.id)!;
      if (hints.killTarget === it.id) {
        ctx.save();
        ctx.strokeStyle = "#ff3b47";
        ctx.shadowColor = "#ff3b47";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(it.x, it.y + 1, 22, 9, 0, 0, 7);
        ctx.stroke();
        ctx.restore();
      }
      drawCrew(ctx, it.x, it.y, {
        color: it.color,
        angle: a.angle,
        walk: a.walk,
        moving: a.moving,
        t: this.time,
        ghost: it.ghost,
      });
    }
    // particules
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = `rgba(220,225,240,${(p.life / p.max) * 0.45})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1.4 - p.life / p.max), 0, 7);
      ctx.fill();
    }

    // brouillard de vision
    if (alive && pub.phase !== "end") {
      if (!this.fog) this.fog = document.createElement("canvas");
      const fog = this.fog;
      if (fog.width !== w || fog.height !== h) {
        fog.width = w;
        fog.height = h;
      }
      const f = fog.getContext("2d")!;
      f.setTransform(1, 0, 0, 1, 0, 0);
      f.globalCompositeOperation = "source-over";
      f.clearRect(0, 0, w, h);
      f.fillStyle = "rgba(2,3,10,0.975)";
      f.fillRect(0, 0, w, h);
      f.globalCompositeOperation = "destination-out";
      f.setTransform(zoom, 0, 0, zoom, w / 2 - camX * zoom, h / 2 - camY * zoom);
      const carve = (poly: [number, number][], radius: number, inner: number) => {
        const g = f.createRadialGradient(me.x, me.y, radius * inner, me.x, me.y, radius);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        f.fillStyle = g;
        f.beginPath();
        poly.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
        f.closePath();
        f.fill();
      };
      if (!torch) {
        carve(visPoly(map, me.x, me.y, R, 0, Math.PI * 2, 150), R, 0.55);
      } else {
        carve(visPoly(map, me.x, me.y, ambient, 0, Math.PI * 2, 48), ambient, 0.4);
        carve(visPoly(map, me.x, me.y, coneLen, angle - half, angle + half, 70), coneLen, 0.45);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(fog, 0, 0);
      if (torch) {
        // halo chaud de la lampe
        setCam();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(me.x, me.y, 10, me.x, me.y, coneLen);
        g.addColorStop(0, "rgba(255,236,170,0.16)");
        g.addColorStop(1, "rgba(255,236,170,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        const poly = visPoly(map, me.x, me.y, coneLen, angle - half, angle + half, 50);
        ctx.moveTo(me.x, me.y);
        poly.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // noms
    setCam();
    ctx.textAlign = "center";
    ctx.font = "800 12px Trebuchet MS, Arial, sans-serif";
    ctx.lineJoin = "round";
    for (const it of items) {
      const a = this.anim.get(it.id)!;
      const by = it.y - 49 + (a.moving ? -Math.abs(Math.sin(a.walk)) * 3 : 0);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(5,7,18,0.9)";
      ctx.strokeText(it.name, it.x, by);
      ctx.fillStyle = it.mate ? "#ff4d5a" : it.ghost ? "#bcd" : "#ffffff";
      ctx.fillText(it.name, it.x, by);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // alerte réacteur
    if (pub.sab?.kind === "reactor") {
      const a = 0.12 + (Math.sin(this.time * 6) * 0.5 + 0.5) * 0.22;
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
      g.addColorStop(0, "rgba(255,0,0,0)");
      g.addColorStop(1, `rgba(255,30,30,${a + 0.2})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (lightsOut && alive && !imp) {
      ctx.fillStyle = "rgba(0,0,10,0.15)";
      ctx.fillRect(0, 0, w, h);
    }
  }
}

export function drawMapOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, map: MapDef, view: View, time: number) {
  ctx.clearRect(0, 0, w, h);
  const mw = map.w * TILE;
  const mh = map.h * TILE;
  const s = Math.min(w / mw, h / mh);
  const ox = (w - mw * s) / 2;
  const oy = (h - mh * s) / 2;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  ctx.globalAlpha = 0.95;
  ctx.drawImage(getMapCanvas(map), 0, 0);
  ctx.globalAlpha = 1;
  // tâches
  for (const t of view.me.tasks) {
    if (t.done) continue;
    const st = map.stations[t.st];
    ctx.fillStyle = "#ffe14d";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tc(st.tx), tc(st.ty), 13 + Math.sin(time * 5) * 2, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  if (view.pub.sab) {
    const panels = view.pub.sab.kind === "lights" ? [map.lights] : map.reactor;
    panels.forEach((p, i) => {
      if (view.pub.sab!.fixed[i]) return;
      ctx.fillStyle = Math.sin(time * 8) > 0 ? "#ff3b3b" : "#7a1010";
      ctx.beginPath();
      ctx.arc(tc(p.tx), tc(p.ty), 16, 0, 7);
      ctx.fill();
    });
  }
  // moi
  const def = CREW[view.me.id ? 0 : 0];
  void def;
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(view.me.x, view.me.y, 14, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.font = "900 34px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 6;
  map.rooms.forEach((r) => {
    ctx.font = "900 30px Trebuchet MS, sans-serif";
    ctx.strokeText(r.name, (r.x + r.w / 2) * TILE, (r.y + 1.2) * TILE);
    ctx.fillText(r.name, (r.x + r.w / 2) * TILE, (r.y + 1.2) * TILE);
  });
  ctx.restore();
}

export function drawMapPreview(canvas: HTMLCanvasElement, map: MapDef) {
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, canvas.width, canvas.height);
  const mw = map.w * TILE;
  const mh = map.h * TILE;
  const s = Math.min(canvas.width / mw, canvas.height / mh);
  c.drawImage(getMapCanvas(map), (canvas.width - mw * s) / 2, (canvas.height - mh * s) / 2, mw * s, mh * s);
}
