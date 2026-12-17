import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSfx } from './sound';

/*
 * One sound switch for the whole story page. Off by default; turning it on creates the AudioContext
 * inside that click (browsers only allow audio after a gesture). Sections call play('name') and
 * nothing happens while sound is off.
 */
const SoundContext = createContext({ on: false, toggle: () => {}, play: () => {}, sizzle: () => {} });

export function SoundProvider({ children }) {
  const sfx = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (sfx.current) sfx.current.close(); }, []);
  const value = useMemo(() => ({
    on,
    toggle() {
      if (sfx.current) { sfx.current.close(); sfx.current = null; setOn(false); return false; }
      sfx.current = createSfx();
      if (!sfx.current) return false;
      sfx.current.resume();
      setOn(true);
      return true;
    },
    play(name) { if (sfx.current && sfx.current[name]) sfx.current[name](); },
    sizzle(level) { if (sfx.current) sfx.current.sizzle(level); },
  }), [on]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export const useSound = () => useContext(SoundContext);

export function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
    </svg>
  );
}
