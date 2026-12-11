import { MapDef, TILE } from "./maps";

export const HALF = 9;
export const BASE_SPEED = 135;

export function wallAt(map: MapDef, px: number, py: number): boolean {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return map.grid[ty * map.w + tx] === 0;
}

export function blockedAt(map: MapDef, px: number, py: number): boolean {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return map.grid[ty * map.w + tx] !== 1;
}

export function canStand(map: MapDef, x: number, y: number): boolean {
  const h = HALF;
  const v = 6;
  return !(
    blockedAt(map, x - h, y - v) ||
    blockedAt(map, x + h, y - v) ||
    blockedAt(map, x - h, y + v) ||
    blockedAt(map, x + h, y + v)
  );
}

export function moveEntity(
  map: MapDef,
  pos: { x: number; y: number },
  dx: number,
  dy: number,
  dt: number,
  speed: number,
  ghost: boolean,
) {
  const m = Math.hypot(dx, dy);
  if (m < 0.01) return false;
  const k = Math.min(1, m) / m;
  const sx = dx * k * speed * dt;
  const sy = dy * k * speed * dt;
  const nx = pos.x + sx;
  const ny = pos.y + sy;
  if (ghost) {
    pos.x = Math.max(16, Math.min(map.w * TILE - 16, nx));
    pos.y = Math.max(16, Math.min(map.h * TILE - 16, ny));
    return true;
  }
  let moved = false;
  if (canStand(map, nx, pos.y)) {
    pos.x = nx;
    moved = true;
  }
  if (canStand(map, pos.x, ny)) {
    pos.y = ny;
    moved = true;
  }
  return moved;
}

/** Ligne de vue : seuls les murs bloquent (le mobilier est bas). */
export function hasLOS(map: MapDef, ax: number, ay: number, bx: number, by: number): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.ceil(d / 10);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (wallAt(map, ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
  }
  return true;
}

export function findFreeNear(map: MapDef, x: number, y: number): { x: number; y: number } {
  if (canStand(map, x, y)) return { x, y };
  for (let r = 8; r < 260; r += 8) {
    for (let a = 0; a < 16; a++) {
      const px = x + Math.cos((a / 16) * Math.PI * 2) * r;
      const py = y + Math.sin((a / 16) * Math.PI * 2) * r;
      if (canStand(map, px, py)) return { x: px, y: py };
    }
  }
  return { x, y };
}

export function findPath(map: MapDef, sx: number, sy: number, ex: number, ey: number): { x: number; y: number }[] {
  const w = map.w;
  const h = map.h;
  const s = Math.floor(sy / TILE) * w + Math.floor(sx / TILE);
  const e = Math.floor(ey / TILE) * w + Math.floor(ex / TILE);
  if (s === e) return [{ x: ex, y: ey }];
  const prev = new Int32Array(w * h).fill(-2);
  const q: number[] = [s];
  prev[s] = -1;
  let found = false;
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi];
    if (c === e) {
      found = true;
      break;
    }
    const cx = c % w;
    const cy = (c - cx) / w;
    const nb = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of nb) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (prev[ni] !== -2 || map.grid[ni] !== 1) continue;
      prev[ni] = c;
      q.push(ni);
    }
  }
  if (!found) return [];
  const path: { x: number; y: number }[] = [{ x: ex, y: ey }];
  let c = prev[e];
  while (c >= 0 && c !== s) {
    const cx = c % w;
    path.push({ x: cx * TILE + TILE / 2, y: ((c - cx) / w) * TILE + TILE / 2 });
    c = prev[c];
  }
  path.reverse();
  return path;
}

export function clearLine(map: MapDef, ax: number, ay: number, bx: number, by: number): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.ceil(d / 8);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!canStand(map, ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
  }
  return true;
}

/** Polygone de visibilité (lancer de rayons contre les murs). */
export function visPoly(
  map: MapDef,
  ox: number,
  oy: number,
  radius: number,
  a0: number,
  a1: number,
  n: number,
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    let d = 0;
    const step = 8;
    while (d < radius && !wallAt(map, ox + cx * d, oy + cy * d)) d += step;
    if (d < radius) {
      let lo = Math.max(0, d - step);
      let hi = d;
      for (let k = 0; k < 4; k++) {
        const mid = (lo + hi) / 2;
        if (wallAt(map, ox + cx * mid, oy + cy * mid)) hi = mid;
        else lo = mid;
      }
      d = hi + 2;
    } else d = radius;
    pts.push([ox + cx * d, oy + cy * d]);
  }
  return pts;
}
