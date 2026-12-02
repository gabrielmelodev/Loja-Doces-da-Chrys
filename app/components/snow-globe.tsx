"use client";
import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; a: number; b: number; vy: number; vx: number; p: number };

type MotionEventCtor = { requestPermission?: () => Promise<string> };

/**
 * No iPhone o acesso aos sensores só pode ser pedido a partir de um toque do usuário.
 * Chame isto de um botão (nunca automaticamente), para não aparecer um aviso de permissão do nada.
 */
export function requestMotionPermission(): Promise<boolean> {
  const DME = (window as unknown as { DeviceMotionEvent?: MotionEventCtor }).DeviceMotionEvent;
  if (!DME?.requestPermission) return Promise.resolve(true);
  return DME.requestPermission().then((r) => r === "granted").catch(() => false);
}

/**
 * Neve em canvas pensada para não atrapalhar a compra:
 * - fica discreta (flocos pequenos e translúcidos, em quantidade moderada);
 * - nunca captura toques (pointer-events: none) e fica abaixo da barra, do carrinho e do checkout;
 * - para de desenhar quando `paused` (ex.: checkout aberto) ou quando a aba fica escondida;
 * - respeita "reduzir movimento" do aparelho;
 * - ainda reage ao dedo/mouse, à inclinação e à sacudida do celular.
 */
export default function SnowGlobe({ paused = false }: { paused?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || paused) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, tilt = 0, last = performance.now();
    let lx = 0, ly = 0, lt = 0, lastMag = 0, lastShake = 0;

    const resize = () => {
      w = innerWidth; h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Flocos maiores são mais opacos e mais rápidos (dá profundidade); os menores quase somem.
    const mk = (y?: number): Flake => {
      const depth = Math.random();
      const r = 0.8 + depth * 1.9;
      const b = 18 + depth * 30;
      return { x: Math.random() * w, y: y ?? -10, r, a: 0.35 + depth * 0.4, b, vy: b, vx: 0, p: Math.random() * 6.28 };
    };
    const flakes = Array.from({ length: Math.min(80, Math.round(w / 7)) }, () => mk(Math.random() * h));

    const push = (x: number, y: number, speed: number) => {
      for (const f of flakes) {
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < 120) {
          const k = (1 - d / 120) * (60 + speed * 130);
          f.vx += ((f.x - x) / (d || 1)) * k;
          f.vy += ((f.y - y) / (d || 1)) * k * 0.6 - 24;
        }
      }
    };
    const onMove = (e: PointerEvent) => {
      const t = performance.now();
      if (lt) push(e.clientX, e.clientY, Math.min(Math.hypot(e.clientX - lx, e.clientY - ly) / Math.max(t - lt, 8), 3));
      lx = e.clientX; ly = e.clientY; lt = t;
    };
    const onDown = (e: PointerEvent) => push(e.clientX, e.clientY, 2);

    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      tilt = Math.max(-40, Math.min(40, -(a.x || 0) * 6));
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      const now = performance.now();
      if (Math.abs(mag - lastMag) > 18 && now - lastShake > 700) {
        lastShake = now;
        for (const f of flakes) { f.vx += (Math.random() - 0.5) * 600; f.vy = -100 - Math.random() * 320; }
      }
      lastMag = mag;
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      for (const f of flakes) {
        f.vx += tilt * dt; f.vx *= 1 - dt * 1.6; f.vy += (f.b - f.vy) * dt * 1.2; f.p += dt;
        f.x += (f.vx + Math.sin(f.p) * 8) * dt; f.y += f.vy * dt;
        if (f.y > h + 10 || f.x < -20 || f.x > w + 20) Object.assign(f, mk(), { x: Math.random() * w });
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };

    if (!document.hidden) raf = requestAnimationFrame(frame);
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("devicemotion", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      removeEventListener("devicemotion", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [paused]);

  return <canvas ref={ref} className={`snow-canvas${paused ? " off" : ""}`} aria-hidden="true" />;
}
