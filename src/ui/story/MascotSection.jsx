import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { useSound, SoundIcon } from './soundContext';
import { usePrice } from './FlavoursSection';

/*
 * Section 5, "Meet Kunju": a few facts, and Kunju taking a big bite from his cup of chips.
 * The bite plays once when the section comes into view (ready > lift > CRUNCH > chew), with an
 * ASMR crunch when sound is on. Tap Kunju (or a locked fact) to feed him another chip: each bite
 * is quicker, he says something in a speech bubble, and it unlocks the next fact. The third chip
 * sets off a happy dance with confetti and an invitation to order Classic Salted. Turning sound on
 * here plays a bite straight away so it can be heard. Reduced motion: no bounce, shake or flying
 * pieces; frames, bubbles and facts still change.
 */

const FRAMES = ['ready', 'lift', 'bite', 'chew'];
// [ms from start, frame, sound]. The first bite (on arrival) takes its time; feeding is snappier.
const FIRST = [[0, 'ready'], [650, 'lift'], [1150, 'bite', 'bite'], [1600, 'chew', 'chew'], [1900, 'chew', 'chew'], [2200, 'chew', 'chew'], [3000, 'ready']];
const FAST = [[0, 'lift'], [280, 'bite', 'bite'], [600, 'chew', 'chew'], [850, 'chew', 'chew'], [1500, 'ready']];
const PARTY = [[0, 'lift'], [280, 'bite', 'bite'], [600, 'chew', 'chew'], [850, 'chew', 'chew'], [1000, 'party', 'chime'], [3000, 'ready']];
// What Kunju says after each chip (the third one is the invitation).
const LINES = ['Crispy!', 'One more?', 'Now it’s your turn!', 'Coconut oil, I can tell.', 'Still crunchy!', 'Okay… one last one.', 'Mmm, Nendran.'];
const CONFETTI = Array.from({ length: 30 }, (_, i) => ({ x: (i * 37) % 100, d: (i % 6) * 0.08, c: ['#F2C14E', '#C9972B', '#7A1F2B', '#FBF7EC', '#E7A934'][i % 5], r: (i * 53) % 360, w: 6 + (i % 3) * 3 }));

const FACTS = [
  { k: 'Nendran', title: 'The chips banana', text: 'Kerala chips are made from Nendran: a long, firm banana, fried while it is still raw.' },
  { k: 'Coconut oil', title: 'The Kerala way', text: 'Every batch is fried in coconut oil, the traditional way.' },
  { k: '100 g', title: 'Packed the same day', text: 'Sliced thin, salted while hot, and sealed in 100 g packs the day they are fried.' },
];

// Crumbs fly from the mouth; chips hop out of the cup. Positions are % of Kunju's box.
const MOUTH = ['54%', '47%'], CUP = ['47%', '60%'];
const CRUMBS = Array.from({ length: 22 }, (_, i) => {
  const a = -Math.PI * (0.05 + (i / 21) * 0.9) + (i % 2 ? 0.15 : -0.1), d = 70 + ((i * 37) % 90);
  return [Math.cos(a) * d * (i % 3 ? 1.2 : 0.8), Math.sin(a) * d, 3 + (i % 4) * 1.5];
});
const HOPS = [[-120, -150, -50], [-60, -200, 30], [70, -190, -20], [130, -140, 60]];

function MiniChip() {
  return (
    <svg viewBox="-20 -14 40 28" width="34" height="24" aria-hidden="true">
      <ellipse rx="17" ry="11" fill="#F2C14E" stroke="#9A6418" strokeWidth="1.6" />
      <ellipse rx="8" ry="5" fill="none" stroke="#A8761A" strokeOpacity=".4" />
      <path d="M-10 -5 q6 -5 15 -1" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function MascotSection() {
  const reduce = useReducedMotion();
  const snd = useSound();
  const stage = useRef(null);
  const inView = useInView(stage, { amount: 0.55, once: true });
  const [frame, setFrame] = useState('ready');
  const [bites, setBites] = useState(0); // chips eaten; each one re-triggers the burst and reveals a fact
  const [playing, setPlaying] = useState(false);
  const [bubble, setBubble] = useState(null);
  const [party, setParty] = useState(false);
  const price = usePrice();
  const timers = useRef([]);
  const busy = useRef(false);
  const count = useRef(0);
  const sndRef = useRef(snd);
  sndRef.current = snd;

  const bite = () => {
    if (busy.current) return; // one chip at a time
    busy.current = true;
    setPlaying(true);
    const n = count.current + 1;
    const beats = n === 1 ? FIRST : n === 3 ? PARTY : FAST;
    let talked = false;
    timers.current = beats.map(([t, f, s], i) => setTimeout(() => {
      if (f === 'party') setParty(true);
      else setFrame(f);
      if (s) sndRef.current.play(s);
      if (f === 'bite') { count.current = n; setBites(n); }
      if (f === 'chew' && !talked) { talked = true; setBubble(LINES[(n - 1) % LINES.length]); }
      if (i === beats.length - 1) { busy.current = false; setPlaying(false); setBubble(null); setParty(false); }
    }, t));
  };
  useEffect(() => { if (inView) bite(); }, [inView]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const soundOn = () => {
    const on = snd.toggle();
    if (on) setTimeout(bite, 150); // let the audio start, then take a bite to hear it
  };

  const munch = frame === 'bite' || frame === 'chew';
  const shown = reduce ? FACTS.length : Math.min(bites, FACTS.length);
  return (
    <section id="kunju" className="ku" aria-labelledby="ku-title">
      <div className="ku-wrap">
        <m.div className="ku-stage" ref={stage}
          animate={!reduce && frame === 'bite' ? { x: [0, -9, 8, -6, 5, -2, 0], y: [0, 4, -3, 2, 0] } : { x: 0, y: 0 }}
          transition={{ duration: 0.38 }}>
          <div className="ku-spot" aria-hidden="true" />
          {/* close-up: the camera pushes in on his face for the bite and the chew */}
          <m.div className="ku-zoom" initial={false}
            animate={{ scale: !reduce && munch ? 1.28 : 1 }}
            transition={{ type: 'spring', stiffness: munch ? 320 : 140, damping: munch ? 18 : 20 }}>
            <m.button type="button" className="ku-kunju" onClick={bite} aria-label="Feed Kunju a chip"
              initial={false}
              animate={reduce ? {} : party ? { y: [0, -26, 0, -26, 0, -14, 0], rotate: [0, -8, 8, -8, 8, 0, 0], scaleX: 1, scaleY: 1 } : munch ? { scaleY: [1, 0.9, 1.05, 1], scaleX: [1, 1.07, 0.97, 1] } : frame === 'lift' ? { y: -10, rotate: -2 } : { y: [0, -6, 0], rotate: 0 }}
              transition={party ? { duration: 1.6, ease: 'easeInOut' } : munch ? { duration: 0.32 } : frame === 'lift' ? { type: 'spring', stiffness: 260, damping: 16 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={reduce || playing ? undefined : { scale: 1.03 }}>
              {FRAMES.map((f) => (
                <img key={f} src={`/story/kunju-cup-${f}.svg`} alt="" width="300" height="420" className={f === frame ? 'on' : ''} decoding="async" />
              ))}
            </m.button>
            {!reduce && bites > 0 && (
              <div className="ku-fx" key={`c${bites}`} aria-hidden="true">
                {CRUMBS.map(([x, y, r], i) => (
                  <m.i key={i} style={{ left: MOUTH[0], top: MOUTH[1], width: r * 2, height: r * 2 }}
                    initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x, y: [0, y, y + 260], opacity: [1, 1, 0], rotate: x * 4 }}
                    transition={{ duration: 1.2, ease: 'easeOut', times: [0, 0.3, 1], delay: (i % 5) * 0.015 }} />
                ))}
                {HOPS.map(([x, y, r], i) => (
                  <m.span key={`h${i}`} className="ku-hop" style={{ left: CUP[0], top: CUP[1] }}
                    initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }} animate={{ x, y: [0, y, y + 300], opacity: [0, 1, 1, 0], rotate: r * 4 }}
                    transition={{ duration: 1.1, ease: 'easeOut', times: [0, 0.35, 1], delay: 0.05 + i * 0.05 }}><MiniChip /></m.span>
                ))}
              </div>
            )}
          </m.div>
          <span className="ku-floor" aria-hidden="true" />
          <AnimatePresence>
            {bubble && (
              <m.p key={bubble} className="ku-bubble" role="status"
                initial={reduce ? false : { opacity: 0, scale: 0.5, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 380, damping: 18 }}>{bubble}</m.p>
            )}
          </AnimatePresence>
          {party && !reduce && (
            <div className="ku-confetti" aria-hidden="true">
              {CONFETTI.map((c, i) => (
                <m.i key={i} style={{ left: `${c.x}%`, width: c.w, height: c.w * 1.6, background: c.c }}
                  initial={{ y: -40, rotate: c.r, opacity: 1 }} animate={{ y: 620, rotate: c.r + 540, x: [0, 18, -14, 10], opacity: [1, 1, 0] }}
                  transition={{ duration: 1.9, delay: c.d, ease: 'easeIn' }} />
              ))}
            </div>
          )}
          <AnimatePresence>
            {bites > 0 && frame !== 'ready' && (
              <m.div key={`b${bites}`} className="ku-burst" aria-hidden="true"
                initial={{ scale: 0.3, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} exit={{ scale: 1.2, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 14 }}>
                <svg viewBox="-110 -70 220 140"><path d="M0 -66 L20 -40 L54 -58 L50 -24 L98 -24 L66 2 L100 30 L54 30 L56 64 L22 40 L0 70 L-20 40 L-58 62 L-52 28 L-100 30 L-66 0 L-98 -26 L-52 -24 L-56 -60 L-22 -40 Z" fill="#F2C14E" stroke="#7A1F2B" strokeWidth="5" strokeLinejoin="round" /></svg>
                <span>CRUNCH!</span>
              </m.div>
            )}
          </AnimatePresence>
          <div className="ku-controls">
            <p className="ku-count" aria-live="polite">
              <m.strong key={bites} initial={reduce ? false : { scale: 1.6, color: '#F2C14E' }} animate={{ scale: 1, color: '#FBF7EC' }} transition={{ duration: 0.4 }}>{bites}</m.strong>
              {bites === 1 ? ' chip eaten' : ' chips eaten'}
              <span className="ku-hint"> · Tap Kunju to feed him</span>
            </p>
            {!snd.on && <button type="button" className="ku-btn gold" onClick={soundOn}><SoundIcon on={false} /> Hear the crunch</button>}
          </div>
        </m.div>
        <div className="ku-copy">
          <p className="st-eyebrow">Meet Kunju</p>
          <h2 id="ku-title">Our little crunch expert</h2>
          <p className="ku-lede">Kunju means “little one”. He is a Nendran banana in his best kasavu mundu, and he takes his chips very seriously.</p>
          <ol className="ku-facts">
            {FACTS.map((f, i) => {
              const open = i < shown;
              return (
                <li key={f.k} className={open ? 'open' : 'locked'}>
                  <span className="ku-k">{f.k}</span>
                  <div className="ku-fact"><strong>{f.title}</strong><p>{f.text}</p></div>
                  {!open && (
                    <button type="button" className="ku-unlock" onClick={bite} disabled={playing}>
                      <MiniChip /> Feed Kunju to reveal
                    </button>
                  )}
                  {open && !reduce && <m.span className="ku-flash" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.8 }} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
          <AnimatePresence>
            {bites >= 3 && (
              <m.div className="ku-reward" initial={reduce ? false : { opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 18, delay: reduce ? 0 : 0.9 }}>
                <div>
                  <strong>Now it’s your turn!</strong>
                  <p>Classic Salted · 100 g · <b>{price}</b></p>
                </div>
                <a className="ku-order" href="/#fresh">Order fresh</a>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
