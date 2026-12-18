import React from 'react';
import { m } from 'framer-motion';

/*
 * Hand-drawn SVG scenes for each preparation stage (viewBox 360×220).
 * Framer Motion handles staged entrances; ambient loops (steam, bubbles, drips, sparkles) are CSS
 * classes so they stay cheap and stop under prefers-reduced-motion.
 */

const PALE = '#F8EDB0';
const GOLD = '#F2BE3A';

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
      {/* kitchen */}
      <linearGradient id="pe-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FCF5E3" /><stop offset="1" stopColor="#F3E3BF" /></linearGradient>
      <linearGradient id="pe-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BFE3F0" /><stop offset=".75" stopColor="#F3EFD6" /><stop offset="1" stopColor="#FBE3A8" /></linearGradient>
      <linearGradient id="pe-counter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9774A" /><stop offset=".25" stopColor="#D59C66" /><stop offset="1" stopColor="#C4834F" /></linearGradient>
      <linearGradient id="pe-counterFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E4E27" /><stop offset="1" stopColor="#6A361A" /></linearGradient>
      <radialGradient id="pe-light" cx="15%" cy="10%" r="80%"><stop offset="0" stopColor="#FFF9E6" stopOpacity=".55" /><stop offset="1" stopColor="#FFF9E6" stopOpacity="0" /></radialGradient>
      <linearGradient id="pe-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9B57A" /><stop offset=".55" stopColor="#D69A5C" /><stop offset="1" stopColor="#B97A40" /></linearGradient>
      <linearGradient id="pe-woodSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9672F" /><stop offset="1" stopColor="#7E4A1F" /></linearGradient>
      <linearGradient id="pe-steel2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FAFBFC" /><stop offset=".45" stopColor="#D5DAE0" /><stop offset=".55" stopColor="#EEF1F4" /><stop offset="1" stopColor="#A9B1BB" /></linearGradient>
      <radialGradient id="pe-iron" cx="45%" cy="20%" r="85%"><stop offset="0" stopColor="#5A4E47" /><stop offset=".6" stopColor="#2F2724" /><stop offset="1" stopColor="#171210" /></radialGradient>
      <radialGradient id="pe-oil2" cx="42%" cy="35%" r="70%"><stop offset="0" stopColor="#FCE6A0" /><stop offset=".6" stopColor="#EDB850" /><stop offset="1" stopColor="#C98A26" /></radialGradient>
      <radialGradient id="pe-terra" cx="35%" cy="25%" r="85%"><stop offset="0" stopColor="#D9844F" /><stop offset=".55" stopColor="#B05A2C" /><stop offset="1" stopColor="#7A3516" /></radialGradient>
      <linearGradient id="pe-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7DBA3E" /><stop offset=".5" stopColor="#3F8A2A" /><stop offset="1" stopColor="#2A6418" /></linearGradient>
      <radialGradient id="pe-brass" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#FBE29A" /><stop offset=".55" stopColor="#D6A23A" /><stop offset="1" stopColor="#8E6418" /></radialGradient>
      <radialGradient id="pe-flesh" cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#FFFBEA" /><stop offset="1" stopColor="#EADFB0" /></radialGradient>
      <radialGradient id="pe-limb" cx="38%" cy="32%" r="70%"><stop offset="0" stopColor="#D2EE8E" /><stop offset=".55" stopColor="#7DBA3E" /><stop offset="1" stopColor="#3C7420" /></radialGradient>
      <filter id="pe-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3" /></filter>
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

/* ---------- Kerala kitchen + Kunju, shared by the cooking scenes ---------- */
/* Kunju poses are images from brand/mascot/generate.js (viewBox -200 -210 600 420) drawn at 0.32 scale,
 * standing on the counter with his sandals at y≈186. Hand position in the scene: (cx + .32·kx, 131.2 + .32·ky). */
const KUNJU = (pose) => `/img/kunju/cook-${pose}.svg`;
export const KUNJU_POSES = ['slice-body', 'plate', 'stir-body', 'salt-body', 'pack-watch', 'pack-done'];
/** Warm the browser cache so pose swaps never flash. */
export function usePreloadKunju() {
  React.useEffect(() => { KUNJU_POSES.forEach((p) => { const i = new Image(); i.src = KUNJU(p); }); }, []);
}
function Kunju({ pose, cx, className }) {
  return <image className={className} href={KUNJU(pose)} x={cx - 64} y="64" width="192" height="134.4" />;
}
/* ----- smooth working arm: drawn here and animated with SMIL so the path, hand and tool stay in lockstep ----- */
const SHOULDER = { R: [66, -12], L: [-66, -12] };
const toScene = (cx, [hx, hy]) => [cx + 0.32 * hx, 131.2 + 0.32 * hy];
const f1 = (n) => +n.toFixed(1);
const evenTimes = (n) => Array.from({ length: n }, (_, i) => f1(i / (n - 1) * 1000) / 1000);
/** A looping SMIL animation; `linear` for even circular motion, otherwise eased in and out between keyframes. */
function Loop({ attr, values, dur, times, linear, type }) {
  const n = values.length;
  const common = {
    attributeName: attr, values: values.join(';'), dur: `${dur}s`, repeatCount: 'indefinite',
    keyTimes: (times || evenTimes(n)).join(';'),
    calcMode: linear ? 'linear' : 'spline',
    ...(linear ? {} : { keySplines: Array(n - 1).fill('.45 0 .55 1').join(';') }),
  };
  return type ? <animateTransform type={type} {...common} /> : <animate {...common} />;
}
/** A path whose shape is animated through `ds` (all with the same commands). */
function MovingPath({ ds, motion, reduce, ...props }) {
  return <path d={ds[0]} {...props}>{!reduce && <Loop attr="d" values={ds} {...motion} />}</path>;
}
/** Kunju's arm (in his own coordinates) from shoulder to a moving fist, matching the generated character art. */
function MovingArm({ side, cx, hands, bend, motion, reduce }) {
  const [sx, sy] = SHOULDER[side];
  const ds = hands.map(([hx, hy]) => `M${sx} ${sy} Q${f1((sx + hx) / 2 + bend)} ${f1((sy + hy) / 2)} ${hx} ${hy}`);
  const stroke = { fill: 'none', strokeLinecap: 'round' };
  return (
    <g transform={`translate(${cx} 131.2) scale(.32)`} style={{ transformBox: 'view-box' }}>
      <MovingPath ds={ds} motion={motion} reduce={reduce} {...stroke} stroke="#4A8A24" strokeWidth="20" />
      <MovingPath ds={ds} motion={motion} reduce={reduce} {...stroke} stroke="#6AAA30" strokeWidth="16" />
      <MovingPath ds={ds} motion={motion} reduce={reduce} {...stroke} stroke="#3F7E1E" strokeWidth="5" opacity=".45" transform="translate(2.5 2.5)" />
      <MovingPath ds={ds} motion={motion} reduce={reduce} {...stroke} stroke="#D6F09A" strokeWidth="5" opacity=".75" transform="translate(-3 -3)" />
      <g transform={`translate(${hands[0][0]} ${hands[0][1]})`}>
        {!reduce && <Loop attr="transform" type="translate" values={hands.map((h) => h.join(' '))} {...motion} />}
        <ellipse rx="17" ry="16" fill="url(#pe-limb)" stroke="#4A8A24" strokeWidth="1.5" />
        <ellipse cx="-5" cy="-7" rx="6" ry="3.6" fill="#F6FFDC" opacity=".75" />
        <path d="M-9 -4h18M-9 4h18" stroke="#4A8A24" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}
/** Points of a tool shape, rotated by `angle` degrees and moved to the hand, as path data. */
function placed(cmds, [x, y], angle) {
  const a = angle * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
  return cmds.map(([cmd, ...pts]) => {
    const out = [];
    for (let i = 0; i < pts.length; i += 2) out.push(f1(x + pts[i] * c - pts[i + 1] * sn), f1(y + pts[i] * sn + pts[i + 1] * c));
    return cmd + out.join(' ');
  }).join(' ');
}

function Kitchen() {
  return (
    <>
      <rect width="360" height="152" fill="url(#pe-wall)" />
      {/* tiled dado with a temple-maroon band */}
      <rect y="104" width="360" height="48" fill="#F4E4BF" />
      <g stroke="#E2CB98" strokeWidth=".8">
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${i * 17} 106V152`} />)}
        <path d="M0 122H360M0 138H360" />
      </g>
      <rect y="101" width="360" height="3.5" fill="#7A1F2B" /><rect y="104.5" width="360" height="1.2" fill="#C9972B" />
      {/* window with coconut palms */}
      <rect x="18" y="10" width="84" height="80" rx="4" fill="#7A4A22" />
      <rect x="23" y="15" width="74" height="70" fill="url(#pe-sky)" />
      <path d="M23 70c14-8 30-10 44-6s22 2 30-4v25H23z" fill="#9CC77A" opacity=".8" />
      <path d="M36 85c2-18 6-36 16-50" stroke="#7A5634" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <g className="pe-sway" style={{ transformOrigin: '52px 35px' }}>
        {['M52 35c-8-8-20-8-26-2', 'M52 35c-4-10-2-18 4-22', 'M52 35c8-6 20-6 26 2', 'M52 35c10 2 16 8 18 16', 'M52 35c-10 2-16 8-18 16'].map((d) => (
          <path key={d} d={d} stroke="#3F7E1E" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        ))}
      </g>
      <path d="M84 85c-1-12-2-22-6-32" stroke="#7A5634" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <g className="pe-sway" style={{ transformOrigin: '78px 53px', animationDelay: '.7s' }}>
        {['M78 53c-6-6-14-6-18 0', 'M78 53c6-5 14-4 18 2', 'M78 53c0-7 3-12 8-14', 'M78 53c-7 2-11 7-12 12'].map((d) => (
          <path key={d} d={d} stroke="#4E8A26" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        ))}
      </g>
      <rect x="58.5" y="15" width="3" height="70" fill="#7A4A22" /><rect x="23" y="48.5" width="74" height="3" fill="#7A4A22" />
      <path d="M26 18l20 0-10 30z" fill="#fff" opacity=".18" />
      <rect x="14" y="89" width="92" height="5" rx="2" fill="#8E5A2E" />
      {/* shelf with a brass kindi, a jar of chips and a clay pot */}
      <path d="M268 74l6 10M342 74l-6 10" stroke="#7E4A1F" strokeWidth="3" strokeLinecap="round" />
      <rect x="258" y="68" width="94" height="6" rx="2" fill="url(#pe-wood)" />
      <ellipse cx="305" cy="80" rx="46" ry="3" fill="#7A4A22" opacity=".12" />
      <path d="M272 67c-9 0-11-6-9-11 2-6 7-8 9-8s7 2 9 8c2 5 0 11-9 11z" fill="url(#pe-brass)" />
      <path d="M268 48h8l-1-5h-6z" fill="#C9972B" /><path d="M281 55l7-6" stroke="#C9972B" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="295" y="45" width="22" height="23" rx="4" fill="#FFFDF4" opacity=".55" stroke="#D9C9A0" />
      {[[301, 61], [310, 60], [305, 54], [312, 52], [300, 52]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="#F0CA5C" stroke="#B07A1E" strokeWidth=".6" />)}
      <rect x="294" y="41" width="24" height="5" rx="2" fill="#1F4D3A" />
      <path d="M334 68c-8 0-10-5-9-10 1-4 4-6 9-6s8 2 9 6c1 5-1 10-9 10z" fill="url(#pe-terra)" /><rect x="329" y="49" width="10" height="4" rx="1.5" fill="#8E3B1C" />
      {/* warm window light */}
      <rect width="360" height="220" fill="url(#pe-light)" />
    </>
  );
}

function Counter() {
  return (
    <>
      <rect y="147" width="360" height="6" fill="#3A2412" opacity=".08" />
      <rect y="150" width="360" height="44" fill="url(#pe-counter)" />
      <g stroke="#8E5428" strokeOpacity=".16" fill="none">
        <path d="M0 160c80-3 150 3 240-1s90 2 120 0" /><path d="M0 176c70 2 160-4 250 0s80-2 110 0" /><path d="M30 187c60-2 120 2 200 0" />
      </g>
      <rect y="194" width="360" height="26" fill="url(#pe-counterFront)" />
      <rect y="194" width="360" height="1.4" fill="#F3D3A2" opacity=".6" />
    </>
  );
}

/** A chip lying flat, seen from above at an angle. */
function FlatChip({ r = 11, k = 0.6 }) {
  return <g transform={`scale(1 ${k})`}><Chip r={r} /></g>;
}
function Shadow({ cx, cy, rx, ry = 5, o = 0.22 }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#3A1E0A" opacity={o} filter="url(#pe-soft)" />;
}

/* ---------- 2. Slicing ---------- */
const TRAY_SLOTS = [[278, 170], [298, 168], [318, 170], [336, 172], [288, 180], [308, 180], [328, 181], [298, 172]];
const BLADE = [['M', 4, -4.5], ['L', 37, -4.5], ['Q', 44, -3, 42, 3], ['L', 4, 5], ['Z']];
const SPINE = [['M', 6, -3.4], ['L', 36, -3.4]];
const HANDLE = [['M', -13, -3.6], ['L', 5, -3.6], ['L', 5, 3.6], ['L', -13, 3.6], ['Z']];
const CHOP = { hands: [[108, 4], [114, 40], [108, 4]], angles: [14, 34, 14], motion: { dur: 0.9, times: [0, 0.38, 1] } };
function ChoppingArm({ cx, reduce }) {
  const pos = CHOP.hands.map((h) => toScene(cx, h));
  const shape = (cmds) => pos.map((p, i) => placed(cmds, p, CHOP.angles[i]));
  const mp = { motion: CHOP.motion, reduce };
  return (
    <>
      <MovingArm side="R" cx={cx} hands={CHOP.hands} bend={22} {...mp} />
      <MovingPath ds={shape(BLADE)} {...mp} fill="url(#pe-steel2)" stroke="#7B8590" strokeWidth=".9" />
      <MovingPath ds={shape(SPINE)} {...mp} stroke="#fff" strokeWidth="1" opacity=".8" />
      <MovingPath ds={shape(HANDLE)} {...mp} fill="#6B3A17" strokeLinejoin="round" stroke="#5A2E10" strokeWidth=".8" />
    </>
  );
}

export function SlicingScene({ reduce }) {
  return (
    <>
      <Kitchen />
      <Counter />
      <Shadow cx={62} cy={188} rx={30} />
      <Kunju pose="slice-body" cx={62} />
      {/* chopping board */}
      <Shadow cx={176} cy={188} rx={78} />
      <rect x="100" y="164" width="152" height="22" rx="10" fill="url(#pe-woodSide)" />
      <rect x="100" y="158" width="152" height="22" rx="10" fill="url(#pe-wood)" />
      <path d="M112 166c40-2 90 2 128-1M116 173c36 1 80-2 120 1" stroke="#9A5E2A" strokeOpacity=".22" fill="none" />
      <rect x="104" y="159.5" width="144" height="2" rx="1" fill="#FFE7BF" opacity=".55" />
      {/* a peeled raw Nendran: green peel opened under pale flesh */}
      <path d="M124 170c26 10 70 10 94-2l14 6c-6 4-18 6-26 4 10 4 4 6-6 4-30 2-60 0-76-12z" fill="#5C9C2A" stroke="#386E1A" strokeWidth="1.2" />
      <path d="M126 168c20-12 66-14 92-4-24 8-64 12-92 4z" fill="url(#pe-flesh)" stroke="#D8CF98" strokeWidth="1.2" />
      <path d="M140 163c20-5 46-6 66-2" stroke="#fff" strokeWidth="2" opacity=".6" fill="none" strokeLinecap="round" />
      <ellipse cx="126" cy="167" rx="2.6" ry="4.4" fill="#FBF6E0" stroke="#D8CF98" strokeWidth=".9" />
      <path d="M218 164l10-3" stroke="#3E5A18" strokeWidth="4" strokeLinecap="round" />
      {/* Kunju's arm brings the knife down through the banana and back up */}
      <ChoppingArm cx={62} reduce={reduce} />
      {/* steel tray */}
      <Shadow cx={306} cy={188} rx={46} />
      <rect x="262" y="162" width="88" height="25" rx="7" fill="#A9B1BB" />
      <rect x="262" y="158" width="88" height="25" rx="7" fill="url(#pe-steel2)" stroke="#AEB6C0" />
      <rect x="267" y="162" width="78" height="17" rx="5" fill="#E3E7EB" />
      {/* slices spin off the knife into the tray */}
      {TRAY_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g
            initial={reduce ? false : { x: 128 - x, y: 164 - y, opacity: 0, scale: 0.4, rotate: -90 }}
            animate={reduce ? { opacity: 1 } : { x: [128 - x, (128 - x) / 2, 0], y: [164 - y, -60 + (i % 3) * 8, 0], opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, delay: reduce ? 0 : 0.5 + i * 0.42, ease: 'easeOut' }}
          >
            <g transform="scale(1 .62)"><Slice r={10} /></g>
          </m.g>
        </g>
      ))}
    </>
  );
}

/* ---------- 3. Frying ---------- */
const PAN_X = 222; const PAN_Y = 150;
const PAN_SLOTS = [[180, 147], [206, 143], [234, 144], [260, 148], [192, 156], [220, 155], [248, 157], [276, 154], [166, 154]];
const BUBBLES = [[170, 150], [196, 148], [224, 150], [252, 152], [280, 150], [184, 160], [212, 162], [240, 162], [266, 160], [160, 146], [290, 146]];
const RIPPLES = [[186, 151], [236, 147], [262, 158], [206, 159], [280, 151]];
const PLATE_EDGE = [142, 120];
const STIR_N = 12;
const STIR = Array.from({ length: STIR_N + 1 }, (_, i) => (i % STIR_N) / STIR_N * Math.PI * 2);
function StirringArm({ cx, reduce }) {
  const hands = STIR.map((t) => [f1(110 + 12 * Math.cos(t)), f1(-30 + 8 * Math.sin(t))]);
  const heads = STIR.map((t) => [f1(PAN_X - 4 + 34 * Math.cos(t)), f1(PAN_Y - 1 + 5 * Math.sin(t))]);
  const grips = hands.map((h) => toScene(cx, h).map((v, i) => f1(v - (i ? 4 : 6))));
  const motion = { dur: 2.2, linear: true };
  const mp = { motion, reduce };
  const handle = grips.map((g, i) => `M${g[0]} ${g[1]} L${heads[i][0]} ${heads[i][1]}`);
  const head = heads.map(([x, y]) => `M${f1(x - 5)} ${y} A13 5 0 1 0 ${f1(x + 21)} ${y} A13 5 0 1 0 ${f1(x - 5)} ${y}`);
  const holes = heads.map(([x, y]) => `M${f1(x + 1)} ${y} L${f1(x + 15)} ${y}`);
  return (
    <>
      <MovingPath ds={handle} {...mp} stroke="#8A939C" strokeWidth="3" strokeLinecap="round" />
      <MovingPath ds={handle} {...mp} stroke="#E6EAEE" strokeWidth="1" strokeLinecap="round" />
      <MovingPath ds={head} {...mp} fill="url(#pe-steel2)" stroke="#7B8590" strokeWidth=".9" />
      <MovingPath ds={holes} {...mp} stroke="#7B8590" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.1 3.4" />
      <MovingArm side="R" cx={cx} hands={hands} bend={24} {...mp} />
    </>
  );
}

export function FryingScene({ reduce, phase = 'golden' }) {
  const pouring = phase === 'pan';
  return (
    <>
      <Kitchen />
      <Counter />
      {/* gas stove */}
      <Shadow cx={PAN_X} cy={196} rx={96} />
      <rect x="132" y="180" width="180" height="16" rx="5" fill="#2E3236" />
      <rect x="132" y="180" width="180" height="3" rx="1.5" fill="#5A6068" />
      {[150, 294].map((x) => <circle key={x} cx={x} cy="189" r="3.6" fill="#C9CED4" stroke="#7B8590" />)}
      <g className="pe-flames">
        {[196, 222, 248].map((x, i) => (
          <path key={x} className="pe-flame" style={{ animationDelay: `${i * 0.2}s` }} d={`M${x} 184c-6-4-6-12 0-19 6 7 6 15 0 19z`} fill={i === 1 ? '#3B82F6' : '#F97316'} />
        ))}
      </g>
      {/* Kunju beside the stove */}
      <Shadow cx={60} cy={188} rx={30} />
      {pouring
        ? <g className="pe-bob"><Kunju pose="plate" cx={60} /></g>
        : <Kunju pose="stir-body" cx={60} />}
      {/* iron cheenachatti with loop handles */}
      <path d="M128 150c-8 0-10 8-2 10M316 150c8 0 10 8 2 10" stroke="#231C19" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={`M130 ${PAN_Y}C134 192 310 192 314 ${PAN_Y}Z`} fill="url(#pe-iron)" />
      <ellipse cx={PAN_X} cy={PAN_Y} rx="92" ry="22" fill="#1E1815" />
      <ellipse cx={PAN_X} cy={PAN_Y + 2} rx="82" ry="16" fill="url(#pe-oil2)" />
      <ellipse cx={PAN_X - 26} cy={PAN_Y - 6} rx="34" ry="4" fill="#fff" opacity=".28" />
      {/* sizzle: rings spread where the oil bubbles */}
      {RIPPLES.map(([x, y], i) => (
        <ellipse key={i} className="pe-ripple" style={{ animationDelay: `${i * 0.33}s` }} cx={x} cy={y} rx="9" ry="3" fill="none" stroke="#FFF4C8" strokeWidth="1.2" />
      ))}
      {BUBBLES.map(([x, y], i) => (
        <circle key={i} className="pe-bubble" style={{ animationDelay: `${(i * 0.37) % 1.8}s` }} cx={x} cy={y} r={1.6 + (i % 3) * 0.8} fill="#FFF7D6" opacity=".85" />
      ))}
      {/* slices tumble off the plate, then turn from pale to golden */}
      {PAN_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g
            initial={reduce ? false : { x: PLATE_EDGE[0] - x, y: PLATE_EDGE[1] - y, opacity: 0, rotate: -120 }}
            animate={reduce ? { opacity: 1 } : { x: [PLATE_EDGE[0] - x, (PLATE_EDGE[0] - x) * 0.4, 0], y: [PLATE_EDGE[1] - y, -26, 0], opacity: [0, 1, 1], rotate: 0 }}
            transition={{ duration: 0.75, delay: reduce ? 0 : 0.2 + i * 0.17, ease: 'easeIn' }}
          >
            <g transform="scale(1 .58)">
              <m.ellipse rx="12" ry="11" stroke="#B07A1E" strokeOpacity=".35" strokeWidth="1" initial={reduce ? false : { fill: PALE }} animate={{ fill: [PALE, '#F5DA86', GOLD, '#E2A632'] }}
                transition={{ duration: reduce ? 0 : 9, delay: reduce ? 0 : 1 + i * 0.25, times: [0, 0.35, 0.75, 1] }} />
              <SeedStar r={12} color="#7A4A0E" opacity=".4" />
            </g>
          </m.g>
        </g>
      ))}
      {/* front lip of the pan */}
      <path d={`M130 ${PAN_Y}C140 ${PAN_Y + 26} 304 ${PAN_Y + 26} 314 ${PAN_Y}`} fill="none" stroke="#4A403A" strokeWidth="2.4" />
      <path d={`M150 ${PAN_Y + 14}C190 ${PAN_Y + 22} 250 ${PAN_Y + 22} 292 ${PAN_Y + 14}`} fill="none" stroke="#8A7A70" strokeWidth="1.2" opacity=".55" />
      {/* steam */}
      <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
        {[188, 222, 256].map((x, i) => (
          <path key={x} className="pe-steam" style={{ animationDelay: `${i * 0.6}s` }} d={`M${x} 118c-10-10 10-18 0-30`} />
        ))}
      </g>
      {/* Kunju's tool: a steel plate of slices to tip in, then the long jhara to stir */}
      {pouring ? (
        <g style={{ transformBox: 'view-box' }}>
          {!reduce && <animateTransform attributeName="transform" type="rotate" values="-4 95 114;10 95 114;-4 95 114" dur="2.4s" repeatCount="indefinite" />}
          <ellipse cx="118" cy="115" rx="24" ry="5.5" fill="url(#pe-steel2)" stroke="#8A939C" transform="rotate(10 95 114)" style={{ transformBox: 'view-box' }} />
        </g>
      ) : (
        <StirringArm cx={60} reduce={reduce} />
      )}
    </>
  );
}

/* ---------- 4. Draining & seasoning ---------- */
const DRAIN_SLOTS = [[118, 154], [140, 150], [162, 149], [184, 150], [206, 154], [128, 145], [152, 141], [176, 141], [198, 145], [164, 133], [142, 135], [186, 134]];
const SPRINKLES = Array.from({ length: 22 }, (_, i) => ({
  x: 244 + ((i * 7) % 10) - 5,
  dx: -((i * 37) % 70) - 6,
  color: ['#FFFFFF', '#F4EFE2', '#FFFFFF', '#E9E1CC'][i % 4],
  delay: (i * 0.13) % 1.6,
}));
const SHAKER_BODY = [['M', -7.5, -15], ['L', 7.5, -15], ['L', 7.5, 10], ['L', -7.5, 10], ['Z']];
const SHAKER_SHINE = [['M', -3.5, -12], ['L', -3.5, 6]];
const SHAKER_CAP = [['M', -8.5, 9], ['L', 8.5, 9], ['L', 8.5, 16], ['L', -8.5, 16], ['Z']];
const SHAKE = { hands: [[-112, -70], [-124, -50], [-112, -70]], angles: [30, 62, 30], motion: { dur: 0.55, times: [0, 0.5, 1] } };
function ShakingArm({ cx, reduce }) {
  const pos = SHAKE.hands.map((h) => toScene(cx, h));
  const shape = (cmds) => pos.map((p, i) => placed(cmds, p, SHAKE.angles[i]));
  const mp = { motion: SHAKE.motion, reduce };
  return (
    <>
      <MovingPath ds={shape(SHAKER_BODY)} {...mp} fill="#FFFFFF" stroke="#C9972B" strokeWidth="1.4" strokeLinejoin="round" />
      <MovingPath ds={shape(SHAKER_SHINE)} {...mp} stroke="#EDE6D3" strokeWidth="2.4" strokeLinecap="round" />
      <MovingPath ds={shape(SHAKER_CAP)} {...mp} fill="#1F4D3A" strokeLinejoin="round" stroke="#1F4D3A" strokeWidth="1.5" />
      <MovingArm side="L" cx={cx} hands={SHAKE.hands} bend={-30} {...mp} />
    </>
  );
}

export function SeasoningScene({ reduce }) {
  return (
    <>
      <Kitchen />
      <Counter />
      <Shadow cx={292} cy={188} rx={30} />
      <Kunju pose="salt-body" cx={292} />
      {/* steel colander over a drip plate */}
      <Shadow cx={162} cy={192} rx={84} />
      <ellipse cx="162" cy="188" rx="74" ry="8" fill="url(#pe-steel2)" stroke="#AEB6C0" />
      <path d="M80 156C84 196 240 196 244 156Z" fill="url(#pe-steel2)" stroke="#9AA3AD" />
      <g fill="#8A939C" opacity=".7">
        {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={100 + (i % 12) * 11.5} cy={168 + Math.floor(i / 12) * 9 + ((i % 2) * 2)} r="1.3" />)}
      </g>
      <ellipse cx="162" cy="156" rx="82" ry="16" fill="#C6CDD4" />
      <ellipse cx="162" cy="157" rx="76" ry="13" fill="#9EA7B1" />
      {/* oil dripping away */}
      {[124, 150, 176, 202].map((x, i) => (
        <path key={x} className="pe-drip-short" style={{ animationDelay: `${i * 0.45}s` }} d={`M${x} 184c-2 3-2 5 0 6 2-1 2-3 0-6z`} fill="#E0A23A" />
      ))}
      {/* fried chips bounce into the colander */}
      {DRAIN_SLOTS.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <m.g initial={reduce ? false : { y: -110, opacity: 0, rotate: -40 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 11, delay: reduce ? 0 : i * 0.1 }}>
            <FlatChip r={12} k={0.7} />
          </m.g>
        </g>
      ))}
      <path d="M86 158C96 168 228 168 238 158" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6" />
      {/* Kunju shakes the salt over the chips */}
      <ShakingArm cx={292} reduce={reduce} />
      {SPRINKLES.map((p, i) => (
        <circle key={i} className="pe-sprinkle" cx={p.x} cy="126" r="1.7" fill={p.color} stroke="#C9B98A" strokeWidth=".5"
          style={{ animationDelay: `${p.delay}s`, '--dx': `${p.dx}px`, '--dy': '26px' }} />
      ))}
    </>
  );
}

/* ---------- 5. Packing ---------- */
const PACK_X = 292; const PACK_Y = 110;
const PACK_DROPS = [-18, 6, -6, 16, -12, 10, 0, -2];
const BOWL = [82, 150];

export function PackingScene({ weight, price, reduce }) {
  const chipsDone = reduce ? 0 : 0.4 + PACK_DROPS.length * 0.22 + 0.6;
  return (
    <>
      <Kitchen />
      <Counter />
      {/* banana leaf and a terracotta bowl of salted chips */}
      <path d="M6 190c40-22 120-26 170-4-46 12-124 16-170 4z" fill="url(#pe-leaf)" />
      <path d="M12 189c50-9 110-10 158-4" stroke="#B9E07A" strokeWidth="1.2" fill="none" opacity=".8" />
      <Shadow cx={82} cy={190} rx={58} />
      <path d="M22 160C24 198 140 198 142 160Z" fill="url(#pe-terra)" />
      <path d="M32 170c8 16 30 22 50 22" stroke="#fff" strokeOpacity=".2" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="82" cy="160" rx="60" ry="12" fill="#8E3B1C" />
      <ellipse cx="82" cy="161" rx="54" ry="9" fill="#5E2410" />
      {[[52, 158], [74, 155], [98, 156], [118, 159], [62, 150], [86, 147], [108, 150], [78, 140], [96, 142]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><FlatChip r={12} k={0.72} /></g>
      ))}
      {/* Kunju watches, then gives a thumbs-up once it is sealed */}
      <Shadow cx={176} cy={188} rx={28} />
      <g className="pe-bob">
        <m.g initial={reduce ? false : { opacity: 1 }} animate={{ opacity: reduce ? 0 : 0 }} transition={{ delay: chipsDone + 0.3, duration: 0.01 }}>
          <Kunju pose="pack-watch" cx={176} />
        </m.g>
        <m.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : chipsDone + 0.3, duration: 0.01 }}>
          <Kunju pose="pack-done" cx={176} />
        </m.g>
      </g>
      {/* chips arc over Kunju and drop in through the open top, behind the packet front */}
      {PACK_DROPS.map((dx, i) => (
        <g key={i} transform={`translate(${PACK_X + dx} ${PACK_Y - 40})`}>
          <m.g
            initial={reduce ? false : { x: BOWL[0] - PACK_X - dx, y: BOWL[1] - PACK_Y + 40, opacity: 0 }}
            animate={reduce ? { opacity: 0 } : { x: [BOWL[0] - PACK_X - dx, (BOWL[0] - PACK_X - dx) / 2, 0], y: [BOWL[1] - PACK_Y + 40, -54 - (i % 3) * 6, 26], opacity: [0, 1, 1], rotate: [0, 200, 360] }}
            transition={{ duration: 1.05, delay: reduce ? 0 : 0.3 + i * 0.22, ease: 'easeOut' }}
          >
            <Chip r={10} />
          </m.g>
        </g>
      ))}
      <Shadow cx={PACK_X} cy={190} rx={52} />
      <g transform={`translate(${PACK_X} ${PACK_Y})`}>
        <m.g style={{ transformOrigin: '50% 100%' }}
          initial={false} animate={reduce ? undefined : { scaleY: [1, 1, 0.94, 1.04, 1], scaleX: [1, 1, 1.04, 0.98, 1] }}
          transition={{ duration: 0.7, delay: chipsDone, times: [0, 0.01, 0.35, 0.7, 1] }}>
          <BrandedPacket weight={weight} price={price} tag={false} />
          {/* heat-seal flash along the top crimp */}
          <m.rect x="-48" y="-79" width="96" height="14" rx="3" fill="#FFF3C4"
            initial={reduce ? false : { opacity: 0, scaleX: 0 }} animate={reduce ? { opacity: 0 } : { opacity: [0, 0.95, 0], scaleX: [0, 1, 1] }}
            style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }}
            transition={{ duration: 0.9, delay: chipsDone - 0.5, ease: 'easeInOut' }} />
        </m.g>
      </g>
      {/* sparkle once sealed */}
      <m.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: chipsDone + 0.2 }}>
        {[[244, 34], [346, 46], [350, 120]].map(([x, y], i) => (
          <path key={i} className="pe-twinkle" style={{ animationDelay: `${i * 0.3}s` }} d={`M${x} ${y - 7}q1.5 5.5 7 7q-5.5 1.5 -7 7q-1.5 -5.5 -7 -7q5.5 -1.5 7 -7z`} fill="#F2C14E" />
        ))}
      </m.g>
      {/* price tag pops in once sealed */}
      <m.g initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: chipsDone + 0.6, duration: 0.4 }}>
        <g transform={`translate(${PACK_X} 207)`}>
          <rect x="-34" y="-8" width="68" height="16" rx="8" fill="#1F4D3A" stroke="#C9972B" />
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
