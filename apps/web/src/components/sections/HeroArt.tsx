/**
 * Illustration originale du héros : des marches ascendantes (croissance) reliées par un réseau
 * de points (unité), avec un point doré au sommet (le « rêve en action »). Purement décorative,
 * SVG inline léger, aucune personne ni emblème.
 */
const STEPS = [
  { x: 84, h: 70 },
  { x: 152, h: 115 },
  { x: 220, h: 165 },
  { x: 288, h: 220 },
  { x: 356, h: 285 },
];
const BASE = 410;
const W = 56;

/** Points de la « chaîne » : posés au-dessus de chaque marche. */
const chain = STEPS.map((s) => ({ x: s.x + W / 2, y: BASE - s.h - 36 }));
const extras = [
  { x: 56, y: 215 },
  { x: 140, y: 150 },
  { x: 232, y: 108 },
  { x: 318, y: 58 },
  { x: 438, y: 166 },
  { x: 432, y: 268 },
];
const nodes = [...chain, ...extras];
/** Liaisons (indices dans `nodes`). 0-4 : chaîne ; 5-10 : points secondaires. */
const edges: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [5, 0],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 4],
  [6, 1],
  [7, 2],
  [9, 4],
  [10, 9],
  [10, 3],
];

export function HeroArt({ className = '' }: { className?: string }) {
  const top = chain[chain.length - 1]!;
  return (
    <svg
      viewBox="0 0 500 440"
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <defs>
        <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38bdf8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="ha-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4c542" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f4c542" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="ha-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4c542" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f4c542" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Anneaux concentriques */}
      <g fill="none" stroke="#fff" strokeOpacity="0.1">
        <circle cx="250" cy="230" r="205" />
        <circle cx="250" cy="230" r="150" />
        <circle cx="250" cy="230" r="95" />
      </g>
      <circle
        cx="250"
        cy="230"
        r="178"
        fill="none"
        stroke="#38bdf8"
        strokeOpacity="0.4"
        strokeDasharray="2 9"
        strokeLinecap="round"
      />

      {/* Marches */}
      {STEPS.map((s, i) => {
        const last = i === STEPS.length - 1;
        return (
          <g key={s.x}>
            <rect
              x={s.x}
              y={BASE - s.h}
              width={W}
              height={s.h}
              rx="12"
              fill="#fff"
              fillOpacity="0.06"
              stroke="#fff"
              strokeOpacity="0.16"
            />
            <rect
              x={s.x}
              y={BASE - s.h}
              width={W}
              height={s.h}
              rx="12"
              fill={last ? 'url(#ha-gold)' : 'url(#ha-sky)'}
              fillOpacity={last ? 0.35 : 0.3}
            />
            <rect
              x={s.x + 10}
              y={BASE - s.h + 10}
              width={W - 20}
              height="5"
              rx="2.5"
              fill={last ? '#f4c542' : '#38bdf8'}
            />
          </g>
        );
      })}
      <line x1="40" y1={BASE} x2="460" y2={BASE} stroke="#fff" strokeOpacity="0.22" />

      {/* Liaisons */}
      <g stroke="#fff" strokeOpacity="0.3" strokeWidth="1.25">
        {edges.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={nodes[a]!.x} y1={nodes[a]!.y} x2={nodes[b]!.x} y2={nodes[b]!.y} />
        ))}
      </g>
      <polyline
        points={chain.map((n) => `${n.x},${n.y}`).join(' ')}
        fill="none"
        stroke="#f4c542"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 7"
      />

      {/* Points secondaires (légère dérive) */}
      {extras.map((n, i) => (
        <circle
          key={`${n.x}-${n.y}`}
          cx={n.x}
          cy={n.y}
          r={i % 2 ? 6 : 8}
          fill="#fff"
          fillOpacity="0.85"
          className={i % 2 ? 'art-drift art-drift-slow' : 'art-drift'}
          style={{ animationDelay: `${-i * 1.3}s` }}
        />
      ))}
      {/* Points de la chaîne */}
      {chain.slice(0, -1).map((n) => (
        <circle key={n.x} cx={n.x} cy={n.y} r="9" fill="#38bdf8" stroke="#12345a" strokeWidth="3" />
      ))}

      {/* Sommet : le rêve en action */}
      <circle cx={top.x} cy={top.y} r="46" fill="url(#ha-glow)" />
      <circle
        cx={top.x}
        cy={top.y}
        r="16"
        fill="none"
        stroke="#f4c542"
        strokeWidth="2"
        className="art-halo"
      />
      <circle cx={top.x} cy={top.y} r="14" fill="#f4c542" stroke="#12345a" strokeWidth="3" />
    </svg>
  );
}
