import React, { useEffect, useState } from 'react';
import { m, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useSound } from './soundContext';

/*
 * Section 4, "Pick your crunch": the seven packs (four banana flavours, then potato, onion and butter curd) float above their cards. On desktop the
 * first two cards slide in from the left and the last two from the right; on phones (two columns)
 * the left column comes from the left and the right column from the right. Each pack drops onto its
 * card, then bobs gently. Hover or tap a pack: it lifts and a few chips pop out (with a crunch when
 * sound is on).
 *
 * Only Classic Salted is a confirmed product: it shows the catalogue price for Fresh Banana Chips
 * 100 g (₹50 until the catalogue answers) and links to the shop. The rest say "Coming soon", with no
 * price and no order button, until they are in the shop.
 */

const FLAVOURS = [
  { key: 'classic', name: 'Classic Salted', note: 'Kerala-style, just salt', text: 'Thin Nendran slices fried in coconut oil and salted while hot.', heat: 0, colour: '#1F4D3A', ready: true },
  { key: 'pepper', name: 'Kerala Pepper', note: 'Cracked black pepper', text: 'A warm, slow heat from cracked black pepper.', heat: 2, colour: '#2A241C' },
  { key: 'chilli', name: 'Chilli Masala', note: 'Kashmiri chilli, curry leaf', text: 'Red chilli masala and curry leaf for a bold crunch.', heat: 3, colour: '#A3301F' },
  { key: 'jaggery', name: 'Sharkara Varatti', note: 'Jaggery-coated, ginger', text: 'Thick-cut pieces glazed in jaggery with a hint of ginger.', heat: 0, sweet: true, colour: '#6B3F1A' },
  // beyond banana: pack size and price to come from the shop, so no size tag yet
  { key: 'potato', name: 'Potato Chips', note: 'Thin-sliced, extra crisp', text: 'Thin potato slices, fried golden and crisp.', heat: 0, colour: '#B8651B', size: null, chip: '#F6DA7E' },
  { key: 'onion', name: 'Onion Chips', note: 'Savoury onion seasoning', text: 'A crisp crunch with a savoury onion seasoning.', heat: 0, colour: '#6E2A57', size: null },
  { key: 'buttercurd', name: 'Butter Curd Chips', note: 'Creamy curd seasoning', text: 'A cool, creamy butter-curd seasoning on every chip.', heat: 0, colour: '#2F6680', size: null, chip: '#F5E2A6' },
];
const SKU = 'FRESH-BANANA-100';
const rupees = (paise) => `₹${Number.isInteger(paise / 100) ? paise / 100 : (paise / 100).toFixed(2)}`;

function useNarrow(q = '(max-width: 760px)') {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const f = () => setOn(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [q]);
  return on;
}

export function usePrice() {
  const [price, setPrice] = useState(null);
  useEffect(() => {
    let live = true;
    fetch('/api/products').then((r) => (r.ok ? r.json() : null)).then((d) => {
      const p = d && (d.products || []).find((x) => x.sku === SKU);
      if (live && p) setPrice(p.price);
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  return price == null ? '₹50' : rupees(price);
}

function MiniChip({ fill = '#F2C14E' }) {
  return (
    <svg viewBox="-20 -14 40 28" width="30" height="21" aria-hidden="true">
      <ellipse rx="17" ry="11" fill={fill} stroke="#9A6418" strokeWidth="1.6" />
      <ellipse rx="8" ry="5" fill="none" stroke="#A8761A" strokeOpacity=".4" />
      <path d="M-10 -5 q6 -5 15 -1" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Entrance: the grid triggers once it is in view; each card and pack reads its own direction and delay.
const CARD = {
  hide: ({ from }) => ({ opacity: 0, x: from * 140 }),
  show: ({ d }) => ({ opacity: 1, x: 0, transition: { type: 'spring', stiffness: 120, damping: 18, delay: d } }),
};
const PACK = {
  hide: { opacity: 0, y: -90 },
  show: ({ d }) => ({ opacity: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 14, delay: d } }),
};

const BURST = [[-46, -86, -40], [-12, -112, 30], [22, -96, 70], [50, -72, -20]];

function Heat({ f }) {
  if (f.sweet) return <span className="fl-tag sweet">Sweet</span>;
  return (
    <span className="fl-heat" aria-label={f.heat ? `Heat ${f.heat} of 3` : 'No chilli heat'}>
      <span className="fl-heat-label">Heat</span>
      {[1, 2, 3].map((n) => <i key={n} className={n <= f.heat ? 'on' : ''} />)}
    </span>
  );
}

function FlavourCard({ f, i, from, d, price }) {
  const reduce = useReducedMotion();
  const snd = useSound();
  const [pop, setPop] = useState(0);
  const burst = () => { setPop((n) => n + 1); snd.play('crunch'); };
  return (
    // The li stays put (so the browser can tell when it is on screen); the inner box slides in.
    <m.li className="fl-item" style={{ '--fl': f.colour }} initial={reduce ? false : 'hide'} animate={reduce ? 'show' : undefined} whileInView="show" viewport={{ once: true, amount: 0.3 }}>
     <m.div className="fl-inner" custom={{ from, d }} variants={CARD}>
      <div className="fl-packzone">
        <m.button
          type="button"
          className="fl-pack"
          aria-label={`${f.name}: pop a few chips`}
          onPointerEnter={(e) => e.pointerType === 'mouse' && burst()}
          onClick={burst}
          custom={{ d: 0.45 + d }}
          variants={PACK}
        >
          <span className="fl-bob" style={{ animationDelay: `${-i * 0.7}s` }}>
            <img src={`/story/pack-${f.key}.webp`} width="500" height="700" alt="" loading="lazy" decoding="async" />
          </span>
          {!reduce && (
            <AnimatePresence>
              {pop > 0 && BURST.map(([x, y, r], k) => (
                <m.span
                  key={`${pop}-${k}`}
                  className="fl-chip"
                  initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.6 }}
                  animate={{ x, y: [0, y, y + 40], opacity: [0, 1, 0], rotate: r, scale: 1 }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: k * 0.04 }}
                >
                  <MiniChip fill={f.chip || (f.key === 'jaggery' ? '#B8742A' : f.key === 'chilli' ? '#E7A934' : '#F2C14E')} />
                </m.span>
              ))}
            </AnimatePresence>
          )}
        </m.button>
        <span className="fl-shadow" style={{ animationDelay: `${-i * 0.7}s` }} aria-hidden="true" />
      </div>
      <div className="fl-card">
        <p className="fl-note">{f.note}</p>
        <h3>{f.name}</h3>
        <p className="fl-text">{f.text}</p>
        <div className="fl-meta"><Heat f={f} />{f.size !== null && <span className="fl-tag">100 g</span>}</div>
        {f.ready ? (
          <div className="fl-buy">
            <span className="fl-price">{price}</span>
            <a className="fl-order" href="/#fresh">Order fresh</a>
          </div>
        ) : (
          <div className="fl-buy"><span className="fl-soon">Coming soon</span></div>
        )}
      </div>
     </m.div>
    </m.li>
  );
}

export default function FlavoursSection() {
  const narrow = useNarrow();
  const price = usePrice();
  return (
    <section id="flavours" className="fl" aria-labelledby="fl-title">
      <div className="fl-head">
        <p className="st-eyebrow">Seven ways to crunch</p>
        <h2 id="fl-title">Pick your crunch</h2>
        <p>Classic Salted banana chips are ready to order today. More banana flavours, plus potato, onion and butter curd chips, are on the way.</p>
      </div>
      <ul className="fl-grid">
        {FLAVOURS.map((f, i) => {
          const cols = narrow ? 2 : 4, col = i % cols; // left half slides in from the left, right half from the right
          const from = col < cols / 2 ? -1 : 1;
          const d = (from < 0 ? col : cols - 1 - col) * 0.12;
          return <FlavourCard key={f.key} f={f} i={i} from={from} d={d} price={price} />;
        })}
      </ul>
    </section>
  );
}
