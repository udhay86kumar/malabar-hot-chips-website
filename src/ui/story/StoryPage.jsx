import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LazyMotion, domMax, m, MotionConfig, useReducedMotion } from 'framer-motion';
import { createSfx } from './sound';

/*
 * Scroll-story site for Malabar Hot Chips, built one section at a time.
 * Section 1, the hero (about 7 s): Kunju walks in, stops and looks up, tugs the thread, the packet
 * drops in slow motion onto a banana leaf (dust, a small shake, chips spill), Kunju waves, the headline
 * fades in. Plays once, then holds the final frame. Sound is off until the visitor turns it on.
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
const BEATS = [['walk', 700], ['reach', 3400], ['pull', 4300], ['drop', 4800], ['land', 5900], ['wave', 6350], ['done', 6850]];
const WALK_MS = 2650, STEP_MS = 265;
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

function Dust({ show }) {
  const puffs = [[-250, -30, 1.3], [-170, -60, 1], [-90, -40, 0.8], [100, -45, 0.8], [180, -62, 1.05], [260, -28, 1.3], [-30, -70, 0.7], [40, -80, 0.6]];
  const flecks = Array.from({ length: 14 }, (_, i) => [((i * 97) % 520) - 260, -40 - ((i * 53) % 120)]);
  return (
    <g>
      {puffs.map(([dx, dy, s], i) => (
        <m.circle key={`p${i}`} cx={PACK_X} cy={GROUND - 6} r="34" fill="#FBF1D8" filter="url(#stBlur)" initial={false}
          animate={show ? { x: [0, dx], y: [0, dy], scale: [0.3, s * 1.6], opacity: [0.95, 0] } : { opacity: 0 }}
          transition={{ duration: 0.9 + (i % 3) * 0.15, ease: 'easeOut' }} />
      ))}
      {flecks.map(([dx, dy], i) => (
        <m.circle key={`f${i}`} cx={PACK_X} cy={GROUND - 10} r={2 + (i % 3)} fill={i % 4 ? '#FFF6DE' : '#F2C14E'} initial={false}
          animate={show ? { x: [0, dx * 0.5, dx], y: [0, dy, dy + 60], opacity: [1, 1, 0] } : { opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut', times: [0, 0.5, 1] }} />
      ))}
    </g>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const wrap = useRef(null);
  const sfx = useRef(null);
  const [box, setBox] = useState({ w: 1280, h: 720 });
  const [phase, setPhase] = useState('idle');
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [sound, setSound] = useState(false);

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
    preload(['hero-stage.svg', 'kunju-walk-a.svg', 'kunju-walk-b.svg', 'kunju-look.svg', 'kunju-pull.svg', 'kunju-wave.svg', 'packet-classic.svg'].map((f) => A + f)).then(() => {
      if (cancelled) return;
      for (const [p, t] of BEATS) timers.push(setTimeout(() => setPhase(p), t));
    });
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [reduce, run]);

  // Walk cycle: alternate the two contact frames, one footstep each.
  useEffect(() => {
    if (phase !== 'walk') return undefined;
    const id = setInterval(() => { setStep((n) => n + 1); if (sfx.current) sfx.current.step(); }, STEP_MS);
    return () => clearInterval(id);
  }, [phase]);

  // Sound cues, only once the visitor has turned sound on.
  useEffect(() => {
    const s = sfx.current;
    if (!s) return;
    if (phase === 'pull') setTimeout(() => s.twang(), 180);
    if (phase === 'drop') s.whoosh();
    if (phase === 'land') { s.thud(); s.crunch(); }
    if (phase === 'wave') s.chime();
  }, [phase]);
  useEffect(() => () => { if (sfx.current) sfx.current.close(); }, []);

  const toggleSound = () => {
    if (sound) { setSound(false); if (sfx.current) { sfx.current.close(); sfx.current = null; } return; }
    sfx.current = createSfx();
    if (!sfx.current) return;
    sfx.current.resume();
    setSound(true);
    if (phase === 'done' && !reduce) setRun((r) => r + 1); // hear it from the start
  };

  const wide = box.w / box.h >= 1.25;
  // Desktop: cover the hero, cropping a little more on the right than the left (the headline lives left).
  // Phones/tablets: show the action half of the stage; the headline sits below it.
  const k = wide ? Math.max(box.w / W, box.h / H) : box.w / 1000;
  const left = wide ? (box.w - W * k) * 0.3 : -600 * k;
  const top = wide ? (box.h - H * k) * 0.6 : 0;

  const kunjuX = phase === 'idle' ? K.start : at(phase, 'drop') ? K.end : K.pull;
  const kunjuT = phase === 'walk' ? { duration: WALK_MS / 1000, ease: [0.3, 0, 0.45, 1] }
    : phase === 'drop' ? { duration: 0.7, ease: 'easeOut' } : { duration: 0.35 };
  const pose = at(phase, 'land') ? 'wave' : phase === 'pull' ? 'pull' : at(phase, 'reach') ? 'look' : step % 2 ? 'walk-b' : 'walk-a';
  const thread = at(phase, 'drop') ? 'swing' : phase === 'pull' ? 'pulled' : 'hang';
  const tassel = { hang: { x: THREAD_X, y: 360, rotate: 0 }, pulled: { x: THREAD_X, y: 430, rotate: 0 }, swing: { x: THREAD_X + 62, y: 290, rotate: -28 } }[thread];
  const landed = at(phase, 'land');
  const instant = reduce ? { duration: 0 } : undefined;

  // One bounce per footstep (squash on contact, stretch in the air); a hop on arrival; a hop back in surprise.
  const bob = phase === 'walk'
    ? { y: [0, -30, step % 2 ? 0.01 : 0], scaleY: [0.93, 1.05, 0.95], scaleX: [1.05, 0.97, 1.03], rotate: step % 2 ? 4 : -4 }
    : phase === 'reach' ? { y: [0, -36, 0], scaleY: [0.92, 1.06, 1], scaleX: [1.06, 0.96, 1], rotate: 0 }
      : phase === 'pull' ? { y: 22, scaleY: 0.92, scaleX: 1.05, rotate: 0 }
        : phase === 'drop' ? { y: [0, -70, 0], scaleY: [1.06, 1.02, 0.96, 1], scaleX: 1, rotate: [0, -6, 0] }
          : { y: 0, scaleY: 1, scaleX: 1, rotate: 0 };
  const bobT = instant || (phase === 'walk' ? { duration: STEP_MS / 1000, ease: 'easeOut' }
    : phase === 'pull' ? { type: 'spring', stiffness: 300, damping: 14 } : { duration: phase === 'drop' ? 0.7 : 0.4, ease: 'easeOut' });

  // Camera: push in while Kunju looks up and tugs, release with a small shake on landing.
  const cam = landed
    ? { scale: 1, x: [0, -9, 8, -5, 3, 0], y: [0, 6, -5, 3, -1, 0] }
    : at(phase, 'reach') ? { scale: 1.06, x: 0, y: 0 } : { scale: 1, x: 0, y: 0 };
  const camT = instant || (landed ? { duration: 0.5, ease: 'easeOut', scale: { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] } } : { duration: 1.6, ease: [0.4, 0, 0.2, 1] });

  const headline = (
    <m.div
      className={`st-headline ${wide ? 'over' : 'below'}`}
      initial={false}
      animate={phase === 'done' ? 'shown' : 'hidden'}
      variants={{ shown: { transition: { staggerChildren: reduce ? 0 : 0.14 } }, hidden: {} }}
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
        <m.div key={child.key} variants={{ hidden: { opacity: 0, y: 24 }, shown: { opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { duration: 0.7, ease: [0.2, 0.7, 0.2, 1] } } }}>
          {child}
        </m.div>
      ))}
    </m.div>
  );

  return (
    <section className={`st-hero ${wide ? 'wide' : 'narrow'}`} aria-label="Malabar Hot Chips">
      <div className="st-frame" ref={wrap}>
        <div className="st-stage" style={{ width: W, height: H, transform: `translate(${left}px, ${top}px) scale(${k})` }}>
          <m.div className="st-cam" aria-hidden="true" initial={false} animate={cam} transition={camT}>
            <img className="st-bg" src={`${A}hero-stage.svg`} alt="" width={W} height={H} />

            <svg className="st-layer" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
              <defs>
                <filter id="stBlur" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="6" /></filter>
              </defs>
              {/* the thread and tassel */}
              <m.path d={THREAD.hang} initial={false} animate={{ d: THREAD[thread] }} transition={instant || (thread === 'swing' ? { type: 'spring', stiffness: 50, damping: 5 } : { duration: 0.25 })} fill="none" stroke="#7A1F2B" strokeWidth="3.5" />
              <m.g initial={false} animate={tassel} transition={instant || (thread === 'swing' ? { type: 'spring', stiffness: 50, damping: 5 } : { duration: 0.25 })}>
                <Tassel />
              </m.g>
              {/* the banana leaf unrolls while the packet falls */}
              <m.g initial={false} animate={at(phase, 'drop') ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }} transition={instant || { duration: 0.6, delay: 0.15, ease: 'easeOut' }}
                style={{ x: PACK_X, y: GROUND + 2, transformBox: 'fill-box', transformOrigin: 'center' }}>
                <path d="M-230 0 C-150 -40 150 -40 240 0 C150 34 -150 34 -230 0 Z" fill="#3E7A3A" stroke="#2D5E2B" strokeWidth="3" />
                <path d="M-230 0 C-150 -40 150 -40 240 0" fill="none" stroke="#6FA85A" strokeWidth="3" opacity=".6" />
                <path d="M-228 0 H238" stroke="#9CC46E" strokeWidth="3" />
              </m.g>
              {/* contact shadows */}
              <m.ellipse cy={GROUND + 2} rx="70" ry="14" fill="#1A0F06" filter="url(#stBlur)" initial={false}
                animate={{ cx: kunjuX, opacity: 0.3 }} transition={instant || kunjuT} />
              <m.ellipse cx={PACK_X} cy={GROUND + 2} rx="150" ry="14" fill="#1A0F06" filter="url(#stBlur)" initial={false}
                animate={at(phase, 'drop') ? { opacity: 0.32, scale: 1 } : { opacity: 0, scale: 0.2 }}
                transition={instant || { duration: 1.1, ease: [0.7, 0, 1, 1] }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            </svg>

            {/* Kunju: position, footstep bounce and pose */}
            <m.div className="st-kunju" style={{ top: K_TOP, width: KW, height: KH }} initial={false}
              animate={{ x: kunjuX - KW / 2 }} transition={instant || kunjuT}>
              <m.div className="st-bob" initial={false} animate={bob} transition={bobT}>
                {['walk-a', 'walk-b', 'look', 'pull', 'wave'].map((p) => (
                  <img key={p} src={`${A}kunju-${p}.svg`} alt="" width={KW} height={KH} style={{ opacity: pose === p ? 1 : 0 }} />
                ))}
              </m.div>
            </m.div>

            {/* the packet: fast into frame, slow motion past Kunju, then a hard landing with a squash */}
            <m.div className="st-packet" style={{ left: PACK_X - PW / 2, top: GROUND + 6 - PH, width: PW, height: PH }} initial={false}
              animate={at(phase, 'drop') ? { y: [-(GROUND + 60), -330, -90, 0], rotate: [12, 6, 1, 0] } : { y: -(GROUND + 60), rotate: 12 }}
              transition={instant || { duration: 1.1, times: [0, 0.22, 0.86, 1], ease: ['easeIn', 'linear', 'easeIn'] }}>
              <m.div className="st-squash" initial={false}
                animate={landed ? { scaleY: [0.84, 1.06, 0.98, 1], scaleX: [1.1, 0.97, 1.01, 1], rotate: [0, -7, -3, -4] } : { scaleY: 1, scaleX: 1, rotate: 0 }}
                transition={instant || { duration: 0.6, ease: 'easeOut' }}>
                <img src={`${A}packet-classic.svg`} alt="" width={PW} height={PH} />
              </m.div>
            </m.div>

            <svg className="st-layer" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
              {!reduce && <Dust show={landed} />}
              <Chip toX={-205} toY={4} r={20} rot={10} delay={0.05} show={landed} />
              <Chip toX={215} toY={6} r={18} rot={-20} delay={0.1} show={landed} />
              <Chip toX={180} toY={-2} r={15} rot={30} delay={0.15} show={landed} />
              <Sparkle x={PACK_X - 190} y={390} s={1.3} delay={reduce ? 0 : 0.5} show={at(phase, 'wave')} />
              <Sparkle x={PACK_X + 200} y={340} s={1} delay={reduce ? 0 : 0.65} show={at(phase, 'wave')} />
              <Sparkle x={PACK_X + 190} y={560} s={0.7} delay={reduce ? 0 : 0.8} show={at(phase, 'wave')} />
            </svg>
          </m.div>

          {wide && headline}
        </div>
        <div className="st-controls">
          <button type="button" className="st-ctl" aria-pressed={sound} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
              {sound ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
            </svg>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
          {phase === 'done' && !reduce && (
            <button type="button" className="st-ctl" onClick={() => setRun((r) => r + 1)}>↺ Replay</button>
          )}
        </div>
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
