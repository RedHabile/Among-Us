let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
}
export function isMuted() {
  return muted;
}

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function tone(freq: number, dur = 0.12, type: OscillatorType = "sine", vol = 0.08, delay = 0, slide = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  click: () => tone(520, 0.06, "square", 0.04),
  ok: () => {
    tone(660, 0.1, "triangle", 0.09);
    tone(990, 0.16, "triangle", 0.09, 0.09);
  },
  fail: () => tone(150, 0.25, "sawtooth", 0.07, 0, -60),
  task: () => {
    tone(523, 0.1, "triangle", 0.09);
    tone(659, 0.1, "triangle", 0.09, 0.1);
    tone(784, 0.2, "triangle", 0.09, 0.2);
  },
  kill: () => {
    tone(220, 0.3, "sawtooth", 0.1, 0, -180);
    tone(90, 0.35, "square", 0.08, 0.05);
  },
  alarm: () => {
    for (let i = 0; i < 4; i++) {
      tone(880, 0.16, "square", 0.07, i * 0.3);
      tone(660, 0.16, "square", 0.07, i * 0.3 + 0.15);
    }
  },
  meeting: () => {
    tone(392, 0.2, "triangle", 0.1);
    tone(523, 0.2, "triangle", 0.1, 0.2);
    tone(392, 0.4, "triangle", 0.1, 0.4);
  },
  vote: () => tone(440, 0.12, "triangle", 0.08),
  sabotage: () => {
    for (let i = 0; i < 6; i++) tone(i % 2 ? 300 : 420, 0.18, "sawtooth", 0.06, i * 0.2);
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "triangle", 0.1, i * 0.15));
  },
  lose: () => {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "sawtooth", 0.07, i * 0.2));
  },
};
