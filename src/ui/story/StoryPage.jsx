import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LazyMotion, domMax, m, MotionConfig, useReducedMotion } from 'framer-motion';

/*
 * Scroll-story site for Malabar Hot Chips, built one section at a time.
 * Section 1, the hero: Kunju walks in, tugs the thread, the packet drops onto a banana leaf,
 * Kunju waves, the headline fades in. Plays once, then holds the final frame.
 *
 * Everything is laid out on a 1600×900 stage (the same coordinates as brand/hero/generate.js)
 * and the stage is scaled to fit the screen.
 */

const A = '/story/';
const W = 1600, H = 900, GROUND = 744, THREAD_X = 1160;
const KH = 430, KW = (KH * 300) / 420, K_TOP = GROUND - KH * 0.967;
const PH = 480, PW = (PH * 400) / 560, PACK_X = THREAD_X + 10;
const S = KH / 420;
const K = { start: -220, pull: THREAD_X - 228 * S + KW / 2, end: 860 }; // Kunju centre x per beat

// Beats, in ms from the start. Each is the moment that phase begins.
const BEATS = [['walk', 500], ['reach', 2450], ['pull', 2800], ['drop', 3250], ['land', 3850], ['wave', 4250], ['done', 4700]];
const ORDER = ['idle', ...BEATS.map(([p]) => p)];
const at = (phase, from) => ORDER.indexOf(phase) >= ORDER.indexOf(from);

const THREAD = {
  hang: `M${THREAD_X} 100 Q${THREAD_X} 230 ${THREAD_X} 360`,
  pulled: `M${THREAD_X} 100 Q${THREAD_X} 265 ${THREAD_X} 430`,
  swing: `M${THREAD_X} 100 Q${THREAD_X + 24} 200 ${THREAD_X + 62} 290`,
};

function preload(srcs) {
  return Promise.all(srcs.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = src;
  })));
}

function Tassel() {
  return (
    <g>
      <circle r="10" fill="#C9972B" />
      <path d="M-7 6 L-10 44 M-3 6 L-4 46 M0 6 V48 M3 6 L4 46 M7 6 L10 44" stroke="#C9972B" strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
}

function Sparkle({ x, y, s, delay, show }) {
  return (
    <m.path
      d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z"
      fill="#FFF4C4" stroke="#C9972B" strokeWidth="1.5"
      style={{ x, y, transformBox: 'fill-box', transformOrigin: 'center' }}
      initial={false}
      animate={show ? { scale: [0, s * 1.3, s], rotate: [0, 90, 45], opacity: 1 } : { scale: 0, opacity: 0 }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
    />
  );
}

function Chip({ toX, toY, r, rot, delay, show }) {
  return (
    <m.g
      initial={false}
      animate={show ? { x: [PACK_X, PACK_X + toX / 2, PACK_X + toX], y: [GROUND - 40, GROUND - 120, GROUND + toY], rotate: [0, rot / 2, rot], opacity: 1 } : { x: PACK_X, y: GROUND - 40, opacity: 0 }}
      transition={{ duration: 0.55, delay, ease: 'easeOut', times: [0, 0.45, 1] }}
    >
      <g transform="scale(1 .6)">
        <ellipse rx={r} ry={r * 0.9} fill="#F2C14E" stroke="#A8761A" strokeWidth="2" />
        <ellipse rx={r * 0.55} ry={r * 0.47} fill="none" stroke="#A8761A" strokeOpacity=".35" strokeWidth="1.5" />
      </g>
    </m.g>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const wrap = useRef(null);
  const [box, setBox] = useState({ w: 1280, h: 720 });
  const [phase, setPhase] = useState('idle');
  const [run, setRun] = useState(0);

  // Fit the 1600×900 stage to the hero.
  useLayoutEffect(() => {
    const el = wrap.current;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Play once (after the art has loaded), then hold. Reduced motion goes straight to the final frame.
  useEffect(() => {
    if (reduce) { setPhase('done'); return undefined; }
    let cancelled = false;
    const timers = [];
    setPhase('idle');
    preload(['hero-stage.svg', 'kunju-walk.svg', 'kunju-pull.svg', 'kunju-wave.svg', 'packet-classic.svg'].map((f) => A + f)).then(() => {
      if (cancelled) return;
      for (const [p, t] of BEATS) timers.push(setTimeout(() => setPhase(p), t));
    });
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [reduce, run]);

  const wide = box.w / box.h >= 1.25;
  // Desktop: cover the hero, cropping a little more on the right than the left (the headline lives left).
  // Phones/tablets: show the action half of the stage; the headline sits below it.
  const k = wide ? Math.max(box.w / W, box.h / H) : box.w / 1000;
  const left = wide ? (box.w - W * k) * 0.3 : -600 * k;
  const top = wide ? (box.h - H * k) * 0.6 : 0;

  const kunjuX = phase === 'idle' ? K.start : at(phase, 'drop') ? K.end : at(phase, 'reach') ? K.pull : K.pull - 20;
  const kunjuT = phase === 'walk' ? { duration: 1.95, ease: [0.3, 0, 0.4, 1] }
    : phase === 'drop' ? { duration: 0.55, ease: 'easeOut' } : { duration: 0.35 };
  const pose = at(phase, 'land') ? 'wave' : at(phase, 'reach') ? 'pull' : 'walk';
  const thread = at(phase, 'drop') ? 'swing' : phase === 'pull' ? 'pulled' : 'hang';
  const tassel = { hang: { x: THREAD_X, y: 360, rotate: 0 }, pulled: { x: THREAD_X, y: 430, rotate: 0 }, swing: { x: THREAD_X + 62, y: 290, rotate: -28 } }[thread];
  const landed = at(phase, 'land');
  const instant = reduce ? { duration: 0 } : undefined;

  const headline = (
    <m.div
      className={`st-headline ${wide ? 'over' : 'below'}`}
      initial={false}
      animate={phase === 'done' ? 'shown' : 'hidden'}
      variants={{ shown: { transition: { staggerChildren: reduce ? 0 : 0.12 } }, hidden: {} }}
    >
      {[
        <p className="st-eyebrow" key="e">Freshly made in Pallavaram</p>,
        <h1 key="h">Thin. Golden.<br /><span>Fried in coconut oil.</span></h1>,
        <p className="st-sub" key="s">Thin-sliced Nendran bananas, salted while hot and packed the same day.</p>,
        <div className="st-ctas" key="c">
          <a className="st-btn solid" href="#flavours">Pick your crunch</a>
          <a className="st-btn line" href="#made">See how it's made</a>
        </div>,
      ].map((child) => (
        <m.div key={child.key} variants={{ hidden: { opacity: 0, y: 24 }, shown: { opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] } } }}>
          {child}
        </m.div>
      ))}
    </m.div>
  );

  return (
    <section className={`st-hero ${wide ? 'wide' : 'narrow'}`} aria-label="Malabar Hot Chips">
      <div className="st-frame" ref={wrap}>
        <div className="st-stage" style={{ width: W, height: H, transform: `translate(${left}px, ${top}px) scale(${k})` }} aria-hidden="true">
          <img className="st-bg" src={`${A}hero-stage.svg`} alt="" width={W} height={H} />

          <svg className="st-layer" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
            <defs>
              <filter id="stBlur" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="5" /></filter>
            </defs>
            {/* the thread and tassel */}
            <m.path d={THREAD.hang} initial={false} animate={{ d: THREAD[thread] }} transition={instant || (thread === 'swing' ? { type: 'spring', stiffness: 60, damping: 6 } : { duration: 0.3 })} fill="none" stroke="#7A1F2B" strokeWidth="3.5" />
            <m.g initial={false} animate={tassel} transition={instant || (thread === 'swing' ? { type: 'spring', stiffness: 60, damping: 6 } : { duration: 0.3 })}>
              <Tassel />
            </m.g>
            {/* the banana leaf unrolls just before the packet lands */}
            <m.g initial={false} animate={at(phase, 'drop') ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }} transition={instant || { duration: 0.45, ease: 'easeOut' }}
              style={{ x: PACK_X, y: GROUND + 2, transformBox: 'fill-box', transformOrigin: 'center' }}>
              <path d="M-230 0 C-150 -40 150 -40 240 0 C150 34 -150 34 -230 0 Z" fill="#3E7A3A" stroke="#2D5E2B" strokeWidth="3" />
              <path d="M-230 0 C-150 -40 150 -40 240 0" fill="none" stroke="#6FA85A" strokeWidth="3" opacity=".6" />
              <path d="M-228 0 H238" stroke="#9CC46E" strokeWidth="3" />
            </m.g>
            {/* contact shadows */}
            <m.ellipse cy={GROUND + 2} rx="70" ry="14" fill="#1A0F06" filter="url(#stBlur)" initial={false}
              animate={{ cx: kunjuX, opacity: 0.3 }} transition={instant || kunjuT} />
            <m.ellipse cx={PACK_X} cy={GROUND + 2} rx="150" ry="14" fill="#1A0F06" filter="url(#stBlur)" initial={false}
              animate={at(phase, 'drop') ? { opacity: 0.3, scale: 1 } : { opacity: 0, scale: 0.3 }}
              transition={instant || { duration: 0.6, ease: 'easeIn' }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          </svg>

          {/* Kunju: position, walk bob and pose */}
          <m.div className="st-kunju" style={{ top: K_TOP, width: KW, height: KH }} initial={false}
            animate={{ x: kunjuX - KW / 2, y: phase === 'pull' ? 18 : 0 }} transition={instant || kunjuT}>
            <m.div className="st-bob" initial={false}
              animate={phase === 'walk' ? { y: [0, -14, 0], rotate: [-2, 2, -2] } : phase === 'drop' ? { y: [0, -60, 0], rotate: 0 } : { y: 0, rotate: 0 }}
              transition={instant || (phase === 'walk' ? { duration: 0.42, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.55, ease: 'easeOut' })}>
              {['walk', 'pull', 'wave'].map((p) => (
                <img key={p} src={`${A}kunju-${p}.svg`} alt="" width={KW} height={KH} style={{ opacity: pose === p ? 1 : 0 }} />
              ))}
            </m.div>
          </m.div>

          {/* the packet drops from above and lands with a little squash */}
          <m.div className="st-packet" style={{ left: PACK_X - PW / 2, top: GROUND + 6 - PH, width: PW, height: PH }} initial={false}
            animate={at(phase, 'drop') ? { y: 0, opacity: 1 } : { y: -(GROUND + 60), opacity: 1 }}
            transition={instant || { duration: 0.6, ease: [0.55, 0, 0.9, 0.5] }}>
            <m.div className="st-squash" initial={false}
              animate={landed ? { scaleY: [0.88, 1.05, 1], scaleX: [1.08, 0.98, 1], rotate: [0, -6, -4] } : { scaleY: 1, scaleX: 1, rotate: 0 }}
              transition={instant || { duration: 0.45, ease: 'easeOut' }}>
              <img src={`${A}packet-classic.svg`} alt="" width={PW} height={PH} />
            </m.div>
          </m.div>

          <svg className="st-layer" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
            <Chip toX={-205} toY={4} r={20} rot={10} delay={0} show={landed} />
            <Chip toX={215} toY={6} r={18} rot={-20} delay={0.05} show={landed} />
            <Chip toX={180} toY={-2} r={15} rot={30} delay={0.1} show={landed} />
            <Sparkle x={PACK_X - 190} y={390} s={1.3} delay={reduce ? 0 : 0.15} show={landed} />
            <Sparkle x={PACK_X + 200} y={340} s={1} delay={reduce ? 0 : 0.3} show={landed} />
            <Sparkle x={PACK_X + 190} y={560} s={0.7} delay={reduce ? 0 : 0.45} show={landed} />
          </svg>

          {wide && headline}
        </div>
        {phase === 'done' && !reduce && (
          <button type="button" className="st-replay" onClick={() => setRun((r) => r + 1)}>↺ Replay</button>
        )}
      </div>
      {!wide && headline}
    </section>
  );
}

function Nav() {
  return (
    <header className="st-nav">
      <a href="/story/" className="st-logo" aria-label="Malabar Hot Chips"><img src="/story/logo-horizontal.svg" alt="Malabar Hot Chips" height="44" /></a>
      <nav><a href="#made">How it's made</a><a href="#flavours">Flavours</a><a className="st-shop" href="/">Shop</a></nav>
    </header>
  );
}

export default function StoryPage() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Nav />
        <main>
          <Hero />
          <section id="made" className="st-next">
            <p className="st-eyebrow">Coming next</p>
            <h2>How the chips are made</h2>
            <p>Slicing, frying in coconut oil, lifting and packing, tied to your scroll. This is the next section we'll design together.</p>
          </section>
          <section id="flavours" className="st-next alt">
            <p className="st-eyebrow">Later</p>
            <h2>Pick your crunch</h2>
            <p>The four flavour packs, floating above their cards.</p>
          </section>
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}
