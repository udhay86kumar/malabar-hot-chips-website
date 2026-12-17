import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence, useInView, useScroll, useSpring, useTransform, useMotionValue, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { useSound } from './soundContext';

/*
 * Section 2, "How the chips are made": three close-up stations: banana sliced by hand straight over
 * the uruli of coconut oil, lift and salt, weigh and pack. Scrolling drives it, forwards and back:
 * the scene pins while about one screen of scrolling plays each step, and the step buttons scroll to
 * their step. Reduced motion: three
 * still panels, each at its finished state. Each station is drawn on its own 1600×900 stage, side by
 * side; the camera pans between them and zooms inside each one so the food fills the screen.
 */

const SW = 1600, SH = 900;
const END = 0.94; // share of the pinned scroll that plays the section; the rest holds the last frame
const STEPS = [
  { key: 'fry', n: '01', title: 'Slice & fry', text: 'Nendran bananas, sliced thin, straight into hot coconut oil.' },
  { key: 'lift', n: '02', title: 'Lift & salt', text: 'Lifted out golden and salted while still hot.' },
  { key: 'pack', n: '03', title: 'Pack', text: '100 g in every packet, sealed the same day.' },
];
// Windows (0..1 of the section's progress): [start, end] of each station's own animation, and the camera's holds and pans.
const WIN = [[0, 0.38], [0.43, 0.68], [0.73, 1]];
const CAM_IN = [0, 0.385, 0.425, 0.685, 0.725, 1];
const CAM_OUT = [0, 0, -1, -1, -2, -2].map((v) => v * SW);
const START = [0, 0.43, 0.73]; // where each step's own scene is in place, for the step buttons
// Slicing: N strokes between lp SLICE[0] and SLICE[1], each dropping a slice that falls FLY of lp into the oil.
const N = 18, SLICE = [0.04, 0.4], FLY = 0.05;
const cutT = (k) => SLICE[0] + ((k + 0.5) / N) * (SLICE[1] - SLICE[0]);
// Sound cues in section progress (local station progress mapped to the whole section).
const g = (i, lp) => WIN[i][0] + lp * (WIN[i][1] - WIN[i][0]);
const CUES = [
  ...Array.from({ length: N / 2 }, (_, k) => [g(0, cutT(k * 2)), 'chop']),
  ...Array.from({ length: N / 3 }, (_, k) => [g(0, cutT(k * 3) + FLY), 'plip']),
  [g(1, 0.16), 'clink'], [g(1, 0.58), 'clink'], [g(1, 0.84), 'shake'], [g(1, 0.89), 'shake'],
  [g(2, 0.58), 'beep'], [g(2, 0.74), 'press'], [g(2, 0.87), 'stamp'], [g(2, 0.95), 'chime'],
].sort((x, y) => x[0] - y[0]);
const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const sizzleAt = (v) => Math.max(0.15, ramp(v, g(0, 0.06), g(0, 0.3))) * (1 - 0.9 * ramp(v, g(1, 0.3), g(1, 0.7))) * (1 - ramp(v, g(1, 0.9), g(2, 0.1)));
const stepAt = (p) => (p < 0.405 ? 0 : p < 0.705 ? 1 : 2);
// Close-up camera inside each station: [lp, focusX, focusY, zoom]; the focus is put at the stage centre.
const ZOOM = [
  [[0, 830, 455, 1.34], [0.42, 830, 455, 1.34], [0.55, 860, 590, 1.5], [1, 860, 594, 1.56]],
  [[0, 700, 540, 1.4], [0.22, 680, 560, 1.45], [0.5, 1000, 480, 1.2], [0.68, 1230, 540, 1.6], [1, 1240, 540, 1.66]],
  [[0, 820, 470, 1.42], [0.6, 820, 480, 1.42], [0.82, 900, 520, 1.12], [1, 900, 520, 1.12]],
];
// Kunju poses: the image is a 300×420 box whose feet sit at 96.2% of its height.
function Kunju({ src, cx, feet, h, flip = false }) {
  const w = (h * 300) / 420;
  return (
    <g transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}>
      <ellipse cx={cx} cy={feet} rx={w * 0.32} ry={h * 0.035} fill="url(#mShadow)" opacity=".28" />
      <image href={`/story/${src}`} x={cx - w / 2} y={feet - h * 0.962} width={w} height={h} />
    </g>
  );
}

const RAW = '#F1E7BF', GOLD = '#F2C14E', DEEP = '#E7A934';
const rng = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

/* ---------- shared bits ---------- */

function Backdrop() {
  return (
    <g>
      {/* wall and table run well past the frame, for wide, tall and zoomed views */}
      <rect x="-1400" y="-1300" width={SW + 2800} height="1010" fill="#F1DDAE" />
      <rect x="-1400" y="-300" width={SW + 2800} height="820" fill="url(#mWall)" />
      <rect x="-1400" y="500" width={SW + 2800} height="700" fill="url(#mWood)" />
      <rect x="-1400" y="1190" width={SW + 2800} height="1200" fill="#8A5C2C" />
      <path d={`M-1400 500 H${SW + 1400}`} stroke="#E2AE6E" strokeWidth="3" opacity=".8" />
      {[560, 620, 700, 790, 860, 950, 1060].map((y, i) => (
        <path key={y} d={`M-1400 ${y} C400 ${y - 8 + i * 3} 900 ${y + 10} ${SW + 1400} ${y - 4}`} stroke="#7A5228" strokeWidth={1.5 + (i % 2)} opacity=".22" fill="none" />
      ))}
      <ellipse cx="800" cy="640" rx="760" ry="300" fill="url(#mPool)" />
    </g>
  );
}

function chipPath(r, seed) {
  const rnd = rng(seed * 7 + 3);
  const n = 22, ph = rnd() * 6;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r * (1 + 0.05 * Math.sin(a * 5 + ph) + (rnd() - 0.5) * 0.07);
    return [Math.cos(a) * k, Math.sin(a) * k * 0.94];
  });
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[n - 1], pts[0]).map((v) => v.toFixed(1)).join(' ')}`;
  pts.forEach((p, i) => { const q = mid(p, pts[(i + 1) % n]); d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; });
  return `${d} Z`;
}

// A banana chip: crinkled edge, browner rim, a faint ring of seeds, oil sheen. `raw` is a fresh slice.
function Chip({ x, y, r = 24, fill = GOLD, rot = 0, sy = 0.62, seed = 1, raw = false, rim = 1 }) {
  const d = useMemo(() => chipPath(r, seed), [r, seed]);
  const b = rng(seed + 11);
  const blot = [(b() - 0.5) * r * 0.8, (b() - 0.5) * r * 0.6, r * (0.25 + b() * 0.2)];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${sy})`}>
      <m.path d={d} fill={fill} stroke={raw ? '#CDBD78' : '#9A6418'} strokeWidth="1.6" />
      {!raw && <m.path d={d} fill="url(#mRim)" style={{ opacity: rim }} />}
      {!raw && <m.ellipse cx={blot[0]} cy={blot[1]} rx={blot[2]} ry={blot[2] * 0.7} fill="#9A5A16" style={{ opacity: typeof rim === 'number' ? rim * 0.2 : useTransform(rim, (v) => v * 0.2) }} />}
      <ellipse rx={r * 0.5} ry={r * 0.45} fill="none" stroke={raw ? '#CDBD78' : '#A8761A'} strokeOpacity=".35" strokeWidth="1.3" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={Math.cos(i * 1.26 + seed) * r * 0.17} cy={Math.sin(i * 1.26 + seed) * r * 0.15} r={r * 0.045} fill={raw ? '#A89A62' : '#7A4A12'} opacity=".55" />
      ))}
      <path d={`M${-r * 0.62} ${-r * 0.32} q${r * 0.4} ${-r * 0.32} ${r * 0.95} -0.04`} stroke="#fff" strokeOpacity={raw ? 0.35 : 0.55} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Uruli({ cx, cy, children }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + 150} rx="470" ry="40" fill="url(#mShadow)" opacity=".3" />
      <path d={`M${cx - 500} ${cy} C${cx - 470} ${cy + 190} ${cx + 470} ${cy + 190} ${cx + 500} ${cy} Z`} fill="url(#mBrass)" stroke="#7A5512" strokeWidth="4" />
      <path d={`M${cx - 512} ${cy + 8} q-60 -10 -64 30 q24 26 64 6 M${cx + 512} ${cy + 8} q60 -10 64 30 q-24 26 -64 6`} fill="none" stroke="#8E6618" strokeWidth="14" strokeLinecap="round" />
      <ellipse cx={cx} cy={cy} rx="500" ry="132" fill="#B8862A" stroke="#7A5512" strokeWidth="4" />
      <ellipse cx={cx} cy={cy + 6} rx="468" ry="112" fill="url(#mOil)" />
      <ellipse cx={cx - 140} cy={cy - 30} rx="190" ry="26" fill="#FFF2C0" opacity=".28" />
      {children}
    </g>
  );
}

function Steam({ x, y, o }) {
  return (
    <m.g style={{ opacity: o }}>
      {[-120, 0, 130].map((d, i) => (
        <path key={d} className="mk-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x + d} ${y} c-30 -50 30 -90 0 -140 c-20 -40 20 -70 4 -110`} fill="none" stroke="#fff" strokeWidth={16 - i * 3} strokeLinecap="round" opacity=".3" />
      ))}
    </m.g>
  );
}

/* ---------- 01 slice & fry ---------- */

// Kerala style: one hand holds the slicer over the uruli, the other rubs the peeled banana across
// the blade, and every stroke drops a thin slice straight into the hot coconut oil.
const SX = 840, SY = 390, SKIN = '#B57543', SKIN_D = '#7A4A26';

function Hand({ fingers = 4 }) {
  return (
    <g>
      <ellipse cx="0" cy="18" rx="50" ry="40" fill={SKIN_D} />
      {Array.from({ length: fingers }, (_, i) => (
        <rect key={i} x="-44" y={-6 + i * 19} width="88" height="20" rx="10" fill={SKIN} stroke={SKIN_D} strokeWidth="2.5" />
      ))}
      <path d="M40 -4 q26 10 18 40" stroke={SKIN} strokeWidth="20" strokeLinecap="round" fill="none" />
    </g>
  );
}

function SliceFryStation({ lp }) {
  const u = useTransform(lp, (v) => ramp(v, SLICE[0], SLICE[1]));
  const bx = useTransform(u, (v) => (v >= 1 ? 0 : Math.sin(v * Math.PI * N) * 70));
  const len = useTransform(u, [0, 1], [250, 70]);
  const top = useTransform(len, (l) => SY - 14 - l);
  const away = useTransform(lp, [SLICE[1] + 0.01, SLICE[1] + 0.08], [0, -760]); // hands leave once done
  const fill = useTransform(lp, [0.48, 0.76, 1], [RAW, GOLD, DEEP]);
  const rim = useTransform(lp, [0.6, 1], [0, 1]);
  const steam = useTransform(lp, [0.1, 0.6], [0.25, 1]);
  const gloss = useTransform(lp, [0, 1], [0, 1]);
  const hop = useTransform(u, (v) => (v > 0 && v < 1 ? -Math.abs(Math.sin(v * Math.PI * N * 0.5)) * 18 : 0));
  const kIn = useTransform(lp, [0, 0.05], [380, 0]);
  const r = rng(5);
  const slices = Array.from({ length: N }, (_, k) => {
    const a = r() * Math.PI * 2, d = Math.sqrt(0.1 + r() * 0.9) * 0.86;
    const x0 = SX + Math.sin(((k + 0.5) / N) * Math.PI * N) * 70;
    return { t: cutT(k), x0, lx: x0 + (r() - 0.5) * 160, ly: 560 + r() * 70, tx: 780 + Math.cos(a) * d * 360, ty: 606 + Math.sin(a) * d * 86, rot: r() * 180, flip: k % 3 === 0 ? 0.56 + (k % 5) * 0.07 : 0 };
  });
  return (
    <g>
      <Backdrop />
      {/* coconut oil bottle behind the pan */}
      <g transform="translate(1250 190) scale(.85)">
        <rect x="0" y="40" width="120" height="200" rx="26" fill="#FFF6DC" fillOpacity=".55" stroke="#C9B98A" strokeWidth="3" />
        <rect x="6" y="110" width="108" height="124" rx="20" fill="#F7E7A8" fillOpacity=".8" />
        <rect x="36" y="0" width="48" height="46" rx="8" fill="#C9972B" />
        <rect x="16" y="140" width="88" height="50" rx="6" fill="#FBF7EC" stroke="#C9972B" strokeWidth="2" />
        <text x="60" y="163" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill="#1F4D3A">Coconut</text>
        <text x="60" y="181" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill="#1F4D3A">oil</text>
      </g>
      <g className="mk-flame"><ellipse cx="800" cy="770" rx="420" ry="64" fill="url(#mGlow)" /></g>
      <Uruli cx={800} cy={600}>
        {/* glossy, rolling oil */}
        <m.g style={{ opacity: gloss }}>
          <ellipse className="mk-shimmer" cx="640" cy="560" rx="150" ry="16" fill="#FFF8D8" opacity=".35" />
          <ellipse className="mk-shimmer" style={{ animationDelay: '.9s' }} cx="980" cy="640" rx="110" ry="12" fill="#FFF8D8" opacity=".3" />
        </m.g>
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={i} className="mk-bubble" style={{ animationDelay: `${(i * 0.29) % 1.6}s`, animationDuration: `${1.1 + (i % 4) * 0.25}s` }} cx={400 + ((i * 131) % 800)} cy={540 + ((i * 47) % 120)} r={3 + (i % 5)} fill="#FFF4C4" opacity=".75" />
        ))}
      </Uruli>
      <Steam x={800} y={480} o={steam} />
      {/* slices: drop from the blade into the oil, drift apart, a few flip, all turn golden */}
      {slices.map((sl, k) => <FlySlice key={k} k={k} lp={lp} fill={fill} rim={rim} {...sl} />)}
      {/* the two hands, the slicer and the banana */}
      <m.g style={{ y: away }}>
        <path d={`M${SX - 260} ${SY + 10} C${SX - 380} ${SY + 120} ${SX - 520} ${SY + 260} ${SX - 700} ${SY + 300}`} stroke={SKIN} strokeWidth="66" strokeLinecap="round" fill="none" />
        <rect x={SX - 340} y={SY - 13} width="170" height="26" rx="12" fill="#6B4320" />
        <rect x={SX - 172} y={SY - 18} width="344" height="36" rx="10" fill="none" stroke="#8A5A2C" strokeWidth="12" />
        <path d={`M${SX - 160} ${SY + 2} H${SX + 160}`} stroke="url(#mSteel)" strokeWidth="9" />
        <path d={`M${SX - 160} ${SY - 2} H${SX + 160}`} stroke="#fff" strokeWidth="2" opacity=".7" />
        <g transform={`translate(${SX - 262} ${SY - 18}) rotate(90)`}><Hand fingers={3} /></g>
        <m.g style={{ x: bx }}>
          <m.rect x={SX - 31} y={top} width="62" height={len} rx="26" fill="url(#mFlesh)" stroke="#C9B86A" strokeWidth="3" />
          <m.path d={useTransform(top, (t) => `M${SX - 12} ${t + 20} V${SY - 30}`)} stroke="#FFF9DC" strokeWidth="6" opacity=".7" strokeLinecap="round" />
          <ellipse cx={SX} cy={SY - 16} rx="30" ry="8" fill="#F7EFCB" stroke="#CDBD78" strokeWidth="2" />
          <m.g style={{ y: top }}>
            <path d={`M${SX + 30} 30 C${SX + 120} -40 ${SX + 200} -220 ${SX + 260} -520`} stroke={SKIN} strokeWidth="64" strokeLinecap="round" fill="none" />
            <g transform={`translate(${SX} 0)`}><Hand /></g>
          </m.g>
        </m.g>
      </m.g>
      {/* Kunju watches, bouncing with every slice */}
      <m.g style={{ y: useTransform([kIn, hop], ([a, b]) => a + b) }}>
        <Kunju src="kunju-watch.png" cx={1110} feet={880} h={300} />
      </m.g>
    </g>
  );
}

function FlySlice({ lp, k, t, x0, lx, ly, tx, ty, rot, flip, fill, rim }) {
  const fallU = useTransform(lp, (v) => ramp(v, t, t + FLY));
  const spread = useTransform(lp, (v) => ease(ramp(v, t + FLY, 0.82)));
  const x = useTransform([fallU, spread], ([f, s]) => x0 + (lx - x0) * f + (tx - lx) * s);
  const y = useTransform([fallU, spread], ([f, s]) => SY + 20 + (ly - SY - 20) * f * f + (ty - ly) * s);
  const turn = useTransform(fallU, (v) => rot * v + (1 - v) * 70);
  const ph = useTransform(lp, (v) => (flip ? ramp(v, flip, flip + 0.09) : 0));
  const sy = useTransform([fallU, ph], ([f, q]) => (1 - 0.4 * f) * Math.cos(q * Math.PI));
  const hopY = useTransform(ph, (q) => -Math.sin(q * Math.PI) * 26);
  const o = useTransform(lp, [t - 0.002, t], [0, 1]);
  const landed = useTransform(lp, [t + FLY, t + FLY + 0.01], [0, 1]);
  const ring = useTransform(lp, [t + FLY - 0.004, t + FLY, t + FLY + 0.06], [0, 0.85, 0]);
  const ringR = useTransform(lp, [t + FLY, t + FLY + 0.06], [18, 60]);
  return (
    <g>
      <m.ellipse cx={lx} cy={ly} rx={ringR} ry={useTransform(ringR, (v) => v * 0.3)} fill="none" stroke="#FFF4C4" strokeWidth="3" style={{ opacity: ring }} />
      <m.g style={{ x, y, opacity: o }}>
        <m.g style={{ opacity: landed }}>
          {[[-30, 8], [28, -6]].filter((_, i) => i === 0 || k % 2).map(([dx, dy], i) => (
            <circle key={i} className="mk-bubble" style={{ animationDelay: `${((k + i) * 0.23) % 1.2}s`, animationDuration: '1s' }} cx={dx} cy={dy} r={4 + i} fill="#FFF4C4" opacity=".8" />
          ))}
        </m.g>
        <m.g style={{ y: hopY, rotate: turn, scaleY: sy }}>
          <Chip x={0} y={0} r={26} fill={fill} rim={rim} seed={k + 1} />
        </m.g>
      </m.g>
    </g>
  );
}

/* ---------- 02 lift & salt ---------- */

function LiftStation({ lp }) {
  // ladle path: in from the top right, down into the oil, up and over to the basket, tip, out
  const lx = useTransform(lp, [0, 0.16, 0.34, 0.53, 0.66, 0.8], [1300, 600, 600, 1170, 1170, 1700]);
  const ly = useTransform(lp, [0, 0.16, 0.24, 0.34, 0.53, 0.66, 0.8], [-200, 470, 560, 380, 330, 330, -300]);
  const tilt = useTransform(lp, [0.51, 0.59, 0.67], [0, 38, 0]);
  const inLadle = useTransform(lp, [0.24, 0.29, 0.56, 0.59], [0, 1, 1, 0]);
  const inOil = useTransform(lp, [0.22, 0.29], [1, 0.15]);
  const heap = useTransform(lp, [0.56, 0.69], [0, 1]);
  const drip = useTransform(lp, [0.3, 0.5], [1, 0]);
  // salting: a wooden spoon of salt comes in, tips, and sprinkles over the hot chips
  const spX = useTransform(lp, [0.7, 0.78, 0.95, 1], [600, 1130, 1130, 600]);
  const spY = useTransform(lp, [0.7, 0.78, 0.95, 1], [-200, 410, 410, -200]);
  const spTilt = useTransform(lp, [0.78, 0.83, 0.92, 0.95], [0, 30, 30, 0]);
  const salt = useTransform(lp, [0.8, 0.83, 0.92, 0.95], [0, 1, 1, 0]);
  const saltFall = useTransform(lp, (v) => (v * 30) % 1);
  const glint = useTransform(lp, [0.86, 0.92, 1], [0, 1, 0.7]);
  const dripY = useTransform(lp, (v) => ((v * 14) % 1) * 160);
  const r = rng(9);
  const oil = Array.from({ length: 16 }, () => ({ x: 560 + (r() - 0.5) * 600, y: 590 + (r() - 0.5) * 120, rot: r() * 180 }));
  return (
    <g>
      <Backdrop />
      <g transform="translate(-180 0)">
        <Uruli cx={760} cy={590}>
          <m.g style={{ opacity: inOil }}>{oil.map((c, i) => <Chip key={i} seed={i + 90} x={c.x + 200} y={c.y} r={24} rot={c.rot} fill={DEEP} />)}</m.g>
        </Uruli>
      </g>
      {/* cane basket lined with paper */}
      <g transform="translate(1190 610)">
        <ellipse cx="0" cy="150" rx="250" ry="34" fill="url(#mShadow)" opacity=".3" />
        <path d="M-240 0 C-220 140 220 140 240 0 Z" fill="#C08A4E" stroke="#7A5228" strokeWidth="4" />
        {[-180, -120, -60, 0, 60, 120, 180].map((x) => <path key={x} d={`M${x} 8 C${x * 0.9} 60 ${x * 0.8} 100 ${x * 0.7} 120`} stroke="#8A5E2A" strokeWidth="4" fill="none" />)}
        {[30, 60, 90].map((y) => <path key={y} d={`M${-236 + y * 0.3} ${y} C-100 ${y + 26} 100 ${y + 26} ${236 - y * 0.3} ${y}`} stroke="#E2B47A" strokeWidth="3" fill="none" opacity=".7" />)}
        <ellipse cx="0" cy="0" rx="240" ry="60" fill="#8A5E2A" />
        <ellipse cx="0" cy="-4" rx="214" ry="46" fill="#FBF7EC" />
        <m.g style={{ scale: heap, originY: '100%' }}>
          {Array.from({ length: 22 }, (_, i) => <Chip key={i} seed={i + 60} x={-170 + (i % 7) * 56 + ((i / 7) | 0) * 20} y={-6 - ((i / 7) | 0) * 26 + (i % 2) * 6} r={26} rot={(i * 41) % 180} fill={i % 3 ? GOLD : DEEP} />)}
        </m.g>
        {/* salt crystals settle on the chips and catch the light */}
        <m.g style={{ opacity: glint }}>
          {Array.from({ length: 26 }, (_, i) => <rect key={i} x={-180 + ((i * 53) % 360)} y={-60 + ((i * 29) % 50)} width="6" height="6" fill="#fff" transform={`rotate(45 ${-178 + ((i * 53) % 360)} ${-58 + ((i * 29) % 50)})`} />)}
          {[[-120, -70, 1], [40, -86, 0.8], [150, -54, 0.9]].map(([x, y, sc], i) => (
            <path key={i} transform={`translate(${x} ${y}) scale(${sc})`} d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="#FFF8DC" stroke="#C9972B" strokeWidth="1.5" />
          ))}
        </m.g>
      </g>
      <Steam x={1190} y={560} o={useTransform(lp, [0.56, 0.7], [0, 0.85])} />
      {/* Kunju fans the hot chips with a palm-leaf fan */}
      <m.g style={{ y: useTransform(lp, [0.5, 0.58, 0.62], [420, -16, 0]), opacity: useTransform(lp, [0.5, 0.52], [0, 1]) }}>
        <Kunju src="kunju-fan.png" cx={1440} feet={700} h={300} flip />
        <AttrG mv={lp} fn={(v) => `translate(1371 526) rotate(${v < 0.58 ? 0 : Math.sin(v * 80) * 22})`}>
          <path d="M0 0 L-34 -70" stroke="#8A5E2A" strokeWidth="8" strokeLinecap="round" />
          <path d="M-34 -70 C-120 -80 -150 -170 -96 -214 C-40 -250 30 -200 14 -130 C6 -96 -10 -76 -34 -70 Z" fill="#C9A24A" stroke="#7A5A1E" strokeWidth="4" />
          {[-150, -125, -100, -75].map((a) => <path key={a} d={`M-34 -70 L${-34 + Math.cos((a * Math.PI) / 180) * 140} ${-70 + Math.sin((a * Math.PI) / 180) * 140}`} stroke="#9C7A2E" strokeWidth="2.5" />)}
          <path d="M-34 -70 C-110 -86 -132 -160 -96 -200" stroke="#E8C870" strokeWidth="3" fill="none" opacity=".7" />
        </AttrG>
      </m.g>
      {/* slotted ladle */}
      <m.g style={{ x: lx, y: ly }}>
        <m.g style={{ rotate: tilt }}>
          <path d="M120 -20 L520 -420" stroke="#8C979E" strokeWidth="18" strokeLinecap="round" />
          <path d="M120 -20 L520 -420" stroke="#D5DCE0" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="0" cy="0" rx="150" ry="52" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="4" />
          {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={-110 + (i % 6) * 44} cy={-20 + ((i / 6) | 0) * 20} r="4" fill="#6F7C84" />)}
          <m.g style={{ opacity: inLadle }}>
            {Array.from({ length: 9 }, (_, i) => <Chip key={i} seed={i + 120} x={-100 + (i % 5) * 50} y={-24 - ((i / 5) | 0) * 22} r={24} rot={i * 33} fill={DEEP} />)}
          </m.g>
          <m.g style={{ opacity: drip }}>
            {[-80, -20, 50, 100].map((x, i) => (
              <m.path key={x} style={{ y: dripY }} d={`M${x} ${30 + i * 12} q6 12 0 18 q-6 -6 0 -18z`} fill="#E9B13E" />
            ))}
          </m.g>
        </m.g>
      </m.g>
      {/* wooden spoon of salt */}
      <m.g style={{ x: spX, y: spY }}>
        <m.g style={{ rotate: spTilt, originX: '70%', originY: '50%' }}>
          <path d="M-60 0 L-360 -150" stroke="#8A5E2A" strokeWidth="16" strokeLinecap="round" />
          <ellipse cx="0" cy="0" rx="70" ry="38" fill="#C08A4E" stroke="#7A5228" strokeWidth="3" />
          <ellipse cx="0" cy="-8" rx="50" ry="20" fill="#FBFBF7" />
          {[[-20, -12], [6, -16], [24, -8], [-4, -4]].map(([x, y], i) => <rect key={i} x={x} y={y} width="5" height="5" fill="#E9ECEF" />)}
        </m.g>
        <m.g style={{ opacity: salt }}>
          {Array.from({ length: 20 }, (_, i) => <SaltGrain key={i} fall={saltFall} i={i} />)}
        </m.g>
      </m.g>
    </g>
  );
}

function SaltGrain({ fall, i }) {
  const y = useTransform(fall, (v) => ((v + i / 20) % 1) * 170 + 10);
  const x = -10 + (i * 37) % 70 + Math.sin(i) * 8;
  return <m.rect x={x} y={y} width="7" height="7" rx="1" fill="#fff" stroke="#9AA5AC" strokeWidth="1.2" />;
}

/* ---------- 03 pack ---------- */

function PackStation({ lp }) {
  const grams = useTransform(lp, [0.12, 0.58], [0, 100], { clamp: true });
  const gramsText = useTransform(grams, (g) => `${Math.round(g)} g`);
  const pour = useTransform(lp, [0.08, 0.14, 0.56, 0.62], [0, 1, 1, 0]);
  const scoopTilt = useTransform(lp, [0.04, 0.14, 0.56, 0.64], [0, 48, 48, 0]);
  const scoopY = useTransform(lp, [0, 0.06, 0.64, 0.72], [-700, 0, 0, -800]);
  const fall = useTransform(lp, (v) => (v * 18) % 1);
  const press = useTransform(lp, [0.66, 0.74, 0.8, 0.88], [-620, 0, 0, -620]);
  const sealed = useTransform(lp, [0.74, 0.76], [0, 1]);
  const mouth = useTransform(lp, [0.74, 0.76], [0.85, 0]);
  const puff = useTransform(lp, [0.74, 0.8, 0.88], [0, 1, 0]);
  const stamp = useTransform(lp, [0.84, 0.88, 0.9], [0, 0.9, 0.72]);
  const stampRot = useTransform(lp, [0.84, 0.9], [-40, -12]);
  const kunjuY = useTransform(lp, [0.89, 0.95, 0.98], [560, -24, 0]);
  const kunjuRot = useTransform(lp, [0.89, 0.95, 0.98], [10, -4, 0]);
  const PX = 820, PB = 700, PW = 300, PH = 420;
  return (
    <g>
      <Backdrop />
      {/* scale */}
      <ellipse cx={PX} cy="820" rx="300" ry="26" fill="url(#mShadow)" opacity=".3" />
      <path d={`M${PX - 280} 720 h560 l-26 96 h-508 z`} fill="#EFE6D2" stroke="#B8A98A" strokeWidth="4" />
      <rect x={PX - 240} y={PB} width="480" height="22" rx="8" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="3" />
      <rect x={PX - 92} y="744" width="184" height="54" rx="10" fill="#1F2A24" />
      <m.text x={PX} y="784" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="34" fontWeight="700" fill="#9BE58A">{gramsText}</m.text>
      {/* open packet: the top crimp is hidden until the sealer presses it */}
      <clipPath id="mPackBody"><rect x={PX - PW / 2} y={PB - PH * 0.89} width={PW} height={PH * 0.89} /></clipPath>
      <clipPath id="mPackTop"><rect x={PX - PW / 2} y={PB - PH} width={PW} height={PH * 0.115} /></clipPath>
      <image href="/story/packet-classic.png" x={PX - PW / 2} y={PB - PH} width={PW} height={PH} clipPath="url(#mPackBody)" />
      <m.image href="/story/packet-classic.png" x={PX - PW / 2} y={PB - PH} width={PW} height={PH} clipPath="url(#mPackTop)" style={{ opacity: sealed }} />
      <m.ellipse cx={PX} cy={PB - PH * 0.885} rx={PW * 0.41} ry="14" fill="#3A2A14" style={{ opacity: mouth }} />
      {/* chips pouring in */}
      <m.g style={{ opacity: pour }}>
        {Array.from({ length: 7 }, (_, i) => <PourChip key={i} fall={fall} i={i} x={PX + 10} top={PB - PH - 130} bottom={PB - PH * 0.86} />)}
      </m.g>
      {/* steel scoop */}
      <m.g style={{ x: PX + 70, y: scoopY }}>
        <m.g style={{ rotate: scoopTilt, originX: '0%', originY: '50%' }}>
          <g transform={`translate(0 ${PB - PH - 170})`}>
            <path d="M0 0 h220 a40 40 0 0 1 0 80 h-220 q-30 -40 0 -80z" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="4" />
            <rect x="220" y="28" width="150" height="24" rx="12" fill="#5B3A12" />
          </g>
        </m.g>
      </m.g>
      {/* heat sealer pressing the top */}
      <m.g style={{ y: press }}>
        <rect x={PX - 190} y={PB - PH - 30} width="380" height="40" rx="10" fill="#3A3F44" />
        <rect x={PX - 170} y={PB - PH + 4} width="340" height="8" rx="4" fill="#C0392B" />
        <rect x={PX - 20} y={PB - PH - 140} width="40" height="112" fill="#555C62" />
      </m.g>
      <m.g style={{ opacity: puff }}>
        {[-120, -40, 50, 130].map((d, i) => <circle key={d} cx={PX + d} cy={PB - PH - 10 - i * 8} r={28 + i * 4} fill="url(#mPuff)" />)}
      </m.g>
      {/* stamped onto the packet */}
      <m.g style={{ x: PX + 70, y: PB - PH * 0.42, scale: stamp, rotate: stampRot, opacity: useTransform(lp, [0.84, 0.86], [0, 1]) }}>
        <circle r="92" fill="#FBF7EC" stroke="#7A1F2B" strokeWidth="6" />
        <circle r="76" fill="none" stroke="#7A1F2B" strokeWidth="2" strokeDasharray="4 6" />
        <text y="-14" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="22" fontWeight="900" letterSpacing="2" fill="#7A1F2B">PACKED</text>
        <text y="18" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="26" fontWeight="900" letterSpacing="2" fill="#7A1F2B">TODAY</text>
        <text y="46" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700" letterSpacing="2" fill="#7A1F2B">PALLAVARAM</text>
      </m.g>
      {/* Kunju pops up to approve the packet */}
      <m.g style={{ y: kunjuY, rotate: kunjuRot, originX: '50%', originY: '100%' }}>
        <ellipse cx={PX + 330} cy="836" rx="90" ry="14" fill="url(#mShadow)" opacity=".25" />
        <image href="/story/kunju-thumbs.png" x={PX + 330 - 140} y={836 - 392 * 0.967} width="280" height="392" />
      </m.g>
    </g>
  );
}

function PourChip({ fall, i, x, top, bottom }) {
  const y = useTransform(fall, (v) => top + (((v + i / 7) % 1) * (bottom - top)));
  const xs = useTransform(fall, (v) => x + Math.sin((v + i / 7) * 6) * 18 + (i % 3) * 14 - 14);
  return (
    <m.g style={{ x: xs, y }}>
      <Chip x={0} y={0} r={20} rot={i * 50} seed={i + 150} fill={i % 2 ? GOLD : DEEP} />
    </m.g>
  );
}

/* ---------- the section ---------- */

const STATIONS = [SliceFryStation, LiftStation, PackStation];

// Zoom inside a station: the stop's focus point is placed at the stage centre at the stop's zoom.
const ease = (t) => t * t * (3 - 2 * t);
function zoomAt(stops, v) {
  let i = 0;
  while (i < stops.length - 2 && v > stops[i + 1][0]) i += 1;
  const [a, ax, ay, ak] = stops[i], [b, bx, by, bk] = stops[i + 1];
  const t = ease(ramp(v, a, b));
  const L = (p, q) => p + (q - p) * t;
  return `translate(800 470) scale(${L(ak, bk).toFixed(4)}) translate(${-L(ax, bx).toFixed(1)} ${-L(ay, by).toFixed(1)})`;
}
// A group whose transform attribute is computed from a motion value (rotation about a chosen point).
function AttrG({ mv, fn, children }) {
  const ref = useRef(null);
  useMotionValueEvent(mv, 'change', (v) => ref.current?.setAttribute('transform', fn(v)));
  return <g ref={ref} transform={fn(mv.get())}>{children}</g>;
}
function Zoom({ lp, stops, children }) {
  const ref = useRef(null);
  const apply = (v) => ref.current?.setAttribute('transform', zoomAt(stops, v));
  useMotionValueEvent(lp, 'change', apply);
  useLayoutEffect(() => apply(lp.get()));
  return <g ref={ref} transform={zoomAt(stops, lp.get())}>{children}</g>;
}

function Defs() {
  return (
    <defs>
      <linearGradient id="mWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F1DDAE" /><stop offset="1" stopColor="#F8EBCB" /></linearGradient>
      <linearGradient id="mWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B98247" /><stop offset="1" stopColor="#8A5C2C" /></linearGradient>
      <radialGradient id="mPool" cx="50%" cy="40%" r="50%"><stop offset="0" stopColor="#FFF2C8" stopOpacity=".45" /><stop offset="1" stopColor="#FFF2C8" stopOpacity="0" /></radialGradient>
      <radialGradient id="mOil" cx="45%" cy="40%" r="65%"><stop offset="0" stopColor="#F3C55A" /><stop offset=".7" stopColor="#DDA23A" /><stop offset="1" stopColor="#B07A1E" /></radialGradient>
      <linearGradient id="mBrass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7A5512" /><stop offset=".3" stopColor="#F0CC6A" /><stop offset=".45" stopColor="#FFF0B8" /><stop offset=".6" stopColor="#C9972B" /><stop offset="1" stopColor="#5E400C" /></linearGradient>
      <linearGradient id="mSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EEF2F4" /><stop offset=".5" stopColor="#B8C1C6" /><stop offset="1" stopColor="#8C979E" /></linearGradient>
      <linearGradient id="mFlesh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FBF4D2" /><stop offset="1" stopColor="#E4D89C" /></linearGradient>
      <radialGradient id="mRim" cx="50%" cy="50%" r="50%"><stop offset=".55" stopColor="#8A4F12" stopOpacity="0" /><stop offset=".85" stopColor="#8A4F12" stopOpacity=".28" /><stop offset="1" stopColor="#6E3C0C" stopOpacity=".55" /></radialGradient>
      <radialGradient id="mShadow"><stop offset="0" stopColor="#1A0F06" stopOpacity="1" /><stop offset="1" stopColor="#1A0F06" stopOpacity="0" /></radialGradient>
      <radialGradient id="mPuff"><stop offset="0" stopColor="#fff" stopOpacity=".8" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <radialGradient id="mGlow"><stop offset="0" stopColor="#FF9F2E" stopOpacity=".5" /><stop offset="1" stopColor="#FF9F2E" stopOpacity="0" /></radialGradient>
      <clipPath id="mBox"><rect width={SW} height={SH} /></clipPath>
      {/* stations draw past their 1600×900 frame to fill wider or taller screens; during a camera pan
          the outgoing one stops at its right edge and the incoming one at its left, so they meet cleanly */}
      <clipPath id="mBleed"><rect x={-1200} y={-1200} width={SW + 2400} height={SH + 2400} /></clipPath>
      <clipPath id="mBleedL"><rect x={-1200} y={-1200} width={SW + 1200} height={SH + 2400} /></clipPath>
      <clipPath id="mBleedR"><rect x={0} y={-1200} width={SW + 1200} height={SH + 2400} /></clipPath>
    </defs>
  );
}

function useFit(ref, enabled) {
  const [box, setBox] = useState({ w: 1280, h: 720 });
  useLayoutEffect(() => {
    if (!ref.current) return undefined; // the still panels (reduced motion) have nothing to fit
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, enabled]);
  return box;
}

// Each station is framed by its "action box" (frame units of the 1600×900 view, after the station's own
// zoom): the box is fitted as large as possible into the space below the step bar, and the station
// draws past its frame to fill the rest of the screen. Phones (narrow) use tighter boxes because they
// are limited by width. Between stations the box is blended as the camera pans.
const FOCUS = {
  wide: [[260, 90, 1350, 875], [260, 95, 1390, 880], [380, 200, 1300, 850]],
  narrow: [[480, 95, 1265, 875], [440, 110, 1265, 880], [420, 200, 1200, 850]],
};
function frame(box, headBottom, c) {
  const { w, h } = box;
  const list = w / h >= 1 ? FOCUS.wide : FOCUS.narrow;
  const i = Math.min(1, Math.floor(c)), t = Math.max(0, Math.min(1, c - i));
  const [x0, y0, x1, y1] = list[i].map((v, j) => v + (list[i + 1][j] - v) * t);
  const pad = w <= 700 ? 8 : 24;
  const rx = pad, rw = w - 2 * pad, ry = headBottom + 10, rh = Math.max(80, h - ry - 12);
  const k = Math.min(rw / (x1 - x0), rh / (y1 - y0));
  const left = rx + (rw - (x1 - x0) * k) / 2 - x0 * k;
  const top = ry + (rh - (y1 - y0) * k) * (w / h >= 1 ? 0.5 : 0.3) - y0 * k; // tall screens: sit nearer the caption
  return { k, left, top };
}
function Stage({ box, head, cam, children }) {
  const ref = useRef(null);
  const bg = useRef(null);
  const apply = () => {
    const { k, left, top } = frame(box, head, -cam.get() / SW);
    if (ref.current) ref.current.style.transform = `translate(${left}px, ${top}px) scale(${k})`;
    const hz = Math.round(top + 500 * k); // horizon: where the wall meets the table
    if (bg.current) bg.current.style.background = `linear-gradient(#F1DDAE 0, #F8EBCB ${hz}px, #E2AE6E ${hz}px, #B98247 ${hz + 3}px, #8A5C2C 100%)`;
  };
  useMotionValueEvent(cam, 'change', apply);
  useLayoutEffect(apply, [box, head]);
  return (
    <>
      <div className="mk-backdrop" ref={bg} />
      <div className="mk-stage" ref={ref}>{children}</div>
    </>
  );
}

function StillPanels() {
  const done = useMotionValue(1);
  return (
    <div className="mk-stills">
      {STEPS.map((s, i) => {
        const Station = STATIONS[i];
        return (
          <figure key={s.key} className="mk-still">
            <div className="mk-still-art">
              <svg viewBox={`0 0 ${SW} ${SH}`} aria-hidden="true"><Defs /><g clipPath="url(#mBox)"><Zoom lp={done} stops={ZOOM[i]}><Station lp={done} /></Zoom></g></svg>
            </div>
            <figcaption><span className="mk-n">{s.n}</span><strong>{s.title}</strong> {s.text}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export default function MadeSection() {
  const reduce = useReducedMotion();
  const view = useRef(null);
  const box = useFit(view, !reduce);
  const headRef = useRef(null);
  const [head, setHead] = useState(150); // bottom edge of the step bar, in px from the top of the scene
  useLayoutEffect(() => {
    const el = headRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setHead(el.offsetTop + el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [reduce]);
  const track = useRef(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.0002 });
  const p = useTransform(smooth, [0, END], [0, 1], { clamp: true });
  const inView = useInView(view, { amount: 0.3 });
  const camX = useTransform(p, CAM_IN, CAM_OUT);
  const lps = WIN.map(([a, b]) => useTransform(p, [a, b], [0, 1], { clamp: true })); // fixed length, hook order is stable
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [pan, setPan] = useState(-1); // during a camera pan, the station it is leaving (else -1)
  const snd = useSound();
  const prev = useRef(0);
  const quiet = useRef(null);
  useMotionValueEvent(p, 'change', (v) => {
    setStep(stepAt(v));
    setDone(v >= 0.999);
    setStarted(v > 0.015);
    setPan(v > CAM_IN[1] && v < CAM_IN[2] ? 0 : v > CAM_IN[3] && v < CAM_IN[4] ? 1 : -1);
    const a = prev.current;
    prev.current = v;
    if (!snd.on) return;
    snd.sizzle(v <= 0 || v >= 1 ? 0 : sizzleAt(v));
    clearTimeout(quiet.current); // the oil goes quiet when scrolling stops
    quiet.current = setTimeout(() => snd.sizzle(0), 700);
    if (v <= a) return;
    for (const [t, name] of CUES) if (a < t && v >= t) snd.play(name);
  });
  useEffect(() => { if (!inView) snd.sizzle(0); }, [inView]);
  useEffect(() => () => clearTimeout(quiet.current), []);
  // step buttons and "Watch again" scroll the page to that point of the section
  const jump = (v) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + span * END * v + (v > 0 ? 4 : 0), behavior: 'smooth' });
  };
  const bar = useTransform(p, [0, 1], ['0%', '100%']);

  return (
    <section id="made" className="mk" aria-labelledby="mk-title">
      <div className="mk-intro">
        <p className="st-eyebrow">From banana to packet</p>
        <h2 id="mk-title">How the chips are made</h2>
        <p>Three steps, from the bunch to the bag.</p>
      </div>
      {reduce ? <StillPanels /> : (
        <div className="mk-track" ref={track}>
          <div className="mk-sticky">
            <div className="mk-view" ref={view}>
              <Stage box={box} head={head} cam={camX}>
                <svg viewBox={`0 0 ${SW * 3} ${SH}`} width={SW * 3} height={SH} aria-hidden="true">
                  <Defs />
                  <m.g style={{ x: camX }}>
                    {STATIONS.map((Station, i) => (
                      <g key={i} transform={`translate(${i * SW} 0)`} clipPath={`url(#${pan < 0 ? 'mBleed' : i === pan ? 'mBleedL' : 'mBleedR'})`}
                        style={{ display: (pan < 0 ? i === step : i === pan || i === pan + 1) ? undefined : 'none' }}>
                        <Zoom lp={lps[i]} stops={ZOOM[i]}><Station lp={lps[i]} /></Zoom>
                      </g>
                    ))}
                  </m.g>
                </svg>
              </Stage>
            </div>
            {/* step buttons and the caption share one bar above the scene, so nothing covers the action */}
            <div className="mk-head" ref={headRef}>
              <ol className="mk-steps" aria-label="Steps">
                {STEPS.map((s, i) => (
                  <li key={s.key} className={i === step ? 'on' : i < step ? 'past' : ''}>
                    <button type="button" onClick={() => jump(START[i])} aria-current={i === step ? 'step' : undefined}><span>{s.n}</span>{s.title}</button>
                  </li>
                ))}
                <m.i className="mk-bar" style={{ width: bar }} aria-hidden="true" />
              </ol>
              <div className="mk-line" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  <m.div key={step} className="mk-cap" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                    <h3><span className="mk-n">{STEPS[step].n}</span>{STEPS[step].title}</h3>
                    <p>{STEPS[step].text}</p>
                  </m.div>
                </AnimatePresence>
                {done && <button type="button" className="mk-replay" onClick={() => jump(0)}>↻ Watch again</button>}
              </div>
            </div>
            <AnimatePresence>
              {!started && (
                <m.p className="mk-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  Scroll to slice, fry and pack <span aria-hidden="true">↓</span>
                </m.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </section>
  );
}
