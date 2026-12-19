import React, { useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';

/*
 * Seasonal New Year strip above the homepage nav.
 * Shows from 19 Dec until the end of 3 Jan (India time): a live countdown before midnight,
 * then "Happy New Year" with a firework burst. No offers or prices are claimed.
 * Visitors can close it (remembered). Preview with ?ny=before, ?ny=after or ?ny=off.
 */
const IST = '+05:30';
const SHOW_FROM = Date.parse(`2026-12-19T00:00:00${IST}`);
const MIDNIGHT = Date.parse(`2027-01-01T00:00:00${IST}`);
const SHOW_UNTIL = Date.parse(`2027-01-04T00:00:00${IST}`);
const DISMISS_KEY = 'mhc-newyear-2027-closed';
const TAMIL = 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!';
const TAMIL_SHORT = 'புத்தாண்டு வாழ்த்துக்கள்!';

function preview() {
  try { return new URLSearchParams(window.location.search).get('ny'); } catch { return null; }
}
function nowFor(mode) {
  if (mode === 'before') return MIDNIGHT - (3 * 86400 + 5 * 3600 + 42 * 60 + 10) * 1000;
  if (mode === 'after') return MIDNIGHT + 3600 * 1000;
  return Date.now();
}
function useClock(mode) {
  const [now, setNow] = useState(() => nowFor(mode));
  useEffect(() => {
    if (mode === 'after') return undefined;
    const start = Date.now(), base = nowFor(mode);
    const t = setInterval(() => setNow(base + (Date.now() - start)), 1000);
    return () => clearInterval(t);
  }, [mode]);
  return now;
}

const pad = (n) => String(n).padStart(2, '0');

function Countdown({ ms }) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, mi = Math.floor(s / 60) % 60, se = s % 60;
  const parts = [[d, 'days'], [h, 'hrs'], [mi, 'min'], [se, 'sec']];
  return (
    <span className="ny-count" role="timer" aria-label={`${d} days ${h} hours ${mi} minutes until 2027`}>
      {/* wide screens: four boxes; phones: one compact pill */}
      <span className="ny-boxes" aria-hidden="true">
        {parts.map(([v, unit], i) => (i === 0 && v === 0 ? null : (
          <span key={unit} className="ny-unit"><b>{i === 0 ? v : pad(v)}</b><small>{unit}</small></span>
        )))}
      </span>
      <span className="ny-pill" aria-hidden="true">{d > 0 ? <><b>{d}</b>d </> : null}<b>{pad(h)}:{pad(mi)}:{pad(se)}</b></span>
    </span>
  );
}

/* deterministic confetti, string lights and firework spots */
const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100, delay: ((i * 0.53) % 6).toFixed(2), dur: (5 + (i % 5) * 0.9).toFixed(1),
  color: ['#F2C14E', '#FBF7EC', '#F472B6', '#5EEAD4', '#F6D77C'][i % 5], rot: (i * 47) % 360, w: 4 + (i % 3) * 2,
}));
const LIGHTS = 36;
const STARS = Array.from({ length: 40 }, (_, i) => ({ x: (i * 53) % 100, y: (i * 29) % 70, s: 1 + (i % 3) * 0.6, d: ((i * 0.37) % 3).toFixed(2) }));
/** Coconut palm silhouettes along the bottom edge, Kerala night. */
function Palms() {
  const palm = (x, h, flip) => {
    const top = 60 - h, tx = x + (flip ? -8 : 8);
    return (
      <g key={x}>
        <path d={`M${x} 60 Q${x + (flip ? -2 : 2)} ${60 - h / 2} ${tx} ${top}`} stroke="#060c1f" strokeWidth="2.6" fill="none" />
        {[-150, -110, -70, -30, 10].map((a) => {
          const r = (a * Math.PI) / 180, L = 15;
          return <path key={a} d={`M${tx} ${top} q${Math.cos(r) * L * 0.6} ${Math.sin(r) * L * 0.6 - 3} ${Math.cos(r) * L} ${Math.sin(r) * L + 4}`} stroke="#060c1f" strokeWidth="3" fill="none" strokeLinecap="round" />;
        })}
      </g>
    );
  };
  return (
    <svg className="ny-palms" viewBox="0 0 400 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 60 L0 52 Q60 46 120 51 T240 50 T400 52 L400 60 Z" fill="#060c1f" />
      {palm(18, 34, false)}{palm(44, 26, true)}{palm(356, 36, true)}{palm(384, 27, false)}
    </svg>
  );
}
// only at the far ends, clear of the text (the content is centred in at most 1200px)
const BURSTS = [[2.5, 35, 0], [7, 68, 0.35], [5, 22, 0.7], [91, 30, 0.15], [95.5, 72, 0.5], [93, 20, 0.85]];

function Bursts({ big }) {
  const spots = big ? BURSTS : BURSTS.filter((_, i) => i % 2 === 0);
  return (
    <div className={`ny-bursts ${big ? 'is-big' : ''}`} aria-hidden="true">
      {spots.map(([x, y, d], i) => (
        <svg key={i} className="ny-burst" viewBox="0 0 40 40" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d + (big ? 0 : i * 0.8)}s` }}>
          {Array.from({ length: 12 }, (_, k) => {
            const a = (k / 12) * Math.PI * 2;
            return <line key={k} x1={20 + Math.cos(a) * 5} y1={20 + Math.sin(a) * 5} x2={20 + Math.cos(a) * 17} y2={20 + Math.sin(a) * 17} stroke={['#F2C14E', '#FBF7EC', '#F472B6', '#5EEAD4'][(k + i) % 4]} />;
          })}
          <circle cx="20" cy="20" r="2.4" fill="#FFF3C4" />
        </svg>
      ))}
    </div>
  );
}

export default function NewYearBanner({ onOrder }) {
  const mode = preview();
  const now = useClock(mode);
  const [closed, setClosed] = useState(() => {
    if (mode) return mode === 'off';
    try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });
  const inWindow = mode ? mode !== 'off' : now >= SHOW_FROM && now < SHOW_UNTIL;
  const after = now >= MIDNIGHT;

  const close = () => {
    setClosed(true);
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* private mode: just hide */ }
  };

  return (
    <AnimatePresence initial={false}>
      {inWindow && !closed && (
        <m.aside className={`ny ${after ? 'is-after' : ''}`} aria-label="New Year" key="ny"
          initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }}>
          <div className="ny-stars" aria-hidden="true">
            {STARS.map((t, i) => <i key={i} style={{ left: `${t.x}%`, top: `${t.y}%`, width: t.s * 2, height: t.s * 2, animationDelay: `${t.d}s` }} />)}
          </div>
          <Palms />
          <div className="ny-confetti" aria-hidden="true">
            {CONFETTI.map((c, i) => (
              <i key={i} style={{ left: `${c.left}%`, background: c.color, width: c.w, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, '--r': `${c.rot}deg` }} />
            ))}
          </div>
          {/* the midnight burst plays once when the year turns (or on load during 1-3 Jan) */}
          <Bursts big={after} key={after ? 'big' : 'small'} />
          <div className="ny-lights" aria-hidden="true">
            {Array.from({ length: LIGHTS }, (_, i) => <span key={i} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />)}
          </div>
          <div className="ny-inner">
            <img className="ny-kunju" src="/img/kunju/party.svg" alt="" width="120" height="120" />
            <div className="ny-text">
              <p className="ny-ta" lang="ta"><span className="ny-ta-full">{TAMIL}</span><span className="ny-ta-short">{TAMIL_SHORT}</span></p>
              <p className="ny-msg">
                <span className="ny-year">{after ? 'Happy New Year 2027!' : '2027 is almost here'}</span>
              </p>
              {/* the shop's New Year offer; the shop packs the free packet, prices don't change */}
              <p className="ny-offer">
                <span className="ny-gift" aria-hidden="true">🎁</span>
                <span className="ny-offer-full">Buy 1 kg of any chips, get a <b>50 g pack free</b></span>
                <span className="ny-offer-short">Buy 1 kg, get <b>50 g free</b></span>
              </p>
            </div>
            {!after && <Countdown ms={MIDNIGHT - now} />}
            <button type="button" className="ny-cta" onClick={onOrder}>Order <span className="ny-cta-more">fresh chips</span></button>
          </div>
          <button type="button" className="ny-close" onClick={close} aria-label="Close New Year banner">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </m.aside>
      )}
    </AnimatePresence>
  );
}
