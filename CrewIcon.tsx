"use client";

import { useEffect, useRef } from "react";
import { drawBody, drawCrew } from "@/game/characters";

interface Props {
  color: number;
  size?: number;
  angle?: number;
  walking?: boolean;
  spin?: boolean;
  ghost?: boolean;
  dead?: boolean;
  animate?: boolean;
  className?: string;
}

export function CrewIcon({ color, size = 64, angle = Math.PI / 2, walking = false, spin = false, ghost = false, dead = false, animate = true, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = size;
    const H = Math.round(size * 1.15);
    cv.width = W * dpr;
    cv.height = H * dpr;
    let raf = 0;
    let t = Math.random() * 10;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const sc = size / 60;
      if (dead) {
        drawBody(ctx, W / 2, H - 8 * sc, color, sc * 1.1);
      } else {
        const a = spin ? t * 1.2 : angle;
        ctx.save();
        drawCrew(ctx, W / 2, H - 6 * sc, { color, angle: a, walk: t * 14, moving: walking || spin, t, scale: sc, ghost });
        ctx.restore();
      }
      if (animate) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [color, size, angle, walking, spin, ghost, dead, animate]);
  return <canvas ref={ref} className={className} style={{ width: size, height: Math.round(size * 1.15) }} />;
}
