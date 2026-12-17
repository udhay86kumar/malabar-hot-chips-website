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
        <stop offset="0" stopColor="#FDE68A" /><stop offset=".6" stopColor={GOLD} /><stop offset="1" stopColor="#C98314" />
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

/** A fried chip (golden disc with a ridge ring). */
function Chip({ r = 12, fill = 'url(#pe-chip)' }) {
  return (
    <g>
      <circle r={r} fill={fill} />
      <circle r={r * 0.62} fill="none" stroke="#9A5A0C" strokeOpacity=".28" strokeWidth="1.4" />
      <circle cx={-r * 0.3} cy={-r * 0.25} r={r * 0.08} fill="#9A5A0C" opacity=".35" />
    </g>
  );
}

/** A raw banana slice (cream disc with seed dots). */
function Slice({ r = 11 }) {
  return (
    <g>
      <circle r={r} fill="#FFF6D2" stroke="#EAD58A" strokeWidth="1.5" />
      <circle r={r * 0.18} fill="#C9B26A" opacity=".55" />
      <circle cx={r * 0.35} cy={-r * 0.2} r={r * 0.07} fill="#8A7A3A" opacity=".5" />
      <circle cx={-r * 0.3} cy={-r * 0.25} r={r * 0.07} fill="#8A7A3A" opacity=".5" />
      <circle cx={0} cy={r * 0.38} r={r * 0.07} fill="#8A7A3A" opacity=".5" />
    </g>
  );
}

/** Branded, sealed Fresh Banana Chips packet with a window and label. Origin = centre. */
export function BrandedPacket({ weight, price, muted = false }) {
  return (
    <g style={muted ? { filter: 'grayscale(1)', opacity: 0.55 } : undefined}>
      <path d="M-46 -70 l8 -8 8 8 8 -8 8 8 8 -8 8 8 8 -8 8 8 8 -8 8 8 8 -8 8 8 v12 h-92z" fill="#9A3412" />
      <path d="M-46 -58 h92 c5 45 5 100 -4 138 h-84 c-9 -38 -9 -93 -4 -138z" fill="url(#pe-pack)" />
      <path d="M-32 -50 c-3 40 -2 85 4 118" stroke="#fff" strokeOpacity=".22" strokeWidth="6" strokeLinecap="round" fill="none" />
      <rect x="-38" y="-48" width="76" height="20" rx="10" fill="#FFF7E0" />
      <text x="0" y="-34.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#9A3412" fontFamily="system-ui, sans-serif" textLength="64" lengthAdjust="spacingAndGlyphs">FRESH BANANA</text>
      <circle cx="0" cy="8" r="30" fill="#FFF7E0" />
      <g clipPath="url(#pe-window)">
        <rect x="-30" y="-22" width="60" height="60" fill="#FDE68A" />
        <g transform="translate(-10 0)"><Chip r={13} /></g>
        <g transform="translate(11 -4)"><Chip r={12} /></g>
        <g transform="translate(-2 18)"><Chip r={12} /></g>
        <g transform="translate(16 18)"><Chip r={10} /></g>
      </g>
      <text x="0" y="56" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFF7E0" fontFamily="system-ui, sans-serif">CHIPS</text>
      <rect x="-30" y="62" width="60" height="16" rx="8" fill="#7C2D12" opacity=".9" />
      <text x="0" y="73.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFF7E0" fontFamily="system-ui, sans-serif">{`${weight} · ${price}`}</text>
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
      <path d="M52 144c26-22 78-24 108-6-28-6-76-2-104 16z" fill="#FFF3C4" stroke="#EAD58A" strokeWidth="2" />
      <m.path d="M52 144c22-26 72-32 104-14-28-4-74 0-102 18z" fill="#F7D046" stroke="#D9A81E" strokeWidth="2"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        initial={reduce ? false : { rotate: 0 }} animate={{ rotate: -24 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      <m.path d="M54 150c24 10 66 10 98-6-26 16-70 22-100 12z" fill="#EFC23A" stroke="#D9A81E" strokeWidth="2"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 0%' }}
        initial={reduce ? false : { rotate: 0 }} animate={{ rotate: 18 }} transition={{ duration: 0.9, ease: 'easeOut', delay: 0.1 }} />
      <path d="M46 146l-10 4" stroke="#7C5A12" strokeWidth="5" strokeLinecap="round" />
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
            <circle r="8" fill="none" stroke="#9A5A0C" strokeOpacity=".22" strokeWidth="1.3" />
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
  color: ['#DC2626', '#B45309', '#F97316', '#7C2D12'][i % 4],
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
          <rect x="-14" y="0" width="28" height="40" rx="8" fill="#FFF7E0" stroke="#EAB308" strokeWidth="2" />
          <rect x="-16" y="36" width="32" height="12" rx="4" fill="#B45309" />
          <circle cx="-6" cy="44" r="1.6" fill="#FDE68A" /><circle cx="0" cy="44" r="1.6" fill="#FDE68A" /><circle cx="6" cy="44" r="1.6" fill="#FDE68A" />
          <text x="0" y="24" textAnchor="middle" fontSize="8" fontWeight="800" fill="#B45309" fontFamily="system-ui, sans-serif">MASALA</text>
        </g>
      </m.g>
      {/* seasoning particles */}
      {SPRINKLES.map((p, i) => (
        <circle key={i} className="pe-sprinkle" cx={p.x} cy="74" r="1.8" fill={p.color}
          style={{ animationDelay: `${p.delay}s`, '--dx': `${p.dx}px` }} />
      ))}
    </>
  );
}

/* ---------- 5. Packing ---------- */
const PACK_SLOTS = [[252, 160], [276, 164], [300, 160], [262, 140], [288, 142], [274, 120], [298, 124], [256, 118]];

export function PackingScene({ weight, price, reduce }) {
  const chipsDone = reduce ? 0 : 0.4 + PACK_SLOTS.length * 0.22;
  return (
    <>
      <ellipse cx="180" cy="204" rx="150" ry="8" fill="#7C2D12" opacity=".08" />
      {/* bowl of seasoned chips */}
      <path d="M30 150c0 30 34 46 76 46s76-16 76-46z" fill="#B4532A" />
      <ellipse cx="106" cy="150" rx="76" ry="14" fill="#5B1F0B" />
      {[[80, 144], [104, 140], [128, 144], [92, 134], [116, 132]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><Chip r={12} /></g>
      ))}
      {/* transparent packet */}
      <path d="M232 40h92c6 50 6 112-4 160h-84c-10-48-10-110-4-160z" fill="rgba(255,250,235,.55)" stroke="#E8B04A" strokeWidth="2.5" />
      <path d="M244 52c-4 40-3 90 4 136" stroke="#fff" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* chips arc from the bowl into the packet */}
      {PACK_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g
            initial={reduce ? false : { x: 106 - x, y: 140 - y, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { x: [106 - x, (106 - x) / 2, 0], y: [140 - y, -70 - (i % 3) * 10, 0], opacity: [0, 1, 1] }}
            transition={{ duration: 0.9, delay: reduce ? 0 : 0.3 + i * 0.22, ease: 'easeOut' }}
          >
            <Chip r={12} />
          </m.g>
        </g>
      ))}
      {/* seal strip closes the packet */}
      <m.rect x="228" y="30" width="100" height="16" rx="4" fill="#EA580C"
        style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }}
        initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, delay: chipsDone, ease: 'easeInOut' }} />
      <m.path d="M228 30l6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6v4h-100z" fill="#C2410C"
        initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: chipsDone + 0.5 }} />
      {/* label */}
      <m.g initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: chipsDone + 0.7, duration: 0.4 }}>
        <rect x="238" y="72" width="80" height="34" rx="8" fill="#FFF7E0" stroke="#EAB308" />
        <text x="278" y="86" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#9A3412" fontFamily="system-ui, sans-serif">Fresh Banana Chips</text>
        <text x="278" y="99" textAnchor="middle" fontSize="9" fontWeight="700" fill="#7C2D12" fontFamily="system-ui, sans-serif">{`${weight} · ${price}`}</text>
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
