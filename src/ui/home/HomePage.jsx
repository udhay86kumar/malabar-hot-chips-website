import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LazyMotion, domMax, m, AnimatePresence, MotionConfig, useReducedMotion, useScroll, useTransform, useInView, useMotionValueEvent,
} from 'framer-motion';
import {
  SHOP, CATEGORIES, FEATURED, STEPS, FRESH_STAGES, FEATURES, TESTIMONIALS, POLICIES, PREP_ESTIMATE_MINUTES,
} from './content';
import {
  Icon, ChipPiece, LeafPiece, ChilliPiece, MurukkuPiece, PeanutPiece, StepChoose, StepChooseType, StepDeliver,
} from './art';
import NewYearBanner from './NewYearBanner';
import { Defs, SlicingScene, FryingScene, SeasoningScene, PackingScene, usePreloadKunju } from '../prep/scenes';

const rupees = (paise) => {
  const r = Number(paise) / 100;
  return `₹${Number.isInteger(r) ? r : r.toFixed(2)}`;
};
const EASE = [0.2, 0.8, 0.2, 1];

/** Scroll to a section, leaving room for the sticky navigation bar (scroll-margin-top in CSS). */
function scrollToId(id, reduce) {
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

const reveal = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const stagger = (gap = 0.08, delay = 0) => ({ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } });

function Section({ id, className = '', eyebrow, title, intro, children }) {
  return (
    <section id={id} className={`hm-section ${className}`} aria-labelledby={`${id}-title`}>
      <m.div className="hm-wrap" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} variants={stagger(0.1)}>
        {(eyebrow || title) && (
          <header className="hm-section-head">
            {eyebrow && <m.span className="hm-eyebrow" variants={reveal}>{eyebrow}</m.span>}
            <m.h2 id={`${id}-title`} variants={reveal}>{title}</m.h2>
            {intro && <m.p variants={reveal}>{intro}</m.p>}
          </header>
        )}
        {children}
      </m.div>
    </section>
  );
}

/* ---------- navigation ---------- */
const STORY_URL = '/story/';

const NAV_LINKS = [
  ['how', 'How it works'], ['snacks', 'Snacks'], ['fresh', 'Fresh'], ['why', 'Why us'], ['reviews', 'Reviews'], ['delivery', 'Delivery'],
];

function Nav({ cartCount, user, onCheckout, onSignIn, onOrders, reduce }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24));

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id) => { setOpen(false); scrollToId(id, reduce); };
  const account = user
    ? <button type="button" className="hm-btn hm-btn-ghost" onClick={onOrders}><Icon name="receipt" /> My orders</button>
    : <button type="button" className="hm-btn hm-btn-ghost" onClick={onSignIn}><Icon name="user" /> Sign in</button>;

  return (
    <m.header className={`hm-nav ${scrolled ? 'is-solid' : ''}`} initial={{ y: -80 }} animate={{ y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <div className="hm-nav-inner">
        <a className="hm-brand" href="#top" onClick={(e) => { e.preventDefault(); go('top'); }}>
          <img src="/img/logo.svg" alt="" width="36" height="36" /><span>{SHOP.name}</span>
        </a>
        <nav className="hm-links" aria-label="Homepage sections">
          {NAV_LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>{label}</a>
          ))}
          <a href={STORY_URL} className="hm-story-link">Our story</a>
        </nav>
        <div className="hm-nav-actions">
          <span className="hm-hide-sm">{account}</span>
          <button type="button" className="hm-cart" onClick={onCheckout} aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}>
            <Icon name="cart" />
            {cartCount > 0 && (
              <m.span key={cartCount} className="hm-cart-count" initial={{ scale: 0.3 }} animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}>{cartCount}</m.span>
            )}
          </button>
          <button type="button" className="hm-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="hm-menu"
            onClick={() => setOpen((v) => !v)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <m.nav id="hm-menu" className="hm-menu" aria-label="Menu"
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25, ease: EASE }}>
            <m.ul initial="hidden" animate="show" variants={stagger(0.05)}>
              {NAV_LINKS.map(([id, label]) => (
                <m.li key={id} variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}>
                  <a href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>{label}<Icon name="chevron" /></a>
                </m.li>
              ))}
              <m.li variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}>
                <a href={STORY_URL}>Our story: how our chips are made<Icon name="chevron" /></a>
              </m.li>
            </m.ul>
            <div className="hm-menu-actions">
              {account}
              <button type="button" className="hm-btn hm-btn-primary" onClick={() => { setOpen(false); onCheckout(); }}>
                <Icon name="cart" /> {cartCount ? `View cart (${cartCount})` : 'View cart'}
              </button>
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </m.header>
  );
}

/* ---------- 1. hero ---------- */
const FLOATERS = [
  { C: ChipPiece, cls: 'f1', d: 0 }, { C: LeafPiece, cls: 'f2', d: 0.6 }, { C: MurukkuPiece, cls: 'f3', d: 1.1 },
  { C: ChilliPiece, cls: 'f4', d: 0.3 }, { C: ChipPiece, cls: 'f5', d: 0.9, size: 40 }, { C: PeanutPiece, cls: 'f6', d: 1.4 },
];

function Hero({ reduce }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yMain = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 90]);
  const yBack = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 160]);
  const yFloat = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);

  return (
    <section id="top" ref={ref} className="hm-hero" aria-labelledby="hero-title">
      <div className="hm-wrap hm-hero-grid">
        <m.div className="hm-hero-copy" initial="hidden" animate="show" variants={stagger(0.12, 0.25)}>
          <m.span className="hm-eyebrow" variants={reveal}><Icon name="flame" className="sm" /> Pallavaram · Chennai</m.span>
          <m.h1 id="hero-title" variants={reveal}>Traditional Taste.<br /><span>Freshly Made.</span></m.h1>
          <m.p variants={reveal}>
            Authentic South Indian snacks, from golden banana chips to crunchy mixture and festive sweets,
            made in small batches and delivered across Tamil Nadu.
          </m.p>
          <m.div className="hm-cta-row" variants={reveal}>
            <button type="button" className="hm-btn hm-btn-primary hm-btn-lg" onClick={() => scrollToId('snacks', reduce)}>
              Explore Snacks <Icon name="chevron" />
            </button>
            <button type="button" className="hm-btn hm-btn-outline hm-btn-lg" onClick={() => scrollToId('fresh', reduce)}>
              Discover Our Story
            </button>
          </m.div>
          <m.ul className="hm-trust" variants={reveal}>
            <li><Icon name="flame" /> Fried after you order</li>
            <li><Icon name="leaf" /> Traditional recipes</li>
            <li><Icon name="truck" /> Delivered across Tamil Nadu</li>
          </m.ul>
        </m.div>

        <div className="hm-hero-art" aria-hidden="true">
          <m.div className="hm-blob" style={{ y: yBack }} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: EASE }} />
          <m.figure className="hm-photo hm-photo-main" style={{ y: yMain }}
            initial={{ opacity: 0, y: 40, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }}>
            <img src="/img/home/banana-chips.webp" alt="" width="400" height="300" fetchpriority="high" />
          </m.figure>
          <m.figure className="hm-photo hm-photo-a" style={{ y: yBack }}
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0, rotate: 5 }} transition={{ duration: 0.8, delay: 0.5, ease: EASE }}>
            <img src="/img/home/mixture.webp" alt="" width="400" height="300" />
          </m.figure>
          <m.figure className="hm-photo hm-photo-b" style={{ y: yMain }}
            initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0, rotate: -6 }} transition={{ duration: 0.8, delay: 0.7, ease: EASE }}>
            <img src="/img/home/traditional-sweets.webp" alt="" width="400" height="300" />
          </m.figure>
          <m.div className="hm-floaters" style={{ y: yFloat }}>
            {FLOATERS.map(({ C, cls, d, size }) => (
              <m.span key={cls} className={`hm-float ${cls}`} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 + d * 0.4, type: 'spring', stiffness: 160, damping: 14 }}>
                <span className="hm-float-inner" style={{ animationDelay: `${d}s` }}><C size={size} /></span>
              </m.span>
            ))}
          </m.div>
          <m.div className="hm-hero-badge" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.6 }}>
            <Icon name="clock" />
            <span><strong>About {PREP_ESTIMATE_MINUTES} min</strong> to fry fresh chips once the shop confirms</span>
          </m.div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 2. how it works ---------- */
const STEP_ART = [StepChoose, StepChooseType, StepDeliver];
function HowItWorks() {
  return (
    <Section id="how" className="hm-how" eyebrow="How it works" title="Your favourite snacks in three simple steps">
      <m.ol className="hm-steps" variants={stagger(0.15)}>
        {STEPS.map((s, i) => {
          const Art = STEP_ART[i];
          return (
            <m.li key={s.title} className="hm-step" variants={reveal}>
              <div className="hm-step-art"><Art /></div>
              <span className="hm-step-no">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </m.li>
          );
        })}
      </m.ol>
    </Section>
  );
}

/* ---------- 3. featured products ---------- */
function ProductCard({ card, product, loading, inCart, onAdd }) {
  const available = product && product.availableQuantity > 0;
  let action;
  if (loading) action = <span className="hm-price-skel" aria-label="Loading price" />;
  else if (!product) {
    action = (
      <>
        <span className="hm-soon">Coming soon to the shop</span>
        <button type="button" className="hm-btn hm-btn-disabled" disabled>Add to cart</button>
      </>
    );
  } else {
    action = (
      <>
        <span className="hm-price">{rupees(product.price)}</span>
        <m.button type="button" className="hm-btn hm-btn-primary" whileTap={{ scale: 0.94 }} disabled={!available}
          onClick={() => onAdd(product)} aria-label={`Add ${card.name}${card.weight ? ` ${card.weight}` : ''} to cart`}>
          <Icon name={available ? 'plus' : 'clock'} /> {available ? 'Add to cart' : 'Sold out today'}
        </m.button>
      </>
    );
  }
  return (
    <m.article className="hm-card" layout variants={reveal} initial="hidden" animate="show" exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
      <div className="hm-card-pic">
        <img src={card.image} alt={card.name} width="400" height="300" loading="lazy" decoding="async" />
        <span className={`hm-tag ${card.fresh ? 'fresh' : ''}`}>{card.fresh && <Icon name="flame" className="sm" />}{card.label}</span>
        <AnimatePresence>
          {inCart > 0 && (
            <m.span className="hm-incart" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{inCart} in cart</m.span>
          )}
        </AnimatePresence>
      </div>
      <div className="hm-card-body">
        <h3>{card.name}{card.weight && <small> · {card.weight}</small>}</h3>
        <p>{card.blurb}</p>
        {card.fresh && <p className="hm-card-note"><Icon name="clock" className="sm" /> About {PREP_ESTIMATE_MINUTES} min to prepare, once the shop confirms</p>}
        <div className="hm-card-foot">{action}</div>
      </div>
    </m.article>
  );
}

function Products({ products, productsError, onRetry, cart, onAdd, category, setCategory }) {
  const bySku = useMemo(() => new Map((products || []).map((p) => [p.sku, p])), [products]);
  const cards = FEATURED.filter((c) => category === 'all' || c.category === category);
  return (
    <Section id="snacks" className="hm-products" eyebrow="Featured snacks" title="Crunchy, spicy, sweet: pick your favourites"
      intro="Prices and availability come straight from the shop’s live catalogue.">
      <m.div className="hm-filters" role="group" aria-label="Filter by category" variants={reveal}>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
            {category === c.id && <m.span layoutId="hm-filter-pill" className="hm-filter-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span>{c.label}</span>
          </button>
        ))}
      </m.div>
      {productsError && (
        <p className="hm-alert" role="alert"><Icon name="alert" /> Couldn’t load the catalogue. <button type="button" onClick={onRetry}>Try again</button></p>
      )}
      <m.div className="hm-grid" layout>
        <AnimatePresence mode="popLayout">
          {cards.map((card) => {
            const product = card.sku ? bySku.get(card.sku) : null;
            return (
              <ProductCard key={card.key} card={card} product={product} loading={!products && !productsError && !!card.sku}
                inCart={product ? cart[product.id] || 0 : 0} onAdd={onAdd} />
            );
          })}
        </AnimatePresence>
      </m.div>
    </Section>
  );
}

/* ---------- 4. freshly prepared experience ---------- */
function FreshScene({ stage, reduce, price }) {
  if (stage === 'slice') return <SlicingScene reduce={reduce} />;
  if (stage === 'pan' || stage === 'golden') return <FryingScene reduce={reduce} phase={stage} />;
  if (stage === 'season') return <SeasoningScene reduce={reduce} />;
  return <PackingScene weight="250 g" price={price} reduce={reduce} />;
}

function FreshExperience({ reduce, bananaProduct, onAdd }) {
  usePreloadKunju();
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.35 });
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const stage = FRESH_STAGES[index];
  const auto = playing && !reduce && inView;

  useEffect(() => {
    if (!auto) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % FRESH_STAGES.length), stage.ms);
    return () => clearTimeout(t);
  }, [auto, index, stage.ms]);

  // "Into the pan" and "Turning golden" share one frying scene so the slices keep colouring.
  const sceneKey = stage.key === 'pan' || stage.key === 'golden' ? 'fry' : stage.key;
  const price = bananaProduct ? rupees(bananaProduct.price) : '₹125';

  return (
    <Section id="fresh" className="hm-fresh" eyebrow="Freshly prepared experience" title="Watch your banana chips come to life"
      intro="Choose “freshly prepared” and the shop fries your chips only after confirming your order. This is how it happens.">
      <div ref={ref} className="hm-fresh-grid" data-visible={inView ? 'true' : 'false'}>
        <m.ol className="hm-fresh-steps" variants={stagger(0.08)}>
          {FRESH_STAGES.map((s, i) => (
            <m.li key={s.key} variants={reveal}>
              <button type="button" className={i === index ? 'is-on' : i < index ? 'is-done' : ''} aria-current={i === index ? 'step' : undefined}
                onClick={() => setIndex(i)}>
                <span className="hm-fresh-dot">{i < index ? <Icon name="check" /> : i + 1}</span>
                <span className="hm-fresh-label">
                  <strong>{s.label}</strong>
                  {i === index && <span>{s.text}</span>}
                </span>
                {i === index && auto && (
                  <m.span key={`bar-${index}`} className="hm-fresh-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: s.ms / 1000, ease: 'linear' }} />
                )}
              </button>
            </m.li>
          ))}
        </m.ol>

        <m.div className="hm-fresh-stage pe" variants={reveal}>
          <div className="hm-fresh-head">
            <AnimatePresence mode="wait" initial={false}>
              <m.h3 key={stage.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                {stage.title}
              </m.h3>
            </AnimatePresence>
            {!reduce && (
              <button type="button" className="hm-play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
                {playing ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>}
              </button>
            )}
          </div>
          <div className="pe-stage hm-fresh-canvas">
            <AnimatePresence mode="wait">
              <m.div key={sceneKey} className="pe-scene" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.35 }}>
                <svg viewBox="0 0 360 220" role="img" aria-label={stage.title}>
                  <Defs />
                  <FreshScene stage={stage.key} reduce={reduce} price={price} />
                </svg>
              </m.div>
            </AnimatePresence>
          </div>
          <div className="hm-fresh-foot">
            <span className="hm-estimate"><Icon name="clock" /> About {PREP_ESTIMATE_MINUTES} min preparation</span>
            <span className="hm-fine">Illustrative estimate. The shop confirms the actual time for each order, and your order page follows the real kitchen status.</span>
          </div>
          {bananaProduct && bananaProduct.availableQuantity > 0 && (
            <button type="button" className="hm-btn hm-btn-primary" onClick={() => onAdd(bananaProduct)}>
              <Icon name="flame" /> Add fresh Banana Chips 250 g · {rupees(bananaProduct.price)}
            </button>
          )}
        </m.div>
      </div>
    </Section>
  );
}

/* ---------- 5. why choose us ---------- */
function WhyUs() {
  return (
    <Section id="why" className="hm-why" eyebrow="Why choose us" title="Made the traditional way, delivered the modern way">
      <m.div className="hm-features" variants={stagger(0.08)}>
        {FEATURES.map((f) => (
          <m.article key={f.title} className="hm-feature" variants={reveal} whileHover={{ y: -4 }}>
            <span className="hm-feature-ic"><Icon name={f.icon} /></span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </m.article>
        ))}
      </m.div>
    </Section>
  );
}

/* ---------- 6. testimonials ---------- */
function usePerView() {
  const get = () => (typeof window === 'undefined' ? 1 : window.matchMedia('(min-width: 900px)').matches ? 2 : 1);
  const [n, setN] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const on = () => setN(get());
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return n;
}

function Testimonials() {
  const perView = usePerView();
  const pages = Math.ceil(TESTIMONIALS.length / perView);
  const [[page, dir], setPage] = useState([0, 0]);
  const current = Math.min(page, pages - 1);
  const go = (d) => setPage(([p]) => [(p + d + pages) % pages, d]);
  const start = useRef(null);
  const items = TESTIMONIALS.slice(current * perView, current * perView + perView);

  return (
    <Section id="reviews" className="hm-reviews" eyebrow="Customer love" title="What snack lovers say"
      intro="Sample reviews shown for layout only. They will be replaced with genuine customer reviews.">
      <m.div className="hm-carousel" variants={reveal} aria-roledescription="carousel" aria-label="Customer reviews"
        onPointerDown={(e) => { start.current = e.clientX; }}
        onPointerUp={(e) => { if (start.current != null && Math.abs(e.clientX - start.current) > 50) go(e.clientX < start.current ? 1 : -1); start.current = null; }}>
        <div className="hm-carousel-viewport">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <m.div key={`${current}-${perView}`} className="hm-slide" custom={dir}
              initial={{ opacity: 0, x: dir >= 0 ? 60 : -60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir >= 0 ? -60 : 60 }}
              transition={{ duration: 0.4, ease: EASE }} role="group" aria-roledescription="slide" aria-label={`${current + 1} of ${pages}`}>
              {items.map((t, i) => (
                <figure key={i} className="hm-quote">
                  <span className="hm-sample">Sample review</span>
                  <div className="hm-stars" aria-hidden="true">{'★★★★★'}</div>
                  <blockquote>{t.text}</blockquote>
                  <figcaption>
                    <span className="hm-avatar" aria-hidden="true">{t.place[0]}</span>
                    <span><strong>{t.name}</strong><small>{t.place} · placeholder</small></span>
                  </figcaption>
                </figure>
              ))}
            </m.div>
          </AnimatePresence>
        </div>
        <div className="hm-carousel-ctl">
          <button type="button" className="hm-round" onClick={() => go(-1)} aria-label="Previous reviews"><Icon name="chevron" className="flip" /></button>
          <div className="hm-dots">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" aria-label={`Show reviews ${i + 1}`} aria-current={i === current}
                onClick={() => setPage([i, i > current ? 1 : -1])} />
            ))}
          </div>
          <button type="button" className="hm-round" onClick={() => go(1)} aria-label="Next reviews"><Icon name="chevron" /></button>
        </div>
      </m.div>
    </Section>
  );
}

/* ---------- 7. delivery ---------- */
function Delivery() {
  return (
    <Section id="delivery" className="hm-delivery" eyebrow="Delivery" title="From our kitchen to your doorstep">
      <m.div className="hm-delivery-grid" variants={stagger(0.12)}>
        <m.article className="hm-dcard" variants={reveal}>
          <div className="hm-radar" aria-hidden="true">
            <span /><span /><span />
            <i className="hm-pin"><Icon name="store" /></i>
            <b>5 km</b>
          </div>
          <h3>Local delivery around Pallavaram</h3>
          <p>We deliver from our Pallavaram shop to addresses within the confirmed <strong>5 km service area</strong>, so fresh chips reach you quickly.</p>
        </m.article>
        <m.article className="hm-dcard" variants={reveal}>
          <div className="hm-route" aria-hidden="true">
            <i><Icon name="store" /></i>
            <span className="hm-route-line"><m.b className="hm-parcel" animate={{ left: ['0%', '100%'] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}><Icon name="package" /></m.b></span>
            <i><Icon name="home" /></i>
          </div>
          <h3>Courier across Tamil Nadu</h3>
          <p>Ready-made snacks travel by courier to <strong>serviceable PIN codes across Tamil Nadu</strong>, packed to stay crunchy.</p>
        </m.article>
        <m.article className="hm-dcard hm-dcard-note" variants={reveal}>
          <span className="hm-feature-ic"><Icon name="check-circle" /></span>
          <h3>Availability checked at checkout</h3>
          <p>Delivery availability for your address and PIN code is verified at checkout, before you pay.</p>
        </m.article>
      </m.div>
    </Section>
  );
}

/* ---------- story teaser: links to the scroll story at /story/ ---------- */
function StoryBand({ reduce }) {
  return (
    <section className="hm-storyband" aria-labelledby="storyband-title">
      <m.a href={STORY_URL} className="hm-wrap hm-storyband-card"
        initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, ease: EASE }}>
        <div className="hm-storyband-copy">
          <p className="hm-storyband-kicker">The Malabar Hot Chips story</p>
          <h2 id="storyband-title">Meet Kunju and see how our banana chips are made.</h2>
          <p>From Nendran bananas to hot coconut oil to a sealed 250 g packet, told in a short story you can scroll through.</p>
          <span className="hm-btn hm-storyband-btn">Watch the story <Icon name="chevron" /></span>
        </div>
        <div className="hm-storyband-art" aria-hidden="true">
          <img className="hm-storyband-pack" src="/story/pack-classic.webp" alt="" width="220" height="308" loading="lazy" />
          <m.img className="hm-storyband-kunju" src="/story/kunju-wave.svg" alt="" width="200" height="280" loading="lazy"
            animate={reduce ? undefined : { rotate: [0, -4, 0, 4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} />
        </div>
      </m.a>
    </section>
  );
}

/* ---------- 8. final CTA + footer ---------- */
function FinalCta({ reduce }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : -40, reduce ? 0 : 40]);
  return (
    <section ref={ref} className="hm-final" aria-labelledby="final-title">
      <m.div className="hm-wrap hm-final-card" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.7, ease: EASE }}>
        <div className="hm-final-copy">
          <h2 id="final-title">Your Favourite Snacks Are Just a Click Away.</h2>
          <p>Fresh banana chips, crunchy mixture and traditional sweets from Pallavaram, packed and delivered with care.</p>
          <button type="button" className="hm-btn hm-btn-light hm-btn-lg" onClick={() => scrollToId('snacks', reduce)}>Shop Now <Icon name="chevron" /></button>
        </div>
        <m.div className="hm-final-art" style={{ y }} aria-hidden="true">
          <img src="/img/home/snack-combo.webp" alt="" width="400" height="300" loading="lazy" />
        </m.div>
      </m.div>
    </section>
  );
}

const SOCIAL_ICONS = {
  instagram: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r=".9" fill="currentColor" /></svg>,
  facebook: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 8H16V4.5h-2.3C11 4.5 10 6.3 10 8.6V10.5H8V14h2v6h3.5v-6h2.3l.5-3.5h-2.8V9c0-.6.3-1 1-1z" /></svg>,
  youtube: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.3v5.4l4.6-2.7z" fill="currentColor" /></svg>,
  whatsapp: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z" /><path d="M9 8.5c0 3 2.5 6 6 6.5l1.2-1.4-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z" fill="currentColor" stroke="none" /></svg>,
};

function Footer({ onCategory, onPolicy, onSignIn, user, onOrders }) {
  const year = new Date().getFullYear();
  return (
    <footer className="hm-footer">
      <div className="hm-wrap hm-footer-grid">
        <div>
          <a className="hm-brand" href="#top" onClick={(e) => { e.preventDefault(); scrollToId('top'); }}>
            <img src="/img/logo.svg" alt="" width="36" height="36" /><span>{SHOP.name}</span>
          </a>
          <p className="hm-footer-tag">{SHOP.tagline}</p>
          <p><a className="hm-footer-story" href={STORY_URL}>Our story: how our chips are made →</a></p>
          <ul className="hm-social">
            {Object.entries(SOCIAL_ICONS).map(([k, svg]) => (
              <li key={k}>
                {SHOP.social[k]
                  ? <a href={SHOP.social[k]} target="_blank" rel="noopener noreferrer" aria-label={k}>{svg}</a>
                  : <span aria-label={`${k} (link coming soon)`} title={`${k}: link coming soon`} className="is-placeholder">{svg}</span>}
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="Snack categories">
          <h3>Snacks</h3>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c.id}><a href="#snacks" onClick={(e) => { e.preventDefault(); onCategory(c.id); }}>{c.label}</a></li>
            ))}
          </ul>
        </nav>
        <div>
          <h3>Contact <small className="hm-ph">placeholder</small></h3>
          <ul className="hm-contact">
            <li><Icon name="home" /> {SHOP.address}</li>
            <li><Icon name="bell" /> <a href={`tel:${SHOP.phone.replace(/\s+/g, '')}`}>{SHOP.phone}</a></li>
            <li><Icon name="receipt" /> <a href={`mailto:${SHOP.email}`}>{SHOP.email}</a></li>
            <li><Icon name="clock" /> {SHOP.hours}</li>
          </ul>
        </div>
        <nav aria-label="Policies and account">
          <h3>Policies</h3>
          <ul>
            {POLICIES.map((p) => <li key={p.key}><a href={`#policy-${p.key}`} onClick={(e) => { e.preventDefault(); onPolicy(p); }}>{p.title}</a></li>)}
            <li>{user ? <a href="#orders" onClick={(e) => { e.preventDefault(); onOrders(); }}>My orders</a> : <a href="#signin" onClick={(e) => { e.preventDefault(); onSignIn(); }}>Sign in</a>}</li>
          </ul>
        </nav>
      </div>
      <div className="hm-wrap hm-footer-base">© {year} {SHOP.name}. Made in Pallavaram, Tamil Nadu.</div>
    </footer>
  );
}

function PolicyDialog({ policy, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (policy && d && !d.open) d.showModal();
  }, [policy]);
  if (!policy) return null;
  return (
    <dialog ref={ref} className="hm-dialog" onClose={onClose} aria-labelledby="policy-title">
      <h2 id="policy-title">{policy.title}</h2>
      <p className="hm-ph-box"><Icon name="alert" /> Placeholder: the shop has not published this policy yet. Replace this text with the shop’s official policy before launch.</p>
      <form method="dialog"><button className="hm-btn hm-btn-primary" type="submit">Close</button></form>
    </dialog>
  );
}

/* ---------- page ---------- */
export default function HomePage({ products, productsError, cart = {}, user, onAdd, onCheckout, onSignIn, onOrders, onRetry }) {
  const reduce = useReducedMotion();
  const [category, setCategory] = useState('all');
  const [policy, setPolicy] = useState(null);
  const cartCount = Object.values(cart).reduce((s, q) => s + q, 0);
  const banana = (products || []).find((p) => p.sku === 'FRESH-BANANA-250');
  const pickCategory = (id) => { setCategory(id); scrollToId('snacks', reduce); };
  // links such as /#snacks and /#fresh (from the story page) land on their section once it has rendered
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || !/^[\w-]+$/.test(id)) return undefined;
    const t = setTimeout(() => scrollToId(id, true), 350);
    return () => clearTimeout(t);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        <div className="hm">
          <a className="hm-skip" href="#snacks" onClick={(e) => { e.preventDefault(); scrollToId('snacks', true); }}>Skip to snacks</a>
          <NewYearBanner onOrder={() => scrollToId('snacks', reduce)} />
          <Nav cartCount={cartCount} user={user} onCheckout={onCheckout} onSignIn={onSignIn} onOrders={onOrders} reduce={reduce} />
          <main>
            <Hero reduce={reduce} />
            <HowItWorks />
            <Products products={products} productsError={productsError} onRetry={onRetry} cart={cart} onAdd={onAdd} category={category} setCategory={setCategory} />
            <FreshExperience reduce={reduce} bananaProduct={banana} onAdd={onAdd} />
            <StoryBand reduce={reduce} />
            <WhyUs />
            <Testimonials />
            <Delivery />
            <FinalCta reduce={reduce} />
          </main>
          <Footer onCategory={pickCategory} onPolicy={setPolicy} onSignIn={onSignIn} onOrders={onOrders} user={user} />
          <PolicyDialog policy={policy} onClose={() => setPolicy(null)} />
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}
