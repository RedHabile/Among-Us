export type Accessory =
  | "antenna"
  | "ears"
  | "horns"
  | "sprout"
  | "cap"
  | "crown"
  | "bow"
  | "headband"
  | "mohawk"
  | "tophat"
  | "beanie"
  | "goggles"
  | "flower"
  | "halo"
  | "none";

export interface CrewDef {
  id: string;
  name: string;
  body: string;
  acc: Accessory;
}

export const CREW: CrewDef[] = [
  { id: "rouge", name: "Rouge", body: "#e0393e", acc: "antenna" },
  { id: "bleu", name: "Bleu", body: "#2f6bff", acc: "cap" },
  { id: "vert", name: "Vert", body: "#1faa59", acc: "sprout" },
  { id: "rose", name: "Rose", body: "#ff7ac6", acc: "bow" },
  { id: "orange", name: "Orange", body: "#ff8a1f", acc: "horns" },
  { id: "jaune", name: "Jaune", body: "#f6d224", acc: "crown" },
  { id: "noir", name: "Noir", body: "#3b4252", acc: "mohawk" },
  { id: "blanc", name: "Blanc", body: "#e6edf5", acc: "beanie" },
  { id: "violet", name: "Violet", body: "#8b4dff", acc: "tophat" },
  { id: "marron", name: "Marron", body: "#8a5a3b", acc: "ears" },
  { id: "cyan", name: "Cyan", body: "#27d3e6", acc: "goggles" },
  { id: "citron", name: "Citron", body: "#a8e33a", acc: "flower" },
  { id: "bordeaux", name: "Bordeaux", body: "#8f1f3d", acc: "headband" },
  { id: "sable", name: "Sable", body: "#d9b98a", acc: "halo" },
  { id: "corail", name: "Corail", body: "#ff6b57", acc: "none" },
];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export interface DrawOpts {
  color: number;
  /** angle de déplacement (0 = droite, PI/2 = bas) */
  angle: number;
  /** phase de marche en radians */
  walk: number;
  moving: boolean;
  t: number;
  scale?: number;
  ghost?: boolean;
  alpha?: number;
  shadow?: boolean;
}

const OUT = "#12141f";

function accessory(ctx: CanvasRenderingContext2D, acc: Accessory, body: string, sway: number, t: number) {
  ctx.save();
  ctx.rotate(sway);
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUT;
  ctx.lineJoin = "round";
  switch (acc) {
    case "antenna":
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(3, -9, 1 + Math.sin(t * 3) * 1.5, -14);
      ctx.stroke();
      ctx.fillStyle = "#ffe14d";
      ctx.beginPath();
      ctx.arc(1 + Math.sin(t * 3) * 1.5, -15, 3.4, 0, 7);
      ctx.fill();
      ctx.stroke();
      break;
    case "ears":
      for (const s of [-1, 1]) {
        ctx.fillStyle = shade(body, -0.1);
        ctx.beginPath();
        ctx.moveTo(s * 5, 2);
        ctx.lineTo(s * 12, -10);
        ctx.lineTo(s * 13, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffb3c1";
        ctx.beginPath();
        ctx.moveTo(s * 8, 0);
        ctx.lineTo(s * 11, -5);
        ctx.lineTo(s * 11.5, 1);
        ctx.fill();
      }
      break;
    case "horns":
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#fff4d6";
        ctx.beginPath();
        ctx.moveTo(s * 5, 2);
        ctx.quadraticCurveTo(s * 11, -2, s * 9, -11);
        ctx.quadraticCurveTo(s * 14, -4, s * 13, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "sprout":
      ctx.strokeStyle = "#1c6b32";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -6);
      ctx.stroke();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#59d36e";
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(s * 9, -14, s * 11, -6);
        ctx.quadraticCurveTo(s * 5, -2, 0, -5);
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "cap":
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0393e";
      ctx.beginPath();
      ctx.ellipse(8, -1, 8, 2.8, 0.08, 0, 7);
      ctx.fill();
      ctx.stroke();
      break;
    case "crown":
      ctx.fillStyle = "#ffcf2e";
      ctx.beginPath();
      ctx.moveTo(-9, 2);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-4, -3);
      ctx.lineTo(0, -11);
      ctx.lineTo(4, -3);
      ctx.lineTo(10, -9);
      ctx.lineTo(9, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0393e";
      ctx.beginPath();
      ctx.arc(0, -2, 1.8, 0, 7);
      ctx.fill();
      break;
    case "bow":
      ctx.fillStyle = "#ff3d81";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 8, -1);
        ctx.lineTo(s * 16, -7);
        ctx.lineTo(s * 16, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(8, -1, 3, 0, 7);
      ctx.fill();
      ctx.stroke();
      break;
    case "headband":
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(0, 6, 14, 3.4, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0393e";
      ctx.beginPath();
      ctx.arc(0, 6, 2, 0, 7);
      ctx.fill();
      break;
    case "mohawk":
      ctx.fillStyle = "#ff4fa3";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3 - 2.5, 3);
        ctx.lineTo(i * 3, -8 - (2 - Math.abs(i)) * 1.6 + Math.sin(t * 4 + i) * 0.6);
        ctx.lineTo(i * 3 + 2.5, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "tophat":
      ctx.fillStyle = "#2a2142";
      ctx.beginPath();
      ctx.ellipse(0, 2, 12, 3, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-7, -12, 14, 14, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffcf2e";
      ctx.fillRect(-7, -3, 14, 3);
      break;
    case "beanie":
      ctx.fillStyle = "#3aa0ff";
      ctx.beginPath();
      ctx.arc(0, 3, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1f6fd1";
      ctx.fillRect(-12, 1, 24, 4);
      ctx.strokeRect(-12, 1, 24, 4);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, -9, 3.4, 0, 7);
      ctx.fill();
      ctx.stroke();
      break;
    case "goggles":
      ctx.fillStyle = "#394150";
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 3.4, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.fillStyle = "#9be7ff";
        ctx.beginPath();
        ctx.arc(s * 5.5, 2, 4.4, 0, 7);
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "flower":
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = "#ff7ac6";
        ctx.beginPath();
        ctx.ellipse(Math.cos((i / 5) * 6.28) * 4.2 + 6, Math.sin((i / 5) * 6.28) * 4.2 - 3, 3.2, 3.2, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe14d";
      ctx.beginPath();
      ctx.arc(6, -3, 2.4, 0, 7);
      ctx.fill();
      break;
    case "halo":
      ctx.strokeStyle = "#ffe14d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -7 + Math.sin(t * 3) * 1, 10, 3.2, 0, 0, 7);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

/** (x,y) = point de contact au sol. La créature se tourne selon `angle`. */
export function drawCrew(ctx: CanvasRenderingContext2D, x: number, y: number, o: DrawOpts) {
  const def = CREW[((o.color % CREW.length) + CREW.length) % CREW.length];
  const s = o.scale ?? 1;
  const dx = Math.cos(o.angle);
  const dy = Math.sin(o.angle);
  const adx = Math.abs(dx);
  const mv = o.moving ? 1 : 0;
  const ph = o.walk;
  const sn = Math.sin(ph);
  const cs = Math.cos(ph);
  const ghost = !!o.ghost;
  const bob = ghost ? -7 + Math.sin(o.t * 2.4 + o.color) * 2.5 : mv ? -Math.abs(sn) * 3.2 : Math.sin(o.t * 2.2 + o.color) * 0.8;
  const sq = mv ? 1 + Math.abs(cs) * 0.045 : 1 - Math.sin(o.t * 2.2 + o.color) * 0.012;
  const lean = mv ? dx * 0.12 + sn * 0.025 : 0;
  const baseAlpha = o.alpha ?? (ghost ? 0.55 : 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalAlpha = baseAlpha;

  if (o.shadow !== false) {
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(0, 1, ghost ? 12 : 15, 5.2, 0, 0, 7);
    ctx.fill();
  }

  const body = def.body;
  const dark = shade(body, -0.32);
  const light = shade(body, 0.35);
  ctx.lineJoin = "round";

  // pieds
  if (!ghost) {
    const sep = 7.2 * (1 - adx * 0.7);
    for (const side of [-1, 1]) {
      const p = side === -1 ? sn : -sn;
      const lift = mv ? Math.max(0, p) * 3.4 : 0;
      const fx = side * sep + (mv ? dx * 7 * p : 0);
      const fy = -1.8 + (mv ? dy * 3.8 * p : 0) - lift;
      ctx.fillStyle = dark;
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 5.6, 3.8, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.translate(0, bob);
  ctx.rotate(lean);
  ctx.scale(1 / sq, sq);

  // sac à dos : visible de côté (derrière) ou de dos (devant)
  const drawPack = () => {
    ctx.fillStyle = dark;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4.5, -26, 9, 17, 4);
    ctx.fill();
    ctx.stroke();
  };
  const backView = dy < -0.35;
  if (!ghost && !backView) {
    ctx.save();
    ctx.translate(-dx * 14, 0);
    ctx.globalAlpha = baseAlpha * Math.min(1, adx * 2.2);
    drawPack();
    ctx.restore();
  }

  const armSwing = mv ? sn * 5.2 : Math.sin(o.t * 2.2) * 0.8;
  const drawArm = (side: number) => {
    const px = side * 14.5 * (1 - adx * 0.6);
    const sw = armSwing * -side;
    const py = -16 + sw * (0.4 + Math.abs(dy) * 0.5);
    ctx.fillStyle = body;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + (mv ? dx * sw * 0.9 : 0), py, 3.6, 6, side * 0.18, 0, 7);
    ctx.fill();
    ctx.stroke();
  };
  const farSide = dx >= 0 ? -1 : 1;
  if (!ghost) drawArm(farSide);

  // corps
  const g = ctx.createLinearGradient(-15, -36, 15, -2);
  g.addColorStop(0, light);
  g.addColorStop(0.45, body);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, -12);
  ctx.bezierCurveTo(-15, -44, 15, -44, 14, -12);
  if (ghost) {
    const wv = o.t * 5;
    ctx.lineTo(14, -3);
    for (let i = 0; i < 4; i++) {
      const px = 14 - (i + 1) * 7;
      ctx.quadraticCurveTo(14 - i * 7 - 3.5, 4 + Math.sin(wv + i) * 3 * (i % 2 ? -1 : 1), px, -3);
    }
  } else {
    ctx.quadraticCurveTo(15, -3, 10, -3);
    ctx.lineTo(-10, -3);
    ctx.quadraticCurveTo(-15, -3, -14, -12);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-7 + dx * 1.5, -29, 3.2, 5.8, -0.5, 0, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.ellipse(dx * 3, -11, 8, 5, 0, 0, 7);
  ctx.fill();

  // sac visible de dos
  if (!ghost && backView) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * Math.min(1, (-dy - 0.35) * 2.5);
    ctx.translate(0, 3);
    drawPack();
    ctx.restore();
  }

  // visage
  const fa = Math.max(0, Math.min(1, (dy + 0.4) / 0.55));
  if (fa > 0.02) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * fa;
    const cx = dx * 9.5;
    const cy = -25 + dy * 3;
    const sp = 6.4 * (1 - adx * 0.55);
    const eyes: [number, number][] = [
      [cx - sp, 1 - Math.max(0, dx) * 0.28],
      [cx + sp, 1 - Math.max(0, -dx) * 0.28],
    ];
    // joues
    ctx.fillStyle = "rgba(255,120,150,0.35)";
    for (const [ex] of eyes) {
      ctx.beginPath();
      ctx.ellipse(ex + dx * 1.5, cy + 8, 3.2, 1.9, 0, 0, 7);
      ctx.fill();
    }
    const blink = Math.sin(o.t * 0.9 + o.color * 2.3) > 0.985 ? 0.15 : 1;
    for (const [ex, k] of eyes) {
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ex, cy, 4.3 * (1 - adx * 0.28) * k, 5.6 * blink * k, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
      if (blink > 0.5) {
        ctx.fillStyle = "#171a2b";
        ctx.beginPath();
        ctx.ellipse(ex + dx * 1.9, cy + 0.6 + dy * 1.7, 2.3 * k, 3.1 * k, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex + dx * 1.9 - 0.8, cy - 0.9 + dy * 1.4, 0.9, 0, 7);
        ctx.fill();
      }
    }
    // bouche
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const my = cy + 9.5;
    if (mv) {
      ctx.fillStyle = "#5a1a2a";
      ctx.ellipse(cx + dx * 1.2, my, 2.6, 1.8 + Math.abs(cs) * 0.8, 0, 0, 7);
      ctx.fill();
    } else {
      ctx.arc(cx + dx * 1.2, my - 1.6, 3, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  // accessoire
  ctx.save();
  ctx.translate(dx * 2.5, -34 + (backView ? 0.5 : 0));
  accessory(ctx, def.acc, body, mv ? Math.sin(ph - 1.1) * 0.12 - dx * 0.06 : Math.sin(o.t * 2) * 0.03, o.t);
  ctx.restore();

  if (!ghost && !backView) drawArm(-farSide);
  else if (!ghost) drawArm(-farSide);

  ctx.restore();
}

export function drawBody(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, scale = 1) {
  const def = CREW[((color % CREW.length) + CREW.length) % CREW.length];
  const body = def.body;
  const dark = shade(body, -0.32);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 21, 7, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(7, -2, 9, 4.5, 0.1, 0, 7);
  ctx.fill();
  ctx.stroke();
  // demi-corps couché
  const g = ctx.createLinearGradient(0, -16, 0, 2);
  g.addColorStop(0, shade(body, 0.3));
  g.addColorStop(1, body);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-17, 1);
  ctx.bezierCurveTo(-18, -17, 5, -19, 8, -4);
  ctx.lineTo(8, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // tranche
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath();
  ctx.ellipse(8, -1.5, 3.2, 5, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.ellipse(8, -1.5, 1.6, 3, 0, 0, 7);
  ctx.fill();
  // yeux en croix
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.8;
  for (const ex of [-10, -4]) {
    ctx.beginPath();
    ctx.moveTo(ex - 1.8, -9.5);
    ctx.lineTo(ex + 1.8, -5.5);
    ctx.moveTo(ex + 1.8, -9.5);
    ctx.lineTo(ex - 1.8, -5.5);
    ctx.stroke();
  }
  // os
  ctx.fillStyle = "#fffdf5";
  ctx.beginPath();
  ctx.roundRect(-4, -22, 3.5, 10, 1.7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-4.3, -22.5, 2.1, 0, 7);
  ctx.arc(-0.2, -22.5, 2.1, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
