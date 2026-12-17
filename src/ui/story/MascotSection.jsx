import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { useSound, SoundIcon } from './soundContext';

/*
 * Section 5, "Meet Kunju": a few facts, and Kunju taking a big bite from his cup of chips.
 * The bite plays once when the section comes into view (ready > lift > CRUNCH > chew), with an
 * ASMR crunch when sound is on. "Another bite" plays it again; turning sound on here plays it
 * straight away so it can be heard. Reduced motion: no bounce or flying crumbs, frames still change.
 */

const FRAMES = ['ready', 'lift', 'bite', 'chew'];
// [ms from start, frame, sound]
const BEATS = [[0, 'ready'], [650, 'lift'], [1150, 'bite', 'bite'], [1600, 'chew', 'chew'], [1900, 'chew', 'chew'], [2200, 'chew', 'chew'], [3000, 'ready']];

const FACTS = [
  { k: 'Nendran', title: 'The chips banana', text: 'Kerala chips are made from Nendran: a long, firm banana, fried while it is still raw.' },
  { k: 'Coconut oil', title: 'The Kerala way', text: 'Every batch is fried in coconut oil, the traditional way.' },
  { k: '100 g', title: 'Packed the same day', text: 'Sliced thin, salted while hot, and sealed in 100 g packs the day they are fried.' },
];

const CRUMBS = [[-70, -40, 6], [-40, -90, 5], [10, -110, 7], [60, -80, 5], [90, -30, 6], [-90, 10, 4], [40, -130, 4], [110, 20, 5]];

export default function MascotSection() {
  const reduce = useReducedMotion();
  const snd = useSound();
  const stage = useRef(null);
  const inView = useInView(stage, { amount: 0.55, once: true });
  const [frame, setFrame] = useState('ready');
  const [bites, setBites] = useState(0); // counts bites; each one re-triggers the burst
  const [playing, setPlaying] = useState(false);
  const timers = useRef([]);
  const sndRef = useRef(snd);
  sndRef.current = snd;

  const bite = () => {
    timers.current.forEach(clearTimeout);
    setPlaying(true);
    timers.current = BEATS.map(([t, f, s], i) => setTimeout(() => {
      setFrame(f);
      if (s) sndRef.current.play(s);
      if (i === 2) setBites((n) => n + 1);
      if (i === BEATS.length - 1) setPlaying(false);
    }, t));
  };
  useEffect(() => { if (inView) bite(); }, [inView]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const soundOn = () => {
    const on = snd.toggle();
    if (on) setTimeout(bite, 150); // let the audio start, then take a bite to hear it
  };

  const munch = frame === 'bite' || frame === 'chew';
  return (
    <section id="kunju" className="ku" aria-labelledby="ku-title">
      <div className="ku-wrap">
        <div className="ku-stage" ref={stage}>
          <div className="ku-spot" aria-hidden="true" />
          <m.div
            className="ku-kunju"
            initial={false}
            animate={reduce ? {} : munch ? { scaleY: [1, 0.93, 1.03, 1], scaleX: [1, 1.05, 0.98, 1] } : frame === 'lift' ? { y: -10, rotate: -2 } : { y: [0, -6, 0], rotate: 0 }}
            transition={munch ? { duration: 0.32 } : frame === 'lift' ? { type: 'spring', stiffness: 260, damping: 16 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {FRAMES.map((f) => (
              <img key={f} src={`/story/kunju-cup-${f}.svg`} alt="" width="300" height="420" className={f === frame ? 'on' : ''} decoding="async" />
            ))}
          </m.div>
          <span className="ku-floor" aria-hidden="true" />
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
          {!reduce && bites > 0 && (
            <div className="ku-crumbs" key={`c${bites}`} aria-hidden="true">
              {CRUMBS.map(([x, y, r], i) => (
                <m.i key={i} style={{ width: r * 2, height: r * 2 }}
                  initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x, y: [0, y, y + 160], opacity: [1, 1, 0], rotate: x * 3 }}
                  transition={{ duration: 1.1, ease: 'easeOut', times: [0, 0.35, 1] }} />
              ))}
            </div>
          )}
          <div className="ku-controls">
            {!snd.on && <button type="button" className="ku-btn gold" onClick={soundOn}><SoundIcon on={false} /> Hear the crunch</button>}
            <button type="button" className="ku-btn" onClick={bite} disabled={playing}>Another bite</button>
          </div>
        </div>
        <div className="ku-copy">
          <p className="st-eyebrow">Meet Kunju</p>
          <h2 id="ku-title">Our little crunch expert</h2>
          <p className="ku-lede">Kunju means “little one”. He is a Nendran banana in his best kasavu mundu, and he takes his chips very seriously.</p>
          <ol className="ku-facts">
            {FACTS.map((f, i) => (
              <m.li key={f.k}
                initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.5, delay: 0.15 + i * 0.15 }}>
                <span className="ku-k">{f.k}</span>
                <div><strong>{f.title}</strong><p>{f.text}</p></div>
              </m.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
