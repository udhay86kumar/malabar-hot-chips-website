import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { useSound, SoundIcon } from './soundContext';
import { usePrice } from './FlavoursSection';

/*
 * Section 5, "Meet Kunju": a few facts, and Kunju eating from his cup of chips.
 * The first bite plays when the section comes into view (ready > lift > CRUNCH > chew), with an
 * ASMR crunch when sound is on. Tap Kunju (or a locked fact) to feed him another chip: he says
 * something, and each chip unlocks the next fact. His cup empties as he eats (three chips per cup);
 * the third chip sets off a little dance with confetti and an invitation to order Classic Salted.
 * Tap him with an empty cup and he shrugs, the cup refills, and he carries on.
 * On phones the facts sit in a swipeable row right under him, so he stays on screen while you feed
 * him. Reduced motion: no bounce or flying pieces; frames, bubbles and facts still change.
 */

const FRAMES = ['ready', 'lift', 'bite', 'chew'];
const PER_CUP = 3;
// [ms from start, frame, sound]. The first bite (on arrival) takes its time; feeding is snappier.
const FIRST = [[0, 'ready'], [650, 'lift'], [1150, 'bite', 'bite'], [1600, 'chew', 'chew'], [1900, 'chew', 'chew'], [2200, 'chew', 'chew'], [3000, 'ready']];
const FAST = [[0, 'lift'], [280, 'bite', 'bite'], [600, 'chew', 'chew'], [850, 'chew', 'chew'], [1500, 'ready']];
const PARTY = [[0, 'lift'], [280, 'bite', 'bite'], [600, 'chew', 'chew'], [850, 'chew', 'chew'], [1000, 'party', 'chime'], [3000, 'ready']];
const REFILL_MS = 1500; // shrug, then the cup refills, then the bite
// What Kunju says after each chip (the third one is the invitation).
const LINES = ['Crispy!', 'One more?', 'Now it’s your turn!', 'Coconut oil, I can tell.', 'Still crunchy!', 'Okay… one last one.', 'Mmm, Nendran.'];
const CONFETTI = Array.from({ length: 24 }, (_, i) => ({ x: (i * 37) % 100, d: (i % 6) * 0.08, c: ['#F2C14E', '#C9972B', '#7A1F2B', '#FBF7EC', '#E7A934'][i % 5], r: (i * 53) % 360, w: 6 + (i % 3) * 2 }));

const FACTS = [
  { k: 'Nendran', title: 'The chips banana', text: 'Kerala chips are made from Nendran: a long, firm banana, fried while it is still raw.' },
  { k: 'Coconut oil', title: 'The Kerala way', text: 'Every batch is fried in coconut oil, the traditional way.' },
  { k: '100 g', title: 'Packed the same day', text: 'Sliced thin, salted while hot, and sealed in 100 g packs the day they are fried.' },
];

// A few crumbs from the mouth; chips drop into the cup on a refill. Positions are % of Kunju's box.
const MOUTH = ['54%', '47%'], CUP = ['46%', '58%'];
const CRUMBS = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI * (0.1 + (i / 9) * 0.8), d = 40 + ((i * 29) % 40);
  return [Math.cos(a) * d, Math.sin(a) * d, 2.5 + (i % 3)];
});
const DROPS = [[-18, 0], [6, 0.08], [20, 0.16], [-6, 0.24], [12, 0.32]];
// every frame of every cup level, plus the shrug, so swapping frames never waits for a download
const SRCS = [...FRAMES.flatMap((f) => [3, 2, 1, 0].map((l) => `${f}-${l}`)), 'shrug-0'];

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
  const row = useRef(null);
  const inView = useInView(stage, { amount: 0.55, once: true });
  const [frame, setFrame] = useState('ready');
  const [left, setLeft] = useState(PER_CUP); // chips left in the cup
  const [refills, setRefills] = useState(0);
  const [bites, setBites] = useState(0); // chips eaten; each one re-triggers the burst and reveals a fact
  const [playing, setPlaying] = useState(false);
  const [bubble, setBubble] = useState(null);
  const [party, setParty] = useState(false);
  const price = usePrice();
  const timers = useRef([]);
  const busy = useRef(false);
  const count = useRef(0);
  const inCup = useRef(PER_CUP);
  const sndRef = useRef(snd);
  sndRef.current = snd;
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));

  const eat = (start = 0) => {
    const n = count.current + 1;
    const beats = n === 1 ? FIRST : n === PER_CUP ? PARTY : FAST;
    let talked = false;
    beats.forEach(([t, f, s], i) => later(start + t, () => {
      if (f === 'party') setParty(true);
      else setFrame(f);
      if (f === 'lift') { inCup.current -= 1; setLeft(inCup.current); } // the chip leaves the cup
      if (s) sndRef.current.play(s);
      if (f === 'bite') { count.current = n; setBites(n); }
      if (f === 'chew' && !talked) { talked = true; setBubble(LINES[(n - 1) % LINES.length]); }
      if (i === beats.length - 1) { busy.current = false; setPlaying(false); setBubble(null); setParty(false); }
    }));
  };
  const bite = () => {
    if (busy.current) return; // one chip at a time
    busy.current = true;
    setPlaying(true);
    timers.current = [];
    if (inCup.current > 0) { eat(); return; }
    // empty cup: shrug, refill, then eat
    setFrame('shrug'); setBubble('All gone!');
    later(800, () => { inCup.current = PER_CUP; setLeft(PER_CUP); setRefills((r) => r + 1); setFrame('ready'); setBubble('Refill!'); sndRef.current.play('plip'); });
    later(REFILL_MS - 100, () => setBubble(null));
    eat(REFILL_MS);
  };
  useEffect(() => { if (inView) bite(); }, [inView]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const soundOn = () => {
    const on = snd.toggle();
    if (on) setTimeout(bite, 150); // let the audio start, then take a bite to hear it
  };

  const munch = frame === 'bite' || frame === 'chew';
  const shown = reduce ? FACTS.length : Math.min(bites, FACTS.length);
  // phones: slide the facts row to the card that just unlocked
  useEffect(() => {
    const el = row.current;
    if (!el || reduce || shown === 0 || el.scrollWidth <= el.clientWidth + 4) return;
    const card = el.children[Math.min(shown, FACTS.length) - 1];
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - 16, behavior: 'smooth' });
  }, [shown, reduce]);
  const src = frame === 'shrug' ? 'shrug-0' : `${frame}-${left}`;

  return (
    <section id="kunju" className="ku" aria-labelledby="ku-title">
      <div className="ku-wrap">
        <div className="ku-head">
          <p className="st-eyebrow">Meet Kunju</p>
          <h2 id="ku-title">Our little crunch expert</h2>
          <p className="ku-lede">Kunju means “little one”. He is a Nendran banana in his best kasavu mundu, and he takes his chips very seriously.</p>
        </div>
        <div className="ku-stage" ref={stage}>
          <div className="ku-spot" aria-hidden="true" />
          {/* a gentle close-up on his face for the bite and the chew */}
          <m.div className="ku-zoom" initial={false}
            animate={{ scale: !reduce && munch ? 1.12 : 1 }}
            transition={{ type: 'spring', stiffness: munch ? 260 : 140, damping: 20 }}>
            <m.button type="button" className="ku-kunju" onClick={bite} aria-label="Feed Kunju a chip"
              initial={false}
              animate={reduce ? {} : party ? { y: [0, -22, 0, -22, 0, -10, 0], rotate: [0, -6, 6, -6, 6, 0, 0], scaleX: 1, scaleY: 1 } : munch ? { scaleY: [1, 0.95, 1.02, 1], scaleX: [1, 1.04, 0.99, 1] } : frame === 'lift' ? { y: -8, rotate: -2 } : frame === 'shrug' ? { y: 0, rotate: [0, -3, 3, 0] } : { y: [0, -6, 0], rotate: 0 }}
              transition={party ? { duration: 1.6, ease: 'easeInOut' } : munch ? { duration: 0.3 } : frame === 'lift' ? { type: 'spring', stiffness: 260, damping: 16 } : frame === 'shrug' ? { duration: 0.6 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={reduce || playing ? undefined : { scale: 1.03 }}>
              {SRCS.map((k) => (
                <img key={k} src={`/story/cup/${k}.svg`} alt="" width="300" height="420" className={k === src ? 'on' : ''} />
              ))}
            </m.button>
            {!reduce && bites > 0 && (
              <div className="ku-fx" key={`c${bites}`} aria-hidden="true">
                {CRUMBS.map(([x, y, r], i) => (
                  <m.i key={i} style={{ left: MOUTH[0], top: MOUTH[1], width: r * 2, height: r * 2 }}
                    initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x, y: [0, y, y + 150], opacity: [1, 1, 0] }}
                    transition={{ duration: 0.9, ease: 'easeOut', times: [0, 0.3, 1] }} />
                ))}
              </div>
            )}
            {!reduce && refills > 0 && (
              <div className="ku-fx" key={`r${refills}`} aria-hidden="true">
                {DROPS.map(([x, d], i) => (
                  <m.span key={i} className="ku-hop" style={{ left: CUP[0], top: CUP[1] }}
                    initial={{ x, y: -260, opacity: 0, rotate: i * 40 }} animate={{ y: 0, opacity: [0, 1, 1, 0], rotate: i * 40 + 90 }}
                    transition={{ duration: 0.5, delay: d, ease: 'easeIn', times: [0, 0.2, 0.9, 1] }}><MiniChip /></m.span>
                ))}
              </div>
            )}
          </m.div>
          <span className="ku-floor" aria-hidden="true" />
          <AnimatePresence>
            {bubble && (
              <m.p key={bubble} className="ku-bubble" role="status"
                initial={reduce ? false : { opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.25, ease: [0.3, 1.5, 0.6, 1] }}>{bubble}</m.p>
            )}
          </AnimatePresence>
          {party && !reduce && (
            <div className="ku-confetti" aria-hidden="true">
              {CONFETTI.map((c, i) => (
                <m.i key={i} style={{ left: `${c.x}%`, width: c.w, height: c.w * 1.6, background: c.c }}
                  initial={{ y: -40, rotate: c.r, opacity: 1 }} animate={{ y: 560, rotate: c.r + 360, x: [0, 14, -10, 8], opacity: [1, 1, 0] }}
                  transition={{ duration: 1.9, delay: c.d, ease: 'easeIn' }} />
              ))}
            </div>
          )}
          <AnimatePresence>
            {bites > 0 && munch && (
              <m.div key={`b${bites}`} className="ku-burst" aria-hidden="true"
                initial={{ scale: 0.5, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18 }}>
                <svg viewBox="-110 -70 220 140"><path d="M0 -66 L20 -40 L54 -58 L50 -24 L98 -24 L66 2 L100 30 L54 30 L56 64 L22 40 L0 70 L-20 40 L-58 62 L-52 28 L-100 30 L-66 0 L-98 -26 L-52 -24 L-56 -60 L-22 -40 Z" fill="#F2C14E" stroke="#7A1F2B" strokeWidth="5" strokeLinejoin="round" /></svg>
                <span>CRUNCH!</span>
              </m.div>
            )}
          </AnimatePresence>
          <div className="ku-controls">
            <p className="ku-count" aria-live="polite">
              <m.strong key={bites} initial={reduce ? false : { scale: 1.4, color: '#F2C14E' }} animate={{ scale: 1, color: '#FBF7EC' }} transition={{ duration: 0.4 }}>{bites}</m.strong>
              {bites === 1 ? ' chip eaten' : ' chips eaten'}
              <span className="ku-hint"> · Tap Kunju to feed him</span>
            </p>
            {!snd.on && <button type="button" className="ku-btn gold" onClick={soundOn}><SoundIcon on={false} /> Hear the crunch</button>}
          </div>
        </div>
        <div className="ku-side">
          <ol className="ku-facts" ref={row}>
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
                  {open && !reduce && <m.span className="ku-flash" initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 0.8 }} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
          <AnimatePresence>
            {bites >= PER_CUP && (
              <m.div className="ku-reward" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20, delay: reduce ? 0 : 0.9 }}>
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
