import React, { useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';

/*
 * Seasonal New Year strip above the homepage nav.
 * Shows from 19 Dec until the end of 3 Jan (India time): a live countdown before midnight,
 * then "Happy New Year". No offers or prices are claimed. Visitors can close it (remembered).
 * Preview any phase with ?ny=before or ?ny=after; ?ny=off hides it.
 */
const IST = '+05:30';
const SHOW_FROM = Date.parse(`2026-12-19T00:00:00${IST}`);
const MIDNIGHT = Date.parse(`2027-01-01T00:00:00${IST}`);
const SHOW_UNTIL = Date.parse(`2027-01-04T00:00:00${IST}`);
const DISMISS_KEY = 'mhc-newyear-2027-closed';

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
  const parts = [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hrs'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']];
  return (
    <span className="ny-count" role="timer" aria-label={`${parts[0][0]} days ${parts[1][0]} hours ${parts[2][0]} minutes until 2027`}>
      {parts.map(([v, unit], i) => (
        <span key={unit} className={`ny-unit ${i === 0 && v === 0 ? 'is-zero' : ''}`} aria-hidden="true">
          <b>{i === 0 ? v : pad(v)}</b><small className="l">{unit}</small><small className="s">{unit[0]}</small>
        </span>
      ))}
    </span>
  );
}

/** Small gold firework bursts that pop on a loop (CSS; still under reduced motion). */
function Bursts({ side }) {
  const spots = side === 'l' ? [[18, 30, 0], [58, 14, 0.9], [92, 36, 1.7]] : [[22, 16, 0.5], [60, 34, 1.3], [96, 18, 2.1]];
  return (
    <svg className={`ny-bursts ny-bursts-${side}`} viewBox="0 0 110 52" aria-hidden="true">
      {spots.map(([x, y, d], i) => (
        <g key={i} className="ny-burst" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            return <line key={k} x1={x + Math.cos(a) * 4} y1={y + Math.sin(a) * 4} x2={x + Math.cos(a) * 10} y2={y + Math.sin(a) * 10} />;
          })}
          <circle cx={x} cy={y} r="1.8" />
        </g>
      ))}
    </svg>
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
          <Bursts side="l" />
          <Bursts side="r" />
          <div className="ny-inner">
            <p className="ny-msg">
              {after ? (
                <><span className="ny-year">Happy New Year 2027!</span> <span className="ny-sub">Start the year with a fresh crunch.</span></>
              ) : (
                <><span className="ny-year">2027 is almost here</span> <span className="ny-sub">Ring it in with fresh banana chips.</span></>
              )}
            </p>
            {!after && <Countdown ms={MIDNIGHT - now} />}
            <button type="button" className="ny-cta" onClick={onOrder}>Order fresh chips</button>
          </div>
          <button type="button" className="ny-close" onClick={close} aria-label="Close New Year banner">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </m.aside>
      )}
    </AnimatePresence>
  );
}
