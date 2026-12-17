import React, { useLayoutEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useScroll, useTransform, useMotionValue, useMotionValueEvent, useReducedMotion } from 'framer-motion';

/*
 * Section 2, "How the chips are made": a pinned, scroll-driven walk along one counter through four
 * stations: slice, fry in coconut oil, lift and drain, weigh and pack. Scroll progress drives
 * everything (no timers). Reduced motion: four still panels, each at its finished state.
 * Each station is drawn on its own 1600×900 stage, side by side; the camera pans between them.
 */

const SW = 1600, SH = 900;
const STEPS = [
  { key: 'slice', n: '01', title: 'Slice', text: 'Raw Nendran bananas, peeled and sliced thin.' },
  { key: 'fry', n: '02', title: 'Fry', text: 'Straight into hot coconut oil, until every slice turns golden.' },
  { key: 'lift', n: '03', title: 'Lift', text: 'Lifted out with a big slotted ladle, drained, and salted while hot.' },
  { key: 'pack', n: '04', title: 'Pack', text: 'Weighed to 100 g and sealed the same day.' },
];
// Scroll windows: [start, end] of each station's own animation, and the camera's holds and pans.
const WIN = [[0.02, 0.19], [0.21, 0.46], [0.52, 0.73], [0.79, 0.97]];
const CAM_IN = [0, 0.2, 0.27, 0.47, 0.54, 0.74, 0.81, 1];
const CAM_OUT = [0, 0, -1, -1, -2, -2, -3, -3].map((v) => v * SW);
const stepAt = (p) => (p < 0.235 ? 0 : p < 0.505 ? 1 : p < 0.775 ? 2 : 3);

const RAW = '#F1E7BF', GOLD = '#F2C14E', DEEP = '#E7A934';
const rng = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

/* ---------- shared bits ---------- */

function Backdrop() {
  return (
    <g>
      <rect width={SW} height="520" fill="url(#mWall)" />
      <rect y="500" width={SW} height="400" fill="url(#mWood)" />
      <path d={`M0 500 H${SW}`} stroke="#E2AE6E" strokeWidth="3" opacity=".8" />
      {[560, 620, 700, 790, 860].map((y, i) => (
        <path key={y} d={`M0 ${y} C400 ${y - 8 + i * 3} 900 ${y + 10} ${SW} ${y - 4}`} stroke="#7A5228" strokeWidth={1.5 + (i % 2)} opacity=".22" fill="none" />
      ))}
      <ellipse cx="800" cy="640" rx="760" ry="300" fill="url(#mPool)" />
    </g>
  );
}

function Chip({ x, y, r = 24, fill = GOLD, rot = 0, sy = 0.62 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${sy})`}>
      <m.ellipse rx={r} ry={r * 0.92} fill={fill} stroke="#A8761A" strokeWidth="2" />
      <ellipse rx={r * 0.55} ry={r * 0.48} fill="none" stroke="#A8761A" strokeOpacity=".3" strokeWidth="1.6" />
      <path d={`M${-r * 0.6} ${-r * 0.35} q${r * 0.4} ${-r * 0.3} ${r * 0.9} 0`} stroke="#fff" strokeOpacity=".4" strokeWidth="2.5" fill="none" />
    </g>
  );
}

function Uruli({ cx, cy, children }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + 150} rx="470" ry="40" fill="#1A0F06" opacity=".3" filter="url(#mBlur)" />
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
        <path key={d} className="mk-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x + d} ${y} c-30 -50 30 -90 0 -140 c-20 -40 20 -70 4 -110`} fill="none" stroke="#fff" strokeWidth={16 - i * 3} strokeLinecap="round" opacity=".5" filter="url(#mBlur)" />
      ))}
    </m.g>
  );
}

/* ---------- 01 slice ---------- */

function SliceStation({ lp }) {
  const cutX = useTransform(lp, [0, 1], [1110, 600]);
  const cutW = useTransform(cutX, (v) => v - 380);
  const knifeY = useTransform(lp, (v) => -Math.abs(Math.sin(v * Math.PI * 9)) * 110);
  const N = 16;
  const pile = Array.from({ length: N }, (_, i) => ({ x: 1150 + (i % 4) * 46 + ((i / 4) | 0) * 8, y: 600 + ((i / 4) | 0) * 40 + (i % 2) * 6, rot: (i * 37) % 60 - 30, t: (i + 1) / (N + 1) }));
  return (
    <g>
      <Backdrop />
      {/* whole bananas and peel */}
      <g transform="translate(150 450) rotate(-8)">
        {[0, 40].map((d) => (
          <path key={d} d={`M0 ${d} C120 ${d - 60} 330 ${d - 60} 430 ${d + 10}`} fill="none" stroke="#7E8A2A" strokeWidth="46" strokeLinecap="round" />
        ))}
        {[0, 40].map((d) => (
          <path key={`h${d}`} d={`M10 ${d - 6} C130 ${d - 64} 320 ${d - 64} 420 ${d + 2}`} fill="none" stroke="#B5B23E" strokeWidth="14" strokeLinecap="round" opacity=".7" />
        ))}
      </g>
      <g transform="translate(130 700)">
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${i * 60} 0 C${i * 60 + 40} -30 ${i * 60 + 120} -20 ${i * 60 + 170} ${20 + i * 10}`} fill="none" stroke="#6E7A24" strokeWidth="18" strokeLinecap="round" />
        ))}
      </g>
      {/* board */}
      <ellipse cx="860" cy="800" rx="470" ry="30" fill="#1A0F06" opacity=".25" filter="url(#mBlur)" />
      <rect x="400" y="560" width="920" height="230" rx="34" fill="#D9A86A" stroke="#9A6A34" strokeWidth="4" />
      <rect x="400" y="760" width="920" height="30" rx="14" fill="#B27F44" />
      {[600, 640, 700].map((y) => <path key={y} d={`M430 ${y} C700 ${y - 6} 1000 ${y + 8} 1290 ${y}`} stroke="#B27F44" strokeWidth="2" opacity=".5" fill="none" />)}
      {/* the peeled banana, cut from its right end */}
      <clipPath id="mCut"><m.rect x="380" y="560" height="200" width={cutW} /></clipPath>
      <g clipPath="url(#mCut)">
        <path d="M470 676 C560 600 900 596 1130 640 C1150 660 1140 690 1120 696 C900 668 600 680 500 712 C470 710 458 690 470 676 Z" fill="url(#mFlesh)" stroke="#C9B86A" strokeWidth="3" />
        <path d="M520 664 C700 626 900 624 1100 650" stroke="#FFF9DC" strokeWidth="6" opacity=".7" fill="none" strokeLinecap="round" />
      </g>
      {/* slices fan out as they are cut */}
      {pile.map((s, i) => <PileSlice key={i} lp={lp} {...s} />)}
      {/* knife */}
      <m.g style={{ x: cutX, y: knifeY }}>
        <g transform="translate(0 540) rotate(8)">
          <path d="M-6 120 L-6 -120 C30 -120 60 -40 40 120 Z" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="3" />
          <path d="M0 -110 V110" stroke="#fff" strokeWidth="3" opacity=".5" />
          <rect x="-16" y="-260" width="30" height="140" rx="10" fill="#5B3A12" />
          {[-230, -170].map((y) => <circle key={y} cx="-1" cy={y} r="4" fill="#C9972B" />)}
        </g>
      </m.g>
    </g>
  );
}

function PileSlice({ lp, x, y, rot, t }) {
  const o = useTransform(lp, [t - 0.02, t], [0, 1]);
  const dy = useTransform(lp, [t - 0.02, t + 0.03], [-30, 0]);
  return (
    <m.g style={{ opacity: o, y: dy }}>
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 .62)`}>
        <ellipse rx="26" ry="24" fill={RAW} stroke="#C9B86A" strokeWidth="2" />
        <ellipse rx="14" ry="12" fill="none" stroke="#C9B86A" strokeOpacity=".5" strokeWidth="1.6" />
      </g>
    </m.g>
  );
}

/* ---------- 02 fry ---------- */

function FryStation({ lp }) {
  const r = rng(5);
  const slices = Array.from({ length: 22 }, (_, i) => ({ x: 800 + (r() - 0.5) * 760, y: 580 + (r() - 0.5) * 150, rot: r() * 180, t: 0.04 + (i / 22) * 0.3 }));
  const fill = useTransform(lp, [0.35, 0.75, 1], [RAW, GOLD, DEEP]);
  const steam = useTransform(lp, [0.2, 0.6], [0.2, 1]);
  return (
    <g>
      <Backdrop />
      {/* coconut oil bottle and coconut halves */}
      <g transform="translate(1290 250)">
        <rect x="0" y="40" width="120" height="200" rx="26" fill="#FFF6DC" fillOpacity=".55" stroke="#C9B98A" strokeWidth="3" />
        <rect x="6" y="110" width="108" height="124" rx="20" fill="#F7E7A8" fillOpacity=".8" />
        <rect x="36" y="0" width="48" height="46" rx="8" fill="#C9972B" />
        <rect x="16" y="140" width="88" height="50" rx="6" fill="#FBF7EC" stroke="#C9972B" strokeWidth="2" />
        <text x="60" y="163" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill="#1F4D3A">Coconut</text>
        <text x="60" y="181" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill="#1F4D3A">oil</text>
      </g>
      <g transform="translate(1440 520)">
        <ellipse cx="0" cy="40" rx="96" ry="34" fill="#5B3A12" /><ellipse cx="0" cy="34" rx="82" ry="26" fill="#FBF7EC" /><ellipse cx="0" cy="34" rx="62" ry="16" fill="#F1EBDD" />
        <ellipse cx="40" cy="170" rx="100" ry="70" fill="#6B4A22" /><path d="M-40 140 q40 -30 90 -10" stroke="#4A3318" strokeWidth="6" fill="none" />
      </g>
      {/* flame glow under the pan */}
      <g className="mk-flame">
        <ellipse cx="800" cy="760" rx="380" ry="60" fill="#FF9F2E" opacity=".35" filter="url(#mBlur)" />
      </g>
      <Uruli cx={800} cy={560}>
        {slices.map((s, i) => <FrySlice key={i} lp={lp} fill={fill} {...s} />)}
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} className="mk-bubble" style={{ animationDelay: `${(i * 0.37) % 2}s` }} cx={400 + ((i * 131) % 800)} cy={520 + ((i * 47) % 110)} r={3 + (i % 4)} fill="#FFF4C4" opacity=".7" />
        ))}
      </Uruli>
      <Steam x={800} y={470} o={steam} />
    </g>
  );
}

function FrySlice({ lp, x, y, rot, t, fill }) {
  const dy = useTransform(lp, [t, t + 0.06], [-620, 0]);
  const o = useTransform(lp, [t, t + 0.01], [0, 1]);
  const drift = useTransform(lp, [0.3, 1], [0, ((rot % 2) - 0.5) * 30]);
  return (
    <m.g style={{ y: dy, x: drift, opacity: o }}>
      <Chip x={x} y={y} r={25} rot={rot} fill={fill} />
    </m.g>
  );
}

/* ---------- 03 lift ---------- */

function LiftStation({ lp }) {
  // ladle path: in from the top right, down into the oil, up and over to the basket, tip, out
  const lx = useTransform(lp, [0, 0.2, 0.42, 0.66, 0.82, 1], [1300, 600, 600, 1170, 1170, 1500]);
  const ly = useTransform(lp, [0, 0.2, 0.3, 0.42, 0.66, 0.82, 1], [-200, 470, 560, 380, 330, 330, -200]);
  const tilt = useTransform(lp, [0.64, 0.74, 0.84], [0, 38, 0]);
  const inLadle = useTransform(lp, [0.3, 0.36, 0.7, 0.74], [0, 1, 1, 0]);
  const inOil = useTransform(lp, [0.28, 0.36], [1, 0.15]);
  const heap = useTransform(lp, [0.7, 0.86], [0, 1]);
  const drip = useTransform(lp, [0.38, 0.62], [1, 0]);
  const dripY = useTransform(lp, (v) => ((v * 14) % 1) * 160);
  const r = rng(9);
  const oil = Array.from({ length: 16 }, () => ({ x: 560 + (r() - 0.5) * 600, y: 590 + (r() - 0.5) * 120, rot: r() * 180 }));
  return (
    <g>
      <Backdrop />
      <g transform="translate(-180 0)">
        <Uruli cx={760} cy={590}>
          <m.g style={{ opacity: inOil }}>{oil.map((c, i) => <Chip key={i} x={c.x + 200} y={c.y} r={24} rot={c.rot} fill={DEEP} />)}</m.g>
        </Uruli>
      </g>
      {/* cane basket lined with paper */}
      <g transform="translate(1190 610)">
        <ellipse cx="0" cy="150" rx="250" ry="34" fill="#1A0F06" opacity=".3" filter="url(#mBlur)" />
        <path d="M-240 0 C-220 140 220 140 240 0 Z" fill="#C08A4E" stroke="#7A5228" strokeWidth="4" />
        {[-180, -120, -60, 0, 60, 120, 180].map((x) => <path key={x} d={`M${x} 8 C${x * 0.9} 60 ${x * 0.8} 100 ${x * 0.7} 120`} stroke="#8A5E2A" strokeWidth="4" fill="none" />)}
        {[30, 60, 90].map((y) => <path key={y} d={`M${-236 + y * 0.3} ${y} C-100 ${y + 26} 100 ${y + 26} ${236 - y * 0.3} ${y}`} stroke="#E2B47A" strokeWidth="3" fill="none" opacity=".7" />)}
        <ellipse cx="0" cy="0" rx="240" ry="60" fill="#8A5E2A" />
        <ellipse cx="0" cy="-4" rx="214" ry="46" fill="#FBF7EC" />
        <m.g style={{ scale: heap, originY: '100%' }}>
          {Array.from({ length: 22 }, (_, i) => <Chip key={i} x={-170 + (i % 7) * 56 + ((i / 7) | 0) * 20} y={-6 - ((i / 7) | 0) * 26 + (i % 2) * 6} r={26} rot={(i * 41) % 180} fill={i % 3 ? GOLD : DEEP} />)}
        </m.g>
      </g>
      {/* slotted ladle */}
      <m.g style={{ x: lx, y: ly }}>
        <m.g style={{ rotate: tilt }}>
          <path d="M120 -20 L520 -420" stroke="#8C979E" strokeWidth="18" strokeLinecap="round" />
          <path d="M120 -20 L520 -420" stroke="#D5DCE0" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="0" cy="0" rx="150" ry="52" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="4" />
          {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={-110 + (i % 6) * 44} cy={-20 + ((i / 6) | 0) * 20} r="4" fill="#6F7C84" />)}
          <m.g style={{ opacity: inLadle }}>
            {Array.from({ length: 9 }, (_, i) => <Chip key={i} x={-100 + (i % 5) * 50} y={-24 - ((i / 5) | 0) * 22} r={24} rot={i * 33} fill={DEEP} />)}
          </m.g>
          <m.g style={{ opacity: drip }}>
            {[-80, -20, 50, 100].map((x, i) => (
              <m.path key={x} style={{ y: dripY }} d={`M${x} ${30 + i * 12} q6 12 0 18 q-6 -6 0 -18z`} fill="#E9B13E" />
            ))}
          </m.g>
        </m.g>
      </m.g>
    </g>
  );
}

/* ---------- 04 pack ---------- */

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
  const stamp = useTransform(lp, [0.88, 0.96], [0, 1]);
  const stampRot = useTransform(lp, [0.88, 0.96], [-40, -12]);
  const PX = 820, PB = 700, PW = 300, PH = 420;
  return (
    <g>
      <Backdrop />
      {/* scale */}
      <ellipse cx={PX} cy="820" rx="300" ry="26" fill="#1A0F06" opacity=".3" filter="url(#mBlur)" />
      <path d={`M${PX - 280} 720 h560 l-26 96 h-508 z`} fill="#EFE6D2" stroke="#B8A98A" strokeWidth="4" />
      <rect x={PX - 240} y={PB} width="480" height="22" rx="8" fill="url(#mSteel)" stroke="#6F7C84" strokeWidth="3" />
      <rect x={PX - 92} y="744" width="184" height="54" rx="10" fill="#1F2A24" />
      <m.text x={PX} y="784" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="34" fontWeight="700" fill="#9BE58A">{gramsText}</m.text>
      {/* open packet: the top crimp is hidden until the sealer presses it */}
      <clipPath id="mPackBody"><rect x={PX - PW / 2} y={PB - PH * 0.89} width={PW} height={PH * 0.89} /></clipPath>
      <clipPath id="mPackTop"><rect x={PX - PW / 2} y={PB - PH} width={PW} height={PH * 0.115} /></clipPath>
      <image href="/story/packet-classic.svg" x={PX - PW / 2} y={PB - PH} width={PW} height={PH} clipPath="url(#mPackBody)" />
      <m.image href="/story/packet-classic.svg" x={PX - PW / 2} y={PB - PH} width={PW} height={PH} clipPath="url(#mPackTop)" style={{ opacity: sealed }} />
      <m.ellipse cx={PX} cy={PB - PH * 0.885} rx={PW * 0.41} ry="14" fill="#3A2A14" style={{ opacity: mouth }} />
      {/* chips pouring in */}
      <m.g style={{ opacity: pour }}>
        {Array.from({ length: 7 }, (_, i) => <PourChip key={i} fall={fall} i={i} x={PX + 10} top={PB - PH - 250} bottom={PB - PH * 0.86} />)}
      </m.g>
      {/* steel scoop */}
      <m.g style={{ x: PX + 70, y: scoopY }}>
        <m.g style={{ rotate: scoopTilt, originX: '0%', originY: '50%' }}>
          <g transform={`translate(0 ${PB - PH - 280})`}>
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
        {[-120, -40, 50, 130].map((d, i) => <circle key={d} cx={PX + d} cy={PB - PH - 10 - i * 8} r={28 + i * 4} fill="#fff" opacity=".6" filter="url(#mBlur)" />)}
      </m.g>
      {/* stamp */}
      <m.g style={{ x: PX + 280, y: 330, scale: stamp, rotate: stampRot }}>
        <circle r="92" fill="#FBF7EC" stroke="#7A1F2B" strokeWidth="6" />
        <circle r="76" fill="none" stroke="#7A1F2B" strokeWidth="2" strokeDasharray="4 6" />
        <text y="-14" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="22" fontWeight="900" letterSpacing="2" fill="#7A1F2B">PACKED</text>
        <text y="18" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="26" fontWeight="900" letterSpacing="2" fill="#7A1F2B">TODAY</text>
        <text y="46" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700" letterSpacing="2" fill="#7A1F2B">PALLAVARAM</text>
      </m.g>
    </g>
  );
}

function PourChip({ fall, i, x, top, bottom }) {
  const y = useTransform(fall, (v) => top + (((v + i / 7) % 1) * (bottom - top)));
  const xs = useTransform(fall, (v) => x + Math.sin((v + i / 7) * 6) * 18 + (i % 3) * 14 - 14);
  return (
    <m.g style={{ x: xs, y }}>
      <Chip x={0} y={0} r={20} rot={i * 50} fill={i % 2 ? GOLD : DEEP} />
    </m.g>
  );
}

/* ---------- the section ---------- */

const STATIONS = [SliceStation, FryStation, LiftStation, PackStation];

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
      <filter id="mBlur" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="8" /></filter>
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

function Stage({ box, children }) {
  const wide = box.w / box.h >= 1.25;
  const k = wide ? Math.max(box.w / SW, box.h / SH) : box.w / 900;
  const left = wide ? (box.w - SW * k) / 2 : -360 * k;
  const top = wide ? (box.h - SH * k) * 0.6 : (box.h - SH * k) / 2;
  return <div className="mk-stage" style={{ transform: `translate(${left}px, ${top}px) scale(${k})` }}>{children}</div>;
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
              <svg viewBox={`0 0 ${SW} ${SH}`} aria-hidden="true"><Defs /><Station lp={done} /></svg>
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
  const track = useRef(null);
  const view = useRef(null);
  const box = useFit(view, !reduce);
  const { scrollYProgress: p } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const camX = useTransform(p, CAM_IN, CAM_OUT);
  const lps = WIN.map(([a, b]) => useTransform(p, [a, b], [0, 1], { clamp: true })); // fixed length, hook order is stable
  const [step, setStep] = useState(0);
  useMotionValueEvent(p, 'change', (v) => setStep(stepAt(v)));
  const bar = useTransform(p, [0, 1], ['0%', '100%']);

  return (
    <section id="made" className="mk" aria-labelledby="mk-title">
      <div className="mk-intro">
        <p className="st-eyebrow">From banana to packet</p>
        <h2 id="mk-title">How the chips are made</h2>
        <p>{reduce ? 'Four steps, from the board to the bag.' : 'Scroll to follow a Nendran banana from the board to the bag.'}</p>
      </div>
      {reduce ? <StillPanels /> : (
        <div className="mk-track" ref={track}>
          <div className={`mk-sticky ${box.w / box.h >= 1.25 ? 'wide' : 'narrow'}`}>
            <div className="mk-view" ref={view}>
              <Stage box={box}>
                <svg viewBox={`0 0 ${SW * 4} ${SH}`} width={SW * 4} height={SH} aria-hidden="true">
                  <Defs />
                  <m.g style={{ x: camX }}>
                    {STATIONS.map((Station, i) => (
                      <g key={i} transform={`translate(${i * SW} 0)`}><Station lp={lps[i]} /></g>
                    ))}
                  </m.g>
                </svg>
              </Stage>
            </div>
            <ol className="mk-steps" aria-label="Steps">
              {STEPS.map((s, i) => (
                <li key={s.key} className={i === step ? 'on' : i < step ? 'past' : ''} aria-current={i === step ? 'step' : undefined}>
                  <span>{s.n}</span>{s.title}
                </li>
              ))}
              <m.i className="mk-bar" style={{ width: bar }} aria-hidden="true" />
            </ol>
            <div className="mk-caption" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <m.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                  <p className="mk-n">{STEPS[step].n}</p>
                  <h3>{STEPS[step].title}</h3>
                  <p>{STEPS[step].text}</p>
                </m.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
