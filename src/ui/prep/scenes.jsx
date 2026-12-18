import React from 'react';
import { m } from 'framer-motion';

/*
 * Hand-drawn SVG scenes for each preparation stage (viewBox 360×220).
 * Framer Motion handles staged entrances; ambient loops (steam, bubbles, drips, sparkles) are CSS
 * classes so they stay cheap and stop under prefers-reduced-motion.
 */

const PALE = '#F8EDB0';
const GOLD = '#F2BE3A';
const DEEP = '#D08B1C';

export function Defs() {
  return (
    <defs>
      <radialGradient id="pe-chip" cx="40%" cy="35%" r="70%">
        <stop offset="0" stopColor="#FCEBAA" /><stop offset=".6" stopColor="#F0CA5C" /><stop offset="1" stopColor="#D4A03A" />
      </radialGradient>
      <linearGradient id="pe-pack" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F59E0B" /><stop offset=".55" stopColor="#EA580C" /><stop offset="1" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id="pe-oil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FAD47A" /><stop offset="1" stopColor="#E0A23A" />
      </linearGradient>
      <linearGradient id="pe-steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F1F3F5" /><stop offset="1" stopColor="#C9CFD6" />
      </linearGradient>
      <linearGradient id="pe-blade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#E5E7EB" /><stop offset="1" stopColor="#9CA3AF" />
      </linearGradient>
      <clipPath id="pe-window"><circle cx="0" cy="8" r="27" /></clipPath>
    </defs>
  );
}

/* Seed star in the middle of a Nendran slice: a ring of tiny seeds around a soft centre. */
const SEEDS = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]);
function SeedStar({ r, color, opacity }) {
  return (
    <g opacity={opacity}>
      <circle r={r * 0.12} fill={color} />
      {SEEDS.map(([c, n], i) => <circle key={i} cx={c * r * 0.26} cy={n * r * 0.26} r={r * 0.055} fill={color} />)}
    </g>
  );
}

/** A fried banana chip: slightly oval golden slice with a rim and the seed star. */
function Chip({ r = 12, fill = 'url(#pe-chip)' }) {
  return (
    <g>
      <ellipse rx={r} ry={r * 0.92} fill={fill} stroke="#B07A1E" strokeOpacity=".55" strokeWidth="1.1" />
      <ellipse rx={r * 0.72} ry={r * 0.66} fill="none" stroke="#9A5A0C" strokeOpacity=".16" strokeWidth="1" />
      <SeedStar r={r} color="#7A4A0E" opacity=".45" />
      <ellipse cx={-r * 0.38} cy={-r * 0.4} rx={r * 0.28} ry={r * 0.12} fill="#fff" opacity=".35" transform={`rotate(-30 ${-r * 0.38} ${-r * 0.4})`} />
    </g>
  );
}

/** A raw Nendran slice: pale cream disc with a faint green-edged rim and seed star. */
function Slice({ r = 11 }) {
  return (
    <g>
      <circle r={r} fill="#F7F1D4" stroke="#C9D08A" strokeWidth="1.6" />
      <circle r={r * 0.7} fill="#FBF6E0" />
      <SeedStar r={r} color="#8A7A3A" opacity=".55" />
    </g>
  );
}

/**
 * The real Malabar Hot Chips packet artwork (origin = centre, about 112×157).
 * The printed "NET WT" badge is covered with the weight actually ordered, and a price tag sits below.
 */
const PACKET_ART = '/story/packet-classic.png';
export function BrandedPacket({ weight, price, muted = false, tag = true }) {
  return (
    <g style={muted ? { filter: 'grayscale(1)', opacity: 0.55 } : undefined}>
      <ellipse cx="0" cy="80" rx="50" ry="5" fill="#7C2D12" opacity=".12" />
      <image href={PACKET_ART} x="-56" y="-78" width="112" height="157" preserveAspectRatio="xMidYMid meet" />
      <circle cx="-38.6" cy="47.3" r="7.6" fill="#FBF7EC" stroke="#C9972B" strokeWidth="1.1" />
      <text x="-38.6" y="45.6" textAnchor="middle" fontSize="2.6" fontWeight="800" letterSpacing=".2" fill="#2A241C" fontFamily="system-ui, sans-serif">NET WT</text>
      <text x="-38.6" y="50.6" textAnchor="middle" fontSize="4.4" fontWeight="800" fill="#2A241C" fontFamily="Georgia, serif">{weight}</text>
      {tag && price ? (
        <g transform="translate(0 92)">
          <rect x="-34" y="-8" width="68" height="16" rx="8" fill="#1F4D3A" />
          <text x="0" y="3.4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FBF7EC" fontFamily="system-ui, sans-serif">{`${weight} · ${price}`}</text>
        </g>
      ) : null}
    </g>
  );
}

const spring = { type: 'spring', stiffness: 140, damping: 16 };

/* ---------- 1. Order confirmed ---------- */
export function ConfirmedScene({ weight, price, reduce }) {
  return (
    <>
      <circle cx="180" cy="112" r="88" fill="#FEF3C7" />
      <g className="pe-sparkles">
        {[[92, 54], [268, 60], [96, 170], [272, 168], [180, 20]].map(([x, y], i) => (
          <path key={i} className="pe-twinkle" style={{ animationDelay: `${i * 0.35}s` }} d={`M${x} ${y - 7}q1.5 5.5 7 7q-5.5 1.5 -7 7q-1.5 -5.5 -7 -7q5.5 -1.5 7 -7z`} fill="#F59E0B" />
        ))}
      </g>
      <g transform="translate(180 112)">
        <m.g initial={reduce ? false : { scale: 0.55, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...spring, stiffness: 120 }}>
          <BrandedPacket weight={weight} price={price} />
        </m.g>
      </g>
      <g transform="translate(232 52)">
        <m.g initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: reduce ? 0 : 0.45 }}>
          <circle r="17" fill="#16A34A" stroke="#fff" strokeWidth="3" />
          <path d="M-7 0l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </m.g>
      </g>
    </>
  );
}

/* ---------- 2. Slicing ---------- */
const TRAY_SLOTS = [[250, 160], [276, 160], [302, 160], [328, 160], [263, 180], [289, 180], [315, 180], [276, 142]];

export function SlicingScene({ reduce }) {
  return (
    <>
      <ellipse cx="180" cy="200" rx="160" ry="10" fill="#7C2D12" opacity=".08" />
      {/* cutting board */}
      <rect x="22" y="128" width="200" height="50" rx="14" fill="#C98B4B" />
      <rect x="22" y="128" width="200" height="44" rx="14" fill="#DDA463" />
      <circle cx="40" cy="150" r="5" fill="#B87736" />
      {/* banana fruit with opening peel */}
      <path d="M52 144c26-22 78-24 108-6-28-6-76-2-104 16z" fill="#F7F1D4" stroke="#D8CF98" strokeWidth="2" />
      <m.path d="M52 144c22-26 72-32 104-14-28-4-74 0-102 18z" fill="#6AAA30" stroke="#3F7E1E" strokeWidth="2"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        initial={reduce ? false : { rotate: 0 }} animate={{ rotate: -24 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      <m.path d="M54 150c24 10 66 10 98-6-26 16-70 22-100 12z" fill="#5C9C2A" stroke="#386E1A" strokeWidth="2"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 0%' }}
        initial={reduce ? false : { rotate: 0 }} animate={{ rotate: 18 }} transition={{ duration: 0.9, ease: 'easeOut', delay: 0.1 }} />
      <path d="M46 146l-10 4" stroke="#3E5A18" strokeWidth="5" strokeLinecap="round" />
      {/* knife */}
      <m.g animate={reduce ? undefined : { y: [0, 18, 0] }} transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}>
        <path d="M168 84l24 0 0 46c-10 4-20 2-24-4z" fill="url(#pe-blade)" stroke="#6B7280" strokeWidth="1.2" />
        <rect x="170" y="56" width="20" height="30" rx="6" fill="#7C2D12" />
        <circle cx="180" cy="66" r="2.2" fill="#FDE68A" /><circle cx="180" cy="77" r="2.2" fill="#FDE68A" />
      </m.g>
      {/* prep tray */}
      <rect x="232" y="134" width="114" height="62" rx="10" fill="url(#pe-steel)" stroke="#AEB6C0" strokeWidth="2" />
      {/* slices travel from the knife into the tray, one after another */}
      {TRAY_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g
            initial={reduce ? false : { x: 180 - x, y: 136 - y, opacity: 0, scale: 0.4 }}
            animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            transition={{ ...spring, delay: reduce ? 0 : 0.9 + i * 0.32 }}
          >
            <Slice r={11} />
          </m.g>
        </g>
      ))}
    </>
  );
}

/* ---------- 3. Frying ---------- */
const PAN_SLOTS = [[130, 128], [160, 120], [192, 124], [222, 130], [146, 146], [178, 142], [210, 148], [240, 144], [118, 144]];
const BUBBLES = [[124, 136], [150, 132], [176, 130], [204, 136], [232, 138], [140, 152], [196, 154], [222, 152], [168, 156], [252, 140], [110, 140]];

export function FryingScene({ reduce }) {
  return (
    <>
      {/* flames */}
      <g className="pe-flames">
        {[150, 180, 210].map((x, i) => (
          <path key={x} className="pe-flame" style={{ animationDelay: `${i * 0.2}s` }} d={`M${x} 206c-8-6-8-16 0-26 8 10 8 20 0 26z`} fill="#F97316" />
        ))}
      </g>
      {/* steam */}
      <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
        {[140, 180, 220].map((x, i) => (
          <path key={x} className="pe-steam" style={{ animationDelay: `${i * 0.6}s` }} d={`M${x} 92c-10-10 10-18 0-30`} />
        ))}
      </g>
      {/* pan */}
      <rect x="286" y="132" width="70" height="14" rx="7" fill="#3B2F2A" transform="rotate(-6 286 139)" />
      <ellipse cx="180" cy="140" rx="122" ry="46" fill="#2F2A26" />
      <ellipse cx="180" cy="136" rx="106" ry="34" fill="url(#pe-oil)" />
      <ellipse cx="160" cy="126" rx="50" ry="8" fill="#fff" opacity=".18" />
      {/* bubbles rising through the oil */}
      {BUBBLES.map(([x, y], i) => (
        <circle key={i} className="pe-bubble" style={{ animationDelay: `${(i * 0.37) % 1.8}s` }} cx={x} cy={y} r={2 + (i % 3)} fill="#FFF7D6" opacity=".8" />
      ))}
      {/* slices turn from pale to golden while frying */}
      {PAN_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g
            initial={reduce ? false : { y: -60, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { y: [ -60, 0, -1.5, 0 ], opacity: 1 }}
            transition={{ duration: 1.2, delay: reduce ? 0 : i * 0.15, times: [0, 0.55, 0.8, 1] }}
          >
            <m.circle r="13" initial={reduce ? false : { fill: PALE }} animate={{ fill: [PALE, '#F5DA86', GOLD, DEEP] }}
              transition={{ duration: reduce ? 0 : 9, delay: reduce ? 0 : 1 + i * 0.25, times: [0, 0.35, 0.75, 1] }} />
            <circle r="8" fill="none" stroke="#9A5A0C" strokeOpacity=".18" strokeWidth="1.1" />
            <SeedStar r={13} color="#7A4A0E" opacity=".4" />
          </m.g>
        </g>
      ))}
    </>
  );
}

/* ---------- 4. Draining & seasoning ---------- */
const DRAIN_SLOTS = [[110, 112], [136, 108], [162, 110], [188, 108], [214, 112], [124, 124], [150, 122], [176, 124], [202, 122]];
const SPRINKLES = Array.from({ length: 22 }, (_, i) => ({
  x: 238 + ((i * 7) % 18) - 9,
  dx: -((i * 37) % 120) - 10,
  color: ['#FFFFFF', '#F4EFE2', '#FFFFFF', '#E9E1CC'][i % 4],
  delay: (i * 0.13) % 1.6,
}));

export function SeasoningScene({ reduce }) {
  return (
    <>
      {/* draining tray on legs, with a drip pan below */}
      <rect x="84" y="182" width="172" height="16" rx="8" fill="#D9DEE4" />
      <path d="M96 140l-6 44M244 140l6 44" stroke="#9CA3AF" strokeWidth="4" strokeLinecap="round" />
      <rect x="84" y="118" width="172" height="24" rx="10" fill="url(#pe-steel)" stroke="#AEB6C0" strokeWidth="2" />
      <g stroke="#AEB6C0" strokeWidth="1.2">
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${96 + i * 11} 122v16`} />)}
      </g>
      {/* oil dripping away */}
      {[110, 140, 168, 196, 226].map((x, i) => (
        <path key={x} className="pe-drip" style={{ animationDelay: `${i * 0.45}s` }} d={`M${x} 146c-3 5-3 8 0 9 3-1 3-4 0-9z`} fill="#E0A23A" />
      ))}
      {/* fried chips land on the tray */}
      {DRAIN_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g initial={reduce ? false : { y: -110, opacity: 0, rotate: -40 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ ...spring, delay: reduce ? 0 : i * 0.12 }}>
            <Chip r={13} />
          </m.g>
        </g>
      ))}
      {/* seasoning shaker */}
      <m.g style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}
        animate={reduce ? undefined : { rotate: [-10, 12, -10] }} initial={{ rotate: 0 }}
        transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}>
        <g transform="translate(250 30)">
          <rect x="-14" y="0" width="28" height="40" rx="8" fill="#FFFFFF" stroke="#C9972B" strokeWidth="2" />
          <rect x="-16" y="36" width="32" height="12" rx="4" fill="#1F4D3A" />
          <circle cx="-6" cy="44" r="1.6" fill="#FDE68A" /><circle cx="0" cy="44" r="1.6" fill="#FDE68A" /><circle cx="6" cy="44" r="1.6" fill="#FDE68A" />
          <text x="0" y="24" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1F4D3A" fontFamily="system-ui, sans-serif">SALT</text>
        </g>
      </m.g>
      {/* seasoning particles */}
      {SPRINKLES.map((p, i) => (
        <circle key={i} className="pe-sprinkle" cx={p.x} cy="74" r="1.9" fill={p.color} stroke="#C9B98A" strokeWidth=".5"
          style={{ animationDelay: `${p.delay}s`, '--dx': `${p.dx}px` }} />
      ))}
    </>
  );
}

/* ---------- 5. Packing ---------- */
const PACK_X = 286; const PACK_Y = 122;
const PACK_DROPS = [-18, 6, -6, 16, -12, 10, 0, -2];

export function PackingScene({ weight, price, reduce }) {
  const chipsDone = reduce ? 0 : 0.4 + PACK_DROPS.length * 0.22;
  return (
    <>
      <ellipse cx="180" cy="204" rx="150" ry="8" fill="#7C2D12" opacity=".08" />
      {/* banana leaf under the bowl */}
      <path d="M18 186c40-26 120-30 176-6-50 14-128 18-176 6z" fill="#3F7E1E" />
      <path d="M24 185c50-10 110-12 164-5" stroke="#8CC152" strokeWidth="1.4" fill="none" opacity=".7" />
      {/* bowl of salted chips */}
      <path d="M30 150c0 30 34 46 76 46s76-16 76-46z" fill="#A8502A" />
      <path d="M40 158c10 22 36 32 66 32" stroke="#fff" strokeOpacity=".14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="106" cy="150" rx="76" ry="14" fill="#6B2A12" />
      {[[72, 146], [96, 141], [122, 143], [146, 147], [84, 134], [110, 131], [134, 135], [100, 122]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><Chip r={12} /></g>
      ))}
      {/* chips arc from the bowl and drop in through the open top, behind the packet front */}
      {PACK_DROPS.map((dx, i) => (
        <g key={i} transform={`translate(${PACK_X + dx} ${PACK_Y - 40})`}>
          <m.g
            initial={reduce ? false : { x: 106 - PACK_X - dx, y: 130 - PACK_Y + 40, opacity: 0 }}
            animate={reduce ? { opacity: 0 } : { x: [106 - PACK_X - dx, (106 - PACK_X - dx) / 2, 0], y: [130 - PACK_Y + 40, -78 - (i % 3) * 8, 26], opacity: [0, 1, 1] }}
            transition={{ duration: 1, delay: reduce ? 0 : 0.3 + i * 0.22, ease: 'easeOut' }}
          >
            <Chip r={11} />
          </m.g>
        </g>
      ))}
      <g transform={`translate(${PACK_X} ${PACK_Y})`}>
        <BrandedPacket weight={weight} price={price} tag={false} />
        {/* heat-seal flash along the top crimp */}
        <m.rect x="-48" y="-79" width="96" height="14" rx="3" fill="#FFF3C4"
          initial={reduce ? false : { opacity: 0, scaleX: 0 }} animate={reduce ? { opacity: 0 } : { opacity: [0, 0.9, 0], scaleX: [0, 1, 1] }}
          style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }}
          transition={{ duration: 0.9, delay: chipsDone, ease: 'easeInOut' }} />
      </g>
      {/* price tag pops in once sealed */}
      <m.g initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: chipsDone + 0.7, duration: 0.4 }}>
        <g transform={`translate(${PACK_X} 210)`}>
          <rect x="-34" y="-8" width="68" height="16" rx="8" fill="#1F4D3A" />
          <text x="0" y="3.4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FBF7EC" fontFamily="system-ui, sans-serif">{`${weight} · ${price}`}</text>
        </g>
      </m.g>
    </>
  );
}

/* ---------- 6. Ready ---------- */
const BURST = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { x: Math.cos(a) * 120, y: Math.sin(a) * 84, color: ['#F59E0B', '#EA580C', '#FDE68A', '#16A34A'][i % 4], r: 3 + (i % 3) };
});

export function ReadyScene({ weight, price, reduce }) {
  return (
    <>
      <circle cx="180" cy="112" r="92" fill="#FEF3C7" />
      <circle cx="180" cy="112" r="70" fill="#FDE68A" opacity=".6" className="pe-glow" />
      {!reduce && BURST.map((p, i) => (
        <m.circle key={i} cx="180" cy="112" r={p.r} fill={p.color}
          initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: p.x, y: p.y, opacity: [0, 1, 0] }}
          transition={{ duration: 1.3, delay: 0.25 + (i % 4) * 0.05, ease: 'easeOut' }} />
      ))}
      {[[86, 48], [276, 52], [70, 160], [290, 166]].map(([x, y], i) => (
        <path key={i} className="pe-twinkle" style={{ animationDelay: `${i * 0.3}s` }} d={`M${x} ${y - 8}q1.7 6.3 8 8q-6.3 1.7 -8 8q-1.7 -6.3 -8 -8q6.3 -1.7 8 -8z`} fill="#F59E0B" />
      ))}
      <g transform="translate(180 112)">
        <m.g initial={reduce ? false : { scale: 0.4, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 11 }}>
          <BrandedPacket weight={weight} price={price} />
        </m.g>
      </g>
    </>
  );
}

/* ---------- not started / stopped ---------- */
export function WaitingScene() {
  return (
    <>
      <circle cx="180" cy="112" r="80" fill="#F5EFE1" />
      <g transform="translate(180 112)">
        <path d="M-46 -58h92c5 45 5 100-4 138h-84c-9-38-9-93-4-138z" fill="none" stroke="#D6C9A8" strokeWidth="3" strokeDasharray="8 7" />
      </g>
      <g className="pe-hourglass" transform="translate(180 112)">
        <path d="M-14 -20h28M-14 20h28M-11 -20c0 12 11 14 11 20s-11 8-11 20M11 -20c0 12-11 14-11 20s11 8 11 20" fill="none" stroke="#A16207" strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  );
}

export function StoppedScene({ weight, price }) {
  return (
    <>
      <circle cx="180" cy="112" r="80" fill="#F5EFE1" />
      <g transform="translate(180 112)"><BrandedPacket weight={weight} price={price} muted /></g>
      <g transform="translate(228 56)">
        <circle r="17" fill="#B91C1C" stroke="#fff" strokeWidth="3" />
        <path d="M-6 -6l12 12M6 -6l-12 12" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    </>
  );
}
