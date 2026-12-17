import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { useSound } from './soundContext';

/*
 * Section 6, the footer: brand, a real email signup (stored by POST /api/newsletter), quick links,
 * and Kunju peeking out from behind a Classic Salted packet. He peeks when the footer comes into
 * view, again whenever you hover or tap the packet, and pops right out with a thumbs-up when you
 * sign up. Reduced motion: he simply stands half out from behind the packet.
 */

const LINKS = [
  { title: 'The story', items: [['How it’s made', '#made'], ['Pick your crunch', '#flavours'], ['Meet Kunju', '#kunju']] },
  { title: 'Shop', items: [['Shop home', '/'], ['Order fresh banana chips', '/#fresh']] },
];

function Signup({ onJoined }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | done | error
  const [error, setError] = useState('');
  const trap = useRef(null);
  const submit = async (e) => {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    setError('');
    try {
      const r = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: trap.current?.value || '' }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => null);
        throw new Error(d?.error?.message || 'Something went wrong. Please try again.');
      }
      setState('done');
      onJoined();
    } catch (err) {
      setState('error');
      setError(err.message && !/fetch|network/i.test(err.message) ? err.message : 'We couldn’t reach the shop just now. Please try again.');
    }
  };
  return (
    <div className="ft-signup">
      <h3>Get the crunch news</h3>
      <p>Hear first when new flavours land.</p>
      <AnimatePresence mode="wait" initial={false}>
        {state === 'done' ? (
          <m.p key="done" className="ft-done" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            You’re on the list. Kunju says thank you!
          </m.p>
        ) : (
          <m.form key="form" onSubmit={submit} noValidate exit={{ opacity: 0, y: -8 }}>
            <label className="ft-sr" htmlFor="ft-email">Email address</label>
            <div className="ft-field">
              <input id="ft-email" type="email" inputMode="email" autoComplete="email" required placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={state === 'error'} aria-describedby="ft-note" />
              <button type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Signing up…' : 'Sign me up'}</button>
            </div>
            {/* hidden from people; bots fill it in */}
            <input ref={trap} className="ft-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <p id="ft-note" className={state === 'error' ? 'ft-note err' : 'ft-note'} role={state === 'error' ? 'alert' : undefined}>
              {state === 'error' ? error : 'We only use your email for Malabar Hot Chips news.'}
            </p>
          </m.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function PeekingKunju({ joined }) {
  const reduce = useReducedMotion();
  const snd = useSound();
  const box = useRef(null);
  const inView = useInView(box, { amount: 0.6 });
  const [peek, setPeek] = useState(false);
  const timer = useRef(null);
  const peekOnce = (ms = 2200) => {
    clearTimeout(timer.current);
    setPeek(true);
    timer.current = setTimeout(() => setPeek(false), ms);
  };
  useEffect(() => { if (inView) { const t = setTimeout(() => peekOnce(2600), 400); return () => clearTimeout(t); } return undefined; }, [inView]);
  useEffect(() => { if (joined) { clearTimeout(timer.current); setPeek(true); snd.play('chime'); } }, [joined]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const out = reduce || peek || joined;
  const pose = joined ? 'thumbs' : 'wave';
  return (
    <div className="ft-art" ref={box} onPointerEnter={() => !joined && peekOnce()} onClick={() => !joined && peekOnce()} aria-hidden="true">
      <m.div className="ft-kunju" initial={false}
        animate={joined ? { x: 104, y: 10, rotate: 0 } : out ? { x: 62, y: 0, rotate: 16 } : { x: 0, y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
        <img src={`/story/kunju-${pose}.svg`} alt="" width="300" height="420" />
      </m.div>
      <img className="ft-packet" src="/story/pack-classic.webp" alt="" width="500" height="700" loading="lazy" />
      <span className="ft-ground" />
    </div>
  );
}

export default function FooterSection() {
  const [joined, setJoined] = useState(false);
  const year = new Date().getFullYear();
  return (
    <footer className="ft" aria-labelledby="ft-title">
      <div className="ft-wrap">
        <div className="ft-brand">
          <h2 id="ft-title" className="ft-sr">Malabar Hot Chips</h2>
          <img src="/story/logo-horizontal.svg" alt="Malabar Hot Chips" width="720" height="200" className="ft-logo" />
          <p className="ft-tag">Thin. Golden. Fried in coconut oil.</p>
          <p className="ft-place">Freshly made in Pallavaram, Chennai.</p>
        </div>
        <nav className="ft-links" aria-label="Footer">
          {LINKS.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <ul>{g.items.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
            </div>
          ))}
        </nav>
        <Signup onJoined={() => setJoined(true)} />
        <PeekingKunju joined={joined} />
      </div>
      <div className="ft-bottom">
        <span>© {year} Malabar Hot Chips · Pallavaram, Chennai</span>
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top ↑</a>
      </div>
    </footer>
  );
}
