export const TILE = 32;

export type TaskKind =
  | "wires"
  | "card"
  | "code"
  | "memory"
  | "asteroids"
  | "shields"
  | "calibrate"
  | "fuel"
  | "download"
  | "lever"
  | "scan"
  | "align";

export const TASK_LABEL: Record<TaskKind, string> = {
  wires: "Réparer les câbles",
  card: "Badger la carte d'accès",
  code: "Entrer le code d'accès",
  memory: "Séquence de sécurité",
  asteroids: "Détruire les météorites",
  shields: "Activer les boucliers",
  calibrate: "Calibrer le distributeur",
  fuel: "Faire le plein",
  download: "Télécharger les données",
  lever: "Abaisser le levier",
  scan: "Scanner médical",
  align: "Aligner le moteur",
};

export type Theme = "steel" | "blue" | "green" | "warm" | "ice" | "purple" | "dark" | "lab";
export type DecorKind = "table" | "console" | "engine" | "crate" | "bed" | "planter" | "pillar";

export interface RoomDef {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  theme: Theme;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Decor extends Rect {
  kind: DecorKind;
}
export interface Station {
  kind: TaskKind;
  tx: number;
  ty: number;
  room: string;
}
export interface VentDef {
  tx: number;
  ty: number;
  links: number[];
  room: string;
}
export interface PanelDef {
  tx: number;
  ty: number;
  room: string;
}

export interface MapDef {
  id: string;
  name: string;
  tagline: string;
  w: number;
  h: number;
  rooms: RoomDef[];
  halls: Rect[];
  decor: Decor[];
  stations: Station[];
  vents: VentDef[];
  button: { tx: number; ty: number };
  lights: PanelDef;
  reactor: PanelDef[];
  accent: string;
  // calculé
  grid: Uint8Array; // 0 mur, 1 sol, 2 décor solide
  roomGrid: Int16Array; // index de salle, -1 couloir/mur
}

type RoomT = [string, number, number, number, number, Theme];
type HallT = [number, number, number, number];
type DecorT = [DecorKind, number, number, number, number];
type StationT = [TaskKind, number, number];
type VentT = [number, number, number[]];

interface RawMap {
  id: string;
  name: string;
  tagline: string;
  w: number;
  h: number;
  rooms: RoomT[];
  halls: HallT[];
  decor: DecorT[];
  stations: StationT[];
  vents: VentT[];
  button: [number, number];
  lights: [number, number];
  reactor: [number, number][];
  accent: string;
}

function build(raw: RawMap): MapDef {
  const rooms: RoomDef[] = raw.rooms.map(([name, x, y, w, h, theme]) => ({ name, x, y, w, h, theme }));
  const halls: Rect[] = raw.halls.map(([x, y, w, h]) => ({ x, y, w, h }));
  const grid = new Uint8Array(raw.w * raw.h);
  const roomGrid = new Int16Array(raw.w * raw.h).fill(-1);
  rooms.forEach((r, i) => {
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        grid[y * raw.w + x] = 1;
        roomGrid[y * raw.w + x] = i;
      }
  });
  halls.forEach((r) => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) grid[y * raw.w + x] = 1;
  });
  const decor: Decor[] = raw.decor.map(([kind, x, y, w, h]) => ({ kind, x, y, w, h }));
  decor.forEach((d) => {
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) grid[y * raw.w + x] = 2;
  });
  const roomOf = (tx: number, ty: number) => {
    const i = roomGrid[ty * raw.w + tx];
    return i >= 0 ? rooms[i].name : "Couloir";
  };
  return {
    id: raw.id,
    name: raw.name,
    tagline: raw.tagline,
    w: raw.w,
    h: raw.h,
    rooms,
    halls,
    decor,
    stations: raw.stations.map(([kind, tx, ty]) => ({ kind, tx, ty, room: roomOf(tx, ty) })),
    vents: raw.vents.map(([tx, ty, links]) => ({ tx, ty, links, room: roomOf(tx, ty) })),
    button: { tx: raw.button[0], ty: raw.button[1] },
    lights: { tx: raw.lights[0], ty: raw.lights[1], room: roomOf(raw.lights[0], raw.lights[1]) },
    reactor: raw.reactor.map(([tx, ty]) => ({ tx, ty, room: roomOf(tx, ty) })),
    accent: raw.accent,
    grid,
    roomGrid,
  };
}

const AURORA: RawMap = {
  id: "aurora",
  name: "Vaisseau Aurora",
  tagline: "Un croiseur d'exploration en anneau : 9 salles, des couloirs étroits et des angles morts.",
  w: 64,
  h: 40,
  accent: "#ff9f43",
  rooms: [
    ["Réfectoire", 24, 14, 14, 10, "warm"],
    ["Passerelle", 48, 14, 11, 10, "blue"],
    ["Moteurs", 4, 14, 11, 10, "dark"],
    ["Infirmerie", 6, 2, 10, 8, "green"],
    ["Laboratoire", 26, 2, 11, 8, "lab"],
    ["Serres", 48, 2, 11, 8, "green"],
    ["Stockage", 26, 30, 11, 8, "steel"],
    ["Électricité", 6, 30, 10, 8, "warm"],
    ["Boucliers", 48, 30, 11, 8, "purple"],
  ],
  halls: [
    [38, 18, 10, 2],
    [15, 18, 9, 2],
    [9, 10, 2, 4],
    [16, 5, 10, 2],
    [30, 10, 2, 4],
    [37, 5, 11, 2],
    [52, 10, 2, 4],
    [30, 24, 2, 6],
    [9, 24, 2, 6],
    [16, 33, 10, 2],
    [37, 33, 11, 2],
    [52, 24, 2, 6],
  ],
  decor: [
    ["table", 26, 16, 3, 2],
    ["table", 33, 16, 3, 2],
    ["table", 29, 20, 4, 2],
    ["engine", 5, 16, 2, 6],
    ["engine", 12, 15, 2, 3],
    ["engine", 12, 20, 2, 3],
    ["console", 50, 20, 7, 2],
    ["bed", 7, 3, 2, 3],
    ["bed", 12, 3, 2, 3],
    ["table", 29, 4, 5, 2],
    ["planter", 50, 4, 2, 4],
    ["planter", 55, 4, 2, 4],
    ["crate", 28, 32, 2, 2],
    ["crate", 33, 32, 2, 2],
    ["crate", 30, 35, 3, 2],
    ["crate", 12, 35, 2, 2],
    ["pillar", 52, 33, 2, 2],
  ],
  stations: [
    ["download", 25, 15],
    ["wires", 36, 22],
    ["code", 57, 15],
    ["align", 49, 22],
    ["fuel", 4, 22],
    ["calibrate", 11, 19],
    ["scan", 10, 3],
    ["wires", 14, 8],
    ["memory", 27, 3],
    ["shields", 35, 8],
    ["lever", 57, 3],
    ["card", 49, 8],
    ["card", 27, 36],
    ["fuel", 35, 36],
    ["wires", 7, 31],
    ["code", 14, 31],
    ["shields", 57, 36],
    ["calibrate", 49, 36],
    ["asteroids", 57, 32],
    ["asteroids", 36, 15],
  ],
  vents: [
    [15, 9, [1, 2]],
    [36, 9, [0, 2]],
    [14, 23, [0, 1]],
    [58, 23, [4, 5]],
    [49, 30, [3, 5]],
    [58, 9, [3, 4]],
    [6, 37, [7, 8]],
    [26, 37, [6, 8]],
    [37, 23, [6, 7]],
  ],
  button: [31, 18],
  lights: [10, 36],
  reactor: [
    [4, 15],
    [58, 31],
  ],
};

const POLARIS: RawMap = {
  id: "polaris",
  name: "Base Polaris",
  tagline: "Une base polaire enneigée : un grand hall central, des culs-de-sac et des raccourcis glacés.",
  w: 60,
  h: 40,
  accent: "#74d7ff",
  rooms: [
    ["Salle commune", 24, 15, 12, 10, "warm"],
    ["Garage", 4, 15, 11, 10, "dark"],
    ["Radio", 45, 15, 11, 10, "blue"],
    ["Dortoirs", 4, 3, 12, 8, "purple"],
    ["Cuisine", 24, 3, 12, 8, "steel"],
    ["Labo glaciaire", 45, 3, 11, 8, "ice"],
    ["Générateur", 4, 29, 11, 8, "dark"],
    ["Observatoire", 24, 29, 12, 8, "lab"],
    ["Infirmerie", 45, 29, 11, 8, "green"],
  ],
  halls: [
    [15, 19, 9, 2],
    [36, 19, 9, 2],
    [16, 6, 8, 2],
    [29, 11, 2, 4],
    [49, 11, 2, 4],
    [8, 25, 2, 4],
    [29, 25, 2, 4],
    [36, 32, 9, 2],
    [49, 25, 2, 4],
  ],
  decor: [
    ["table", 28, 18, 4, 3],
    ["crate", 6, 17, 3, 2],
    ["crate", 6, 21, 3, 2],
    ["console", 48, 17, 5, 1],
    ["bed", 5, 4, 2, 3],
    ["bed", 9, 4, 2, 3],
    ["bed", 13, 4, 2, 3],
    ["table", 27, 5, 6, 2],
    ["crate", 48, 5, 2, 2],
    ["crate", 52, 5, 2, 2],
    ["engine", 6, 31, 2, 4],
    ["engine", 11, 31, 2, 4],
    ["pillar", 27, 32, 2, 2],
    ["pillar", 32, 32, 2, 2],
    ["bed", 47, 31, 2, 3],
    ["bed", 52, 31, 2, 3],
  ],
  stations: [
    ["download", 25, 16],
    ["card", 34, 23],
    ["fuel", 5, 23],
    ["calibrate", 13, 16],
    ["code", 54, 16],
    ["align", 46, 23],
    ["wires", 54, 23],
    ["lever", 5, 9],
    ["memory", 14, 9],
    ["wires", 34, 9],
    ["code", 25, 9],
    ["scan", 46, 4],
    ["memory", 54, 9],
    ["align", 5, 35],
    ["calibrate", 13, 30],
    ["asteroids", 25, 35],
    ["shields", 34, 30],
    ["scan", 46, 35],
    ["card", 54, 30],
    ["fuel", 35, 22],
  ],
  vents: [
    [15, 10, [1, 2]],
    [24, 3, [0, 2]],
    [35, 15, [0, 1]],
    [55, 24, [4, 5]],
    [55, 3, [3, 5]],
    [55, 36, [3, 4]],
    [4, 24, [7, 8]],
    [14, 36, [6, 8]],
    [24, 36, [6, 7]],
  ],
  button: [30, 17],
  lights: [9, 35],
  reactor: [
    [4, 16],
    [35, 35],
  ],
};

const HELIX: RawMap = {
  id: "helix",
  name: "Station Hélix",
  tagline: "Une station orbitale autour d'un noyau : couloirs courts, dômes ouverts et salles en impasse.",
  w: 58,
  h: 40,
  accent: "#c084fc",
  rooms: [
    ["Noyau", 23, 15, 12, 10, "purple"],
    ["Dôme", 22, 2, 14, 8, "blue"],
    ["Réacteur", 22, 30, 14, 8, "dark"],
    ["Hangar", 4, 14, 12, 12, "steel"],
    ["Quartiers", 42, 14, 12, 12, "warm"],
    ["Laboratoire", 4, 2, 12, 8, "lab"],
    ["Hydroponie", 42, 2, 12, 8, "green"],
    ["Infirmerie", 4, 30, 12, 8, "green"],
    ["Cantine", 42, 30, 12, 8, "ice"],
  ],
  halls: [
    [28, 10, 2, 5],
    [28, 25, 2, 5],
    [16, 19, 7, 2],
    [35, 19, 7, 2],
    [8, 10, 2, 4],
    [16, 5, 6, 2],
    [47, 10, 2, 4],
    [8, 26, 2, 4],
    [47, 26, 2, 4],
    [36, 33, 6, 2],
  ],
  decor: [
    ["pillar", 27, 18, 4, 4],
    ["console", 26, 4, 6, 3],
    ["engine", 24, 32, 2, 4],
    ["engine", 32, 32, 2, 4],
    ["crate", 6, 16, 3, 2],
    ["crate", 6, 21, 3, 2],
    ["bed", 44, 16, 2, 3],
    ["bed", 44, 21, 2, 3],
    ["bed", 50, 16, 2, 3],
    ["bed", 50, 21, 2, 3],
    ["table", 6, 4, 5, 2],
    ["planter", 44, 4, 2, 4],
    ["planter", 50, 4, 2, 4],
    ["bed", 6, 32, 2, 3],
    ["bed", 11, 32, 2, 3],
    ["table", 45, 33, 3, 2],
    ["table", 50, 33, 2, 2],
  ],
  stations: [
    ["download", 24, 16],
    ["wires", 33, 23],
    ["align", 23, 3],
    ["memory", 34, 8],
    ["calibrate", 23, 36],
    ["fuel", 34, 36],
    ["shields", 30, 36],
    ["fuel", 5, 24],
    ["card", 14, 15],
    ["code", 52, 15],
    ["scan", 43, 24],
    ["lever", 52, 24],
    ["scan", 5, 3],
    ["memory", 14, 8],
    ["lever", 43, 3],
    ["wires", 52, 8],
    ["scan", 5, 36],
    ["code", 14, 36],
    ["download", 43, 31],
    ["card", 52, 36],
  ],
  vents: [
    [15, 2, [1, 2]],
    [22, 9, [0, 2]],
    [23, 24, [0, 1]],
    [53, 25, [4, 5]],
    [53, 30, [3, 5]],
    [42, 9, [3, 4]],
    [4, 25, [7, 8]],
    [15, 37, [6, 8]],
    [22, 37, [6, 7]],
  ],
  button: [28, 17],
  lights: [12, 24],
  reactor: [
    [27, 31],
    [53, 9],
  ],
};

export const MAPS: MapDef[] = [build(AURORA), build(POLARIS), build(HELIX)];

export function getMap(id: string): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function tileAt(map: MapDef, px: number, py: number): number {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return 0;
  return map.grid[ty * map.w + tx];
}

export function roomNameAt(map: MapDef, px: number, py: number): string {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return "Espace";
  const i = map.roomGrid[ty * map.w + tx];
  return i >= 0 ? map.rooms[i].name : "Couloir";
}

export const tc = (t: number) => t * TILE + TILE / 2;
