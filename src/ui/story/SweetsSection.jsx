import React, { useState } from 'react';
import { m, AnimatePresence, useReducedMotion } from 'framer-motion';

/*
 * "Something sweet": the sweet counter, after "Pick your crunch". Three sweets, each on a brass plate
 * that floats gently over its card. A sweet with photo: true uses its photo (shot on the section's maroon,
 * edges faded into the page); the others use the drawn SVG. Hover or tap a plate: it lifts and a few gold sparkles rise.
 * None of them is in the shop yet, so each card says "Coming soon", with no price and no order button.
 */

const SWEETS = [
  { key: 'palkova', name: 'Palkova', tamil: 'பால்கோவா', note: 'Milk sweet', text: 'Milk slow-cooked with sugar until soft, rich and fudgy.', colour: '#9E6B34', photo: true },
  { key: 'badusha', name: 'Badusha', tamil: 'பாதுஷா', note: 'Flaky & glazed', text: 'Flaky, layered rounds fried golden and glazed in sugar syrup.', colour: '#B86A1E', photo: true },
  { key: 'jamun', name: 'Gulab Jamun', tamil: 'குலாப் ஜாமூன்', note: 'Soaked in syrup', text: 'Soft, dark milk dumplings soaked in warm sugar syrup.', colour: '#7A3014', photo: true },
];

const SPARKS = [[-70, -60], [-30, -92], [16, -80], [58, -66], [84, -30]];

function Spark() {
  return (
    <svg viewBox="-10 -10 20 20" width="18" height="18" aria-hidden="true">
      <path d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2 Z" fill="#F2C14E" />
    </svg>
  );
}

function SweetCard({ s, i }) {
  const reduce = useReducedMotion();
  const [pop, setPop] = useState(0);
  const sparkle = () => setPop((n) => n + 1);
  return (
    <m.li
      className={`sw-item${s.photo ? ' has-photo' : ''}`}
      style={{ '--sw': s.colour }}
      initial={reduce ? false : { opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ type: 'spring', stiffness: 110, damping: 18, delay: i * 0.12 }}
    >
      <div className="sw-artzone">
        <button
          type="button"
          className={`sw-art${s.photo ? ' photo' : ''}`}
          aria-label={`${s.name}: make it sparkle`}
          onPointerEnter={(e) => e.pointerType === 'mouse' && sparkle()}
          onClick={sparkle}
        >
          <span className="sw-bob" style={{ animationDelay: `${-i * 0.9}s` }}>
            {s.photo
              ? <img src={`/story/sweet-${s.key}.webp`} width="1200" height="670" alt="" loading="lazy" decoding="async" />
              : <img src={`/story/sweet-${s.key}.svg`} width="400" height="200" alt="" loading="lazy" decoding="async" />}
          </span>
          {!reduce && (
            <AnimatePresence>
              {pop > 0 && SPARKS.map(([x, y], k) => (
                <m.span
                  key={`${pop}-${k}`}
                  className="sw-spark"
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
                  animate={{ x, y, opacity: [0, 1, 0], scale: 1, rotate: 90 }}
                  transition={{ duration: 0.9, ease: 'easeOut', delay: k * 0.05 }}
                >
                  <Spark />
                </m.span>
              ))}
            </AnimatePresence>
          )}
        </button>
      </div>
      <div className="sw-card">
        <p className="sw-note">{s.note}</p>
        <h3>{s.name}</h3>
        <p className="sw-tamil" lang="ta">{s.tamil}</p>
        <p className="sw-text">{s.text}</p>
        <div className="sw-buy"><span className="sw-tag">Sweet</span><span className="sw-soon">Coming soon</span></div>
      </div>
    </m.li>
  );
}

export default function SweetsSection() {
  return (
    <section id="sweets" className="sw" aria-labelledby="sw-title">
      <div className="sw-head">
        <p className="st-eyebrow">From our sweet counter</p>
        <h2 id="sw-title">Something sweet</h2>
        <p>Alongside the chips we make Palkova, Badusha and Gulab Jamun. They are coming to the shop soon.</p>
      </div>
      <ul className="sw-grid">
        {SWEETS.map((s, i) => <SweetCard key={s.key} s={s} i={i} />)}
      </ul>
    </section>
  );
}
