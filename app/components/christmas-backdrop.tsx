"use client";

import { motion, useReducedMotion } from "framer-motion";

/* Fundo de Natal fixo (não rola com a página).
   Camadas, de trás para frente:
   1. degradê pinheiro com luz no topo
   2. auroras douradas/cranberry que flutuam devagar
   3. bokeh: luzes desfocadas ao fundo
   4. estrelinhas e brilhos
   5. pisca-pisca no topo, com lâmpadas alternando
   Posições geradas com semente fixa: servidor e navegador desenham igual. */

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = seeded(2412);
const pct = (n: number) => `${n.toFixed(2)}%`;

const BOKEH_TONES = [
  "bg-[radial-gradient(closest-side,rgba(246,211,107,.5),rgba(246,211,107,0))]",
  "bg-[radial-gradient(closest-side,rgba(255,91,107,.42),rgba(255,91,107,0))]",
  "bg-[radial-gradient(closest-side,rgba(82,214,154,.4),rgba(82,214,154,0))]",
  "bg-[radial-gradient(closest-side,rgba(255,255,255,.38),rgba(255,255,255,0))]",
];
const BOKEH = Array.from({ length: 16 }, (_, i) => ({
  left: pct(rnd() * 100),
  top: pct(rnd() * 100),
  size: Math.round(46 + rnd() * 96),
  tone: BOKEH_TONES[i % 4],
  dur: (4 + rnd() * 5).toFixed(1),
  delay: (-rnd() * 6).toFixed(1),
}));
const STARS = Array.from({ length: 40 }, () => ({
  left: pct(rnd() * 100),
  top: pct(rnd() * 72),
  size: +(1.5 + rnd() * 2).toFixed(1),
  dur: (2 + rnd() * 3.5).toFixed(1),
  delay: (-rnd() * 4).toFixed(1),
}));
const SPARKLES = Array.from({ length: 7 }, () => ({
  left: pct(6 + rnd() * 88),
  top: pct(4 + rnd() * 60),
  size: Math.round(11 + rnd() * 10),
  dur: (3 + rnd() * 2.5).toFixed(1),
  delay: (-rnd() * 4).toFixed(1),
}));

/* Pisca-pisca: dois fios de lâmpadas que acendem em alternância */
const BULBS = [
  { x: 16, y: 14.3, c: "#f6d36b" },
  { x: 40, y: 19, c: "#ff5b6b" },
  { x: 64, y: 14.3, c: "#52d69a" },
  { x: 96, y: 14.3, c: "#fff1c9" },
  { x: 120, y: 19, c: "#ff5b6b" },
  { x: 144, y: 14.3, c: "#f6d36b" },
];

function Garland({ kind }: { kind: "wire" | 0 | 1 }) {
  const id = `garland-${kind}`;
  const bulbs = kind === "wire" ? [] : BULBS.filter((_, i) => i % 2 === kind);
  return (
    <svg
      aria-hidden="true"
      className={`absolute inset-x-0 top-[env(safe-area-inset-top)] h-[34px] w-full ${
        kind === "wire" ? "" : "animate-pulse motion-reduce:animate-none"
      }`}
      style={
        kind === "wire"
          ? undefined
          : {
              animationDuration: "2.6s",
              animationDelay: kind === 1 ? "-1.3s" : "0s",
            }
      }
    >
      <defs>
        <filter
          id={`${id}-glow`}
          x="-100%"
          y="-100%"
          width="300%"
          height="300%"
        >
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <pattern id={id} width="160" height="34" patternUnits="userSpaceOnUse">
          {kind === "wire" && (
            <path
              d="M0 2 Q40 28 80 2 Q120 28 160 2"
              fill="none"
              stroke="#06150e"
              strokeWidth="1.4"
              opacity=".7"
            />
          )}
          {bulbs.map((b) => (
            <g key={b.x}>
              <circle
                cx={b.x}
                cy={b.y + 3}
                r="7"
                fill={b.c}
                opacity=".6"
                filter={`url(#${id}-glow)`}
              />
              <ellipse cx={b.x} cy={b.y + 3} rx="2.7" ry="3.7" fill={b.c} />
              <rect
                x={b.x - 1.4}
                y={b.y - 1.6}
                width="2.8"
                height="2.4"
                rx=".6"
                fill="#06150e"
              />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="34" fill={`url(#${id})`} />
    </svg>
  );
}

export default function ChristmasBackdrop() {
  const reduce = useReducedMotion();
  const drift = (x: number, y: number, s: number) =>
    reduce ? undefined : { x: [0, x, 0], y: [0, y, 0], scale: [1, s, 1] };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[radial-gradient(120%_70%_at_50%_-10%,#2c7050_0%,#17402f_48%,#0b251a_100%)]"
      >
        {/* Auroras */}
        <motion.div
          className="absolute -left-32 top-8 h-[420px] w-[420px] bg-[radial-gradient(closest-side,rgba(246,211,107,.26),rgba(246,211,107,0))]"
          animate={drift(70, 50, 1.18)}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-40 top-[38%] h-[460px] w-[460px] bg-[radial-gradient(closest-side,rgba(177,38,58,.34),rgba(177,38,58,0))]"
          animate={drift(-60, -40, 1.12)}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-40 left-1/4 h-[520px] w-[520px] bg-[radial-gradient(closest-side,rgba(82,214,154,.2),rgba(82,214,154,0))]"
          animate={drift(50, -30, 1.15)}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Bokeh */}
        {BOKEH.map((b, i) => (
          <span
            key={`b${i}`}
            className={`absolute rounded-full animate-pulse motion-reduce:animate-none ${b.tone}`}
            style={{
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              animationDuration: `${b.dur}s`,
              animationDelay: `${b.delay}s`,
            }}
          />
        ))}

        {/* Estrelinhas */}
        {STARS.map((s, i) => (
          <span
            key={`s${i}`}
            className="absolute rounded-full bg-white shadow-[0_0_6px_1px_rgba(255,255,255,.75)] animate-pulse motion-reduce:animate-none"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}

        {/* Brilhos */}
        {SPARKLES.map((s, i) => (
          <span
            key={`p${i}`}
            className="absolute leading-none text-[#f6d36b] drop-shadow-[0_0_6px_rgba(246,211,107,.9)] animate-pulse motion-reduce:animate-none"
            style={{
              left: s.left,
              top: s.top,
              fontSize: s.size,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          >
            ✦
          </span>
        ))}

        {/* Escurece levemente topo e base para o conteúdo respirar */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35" />
      </div>

      {/* Pisca-pisca fixo no topo, por cima do conteúdo */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-[calc(env(safe-area-inset-top)+34px)]"
      >
        <Garland kind="wire" />
        <Garland kind={0} />
        <Garland kind={1} />
      </div>
    </>
  );
}
