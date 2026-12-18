import React, { useEffect, useRef, useState } from 'react';
import { LazyMotion, domAnimation, m, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { deriveStage, STAGES } from './stage';
import {
  usePreloadKunju, Defs, ConfirmedScene, SlicingScene, FryingScene, SeasoningScene, PackingScene, ReadyScene, WaitingScene, StoppedScene,
} from './scenes';

const COPY = {
  confirmed: { title: 'Order confirmed', caption: 'The kitchen starts frying as soon as the shop begins preparation. This updates live.' },
  slicing: { title: 'Slicing fresh bananas', caption: 'Raw bananas are peeled and sliced thin, just for your order.' },
  frying: { title: 'Frying in hot oil', caption: 'The slices turn from pale to golden as they fry.' },
  seasoning: { title: 'Draining & seasoning', caption: 'Excess oil drains away before a light sprinkle of seasoning.' },
  packing: { title: 'Packing your chips', caption: 'Your chips go into the packet and it’s sealed while they’re fresh.' },
  ready: { title: 'Your Fresh Banana Chips Are Ready!', caption: 'Packed and waiting for the delivery partner.' },
};
const DELIVERY_CAPTION = {
  OUT_FOR_DELIVERY: 'On the way to you. Enjoy them warm!',
  DELIVERED: 'Delivered. Enjoy your fresh chips!',
};

const SCENES = {
  confirmed: ConfirmedScene, slicing: SlicingScene, frying: FryingScene, seasoning: SeasoningScene, packing: PackingScene, ready: ReadyScene,
};

const rupees = (paise) => `₹${Number.isInteger(paise / 100) ? paise / 100 : (paise / 100).toFixed(2)}`;
const weightOf = (unitLabel = '') => unitLabel.replace(/\s*(pack|packet|pouch)\s*$/i, '').trim() || unitLabel;

function Timeline({ index, mode }) {
  const pct = index <= 0 ? 0 : (index / (STAGES.length - 1)) * 100;
  return (
    <ol className="pe-timeline" aria-label="Preparation progress">
      <m.span className="pe-timeline-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeInOut' }} aria-hidden="true" />
      {STAGES.map((s, i) => {
        const state = mode === 'stopped' ? 'stopped' : i < index ? 'done' : i === index ? 'current' : 'todo';
        return (
          <li key={s.key} className={`pe-step ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="pe-dot">
              {state === 'done' ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
              ) : <b>{i + 1}</b>}
            </span>
            <span className="pe-label">{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Live preparation experience for one fresh order item. Re-render with new `item` props whenever
 * the backend reports a change; the stage is derived from those props only.
 */
export default function PrepExperience({ item, orderCode }) {
  usePreloadKunju();
  const reduce = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());
  const rootRef = useRef(null);

  // Clock for the "started x min ago" display only; it never changes the stage.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Pause CSS loops while the panel is off-screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => el.setAttribute('data-visible', e.isIntersecting ? 'true' : 'false'));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const d = deriveStage(item, now);
  const weight = weightOf(item.unitLabel);
  const price = rupees(item.unitPrice);
  const qty = item.acceptedQuantity || item.requestedQuantity;
  const sceneKey = d.mode === 'active' ? d.stage : d.mode;
  const Scene = d.mode === 'active' ? SCENES[d.stage] : d.mode === 'stopped' ? StoppedScene : WaitingScene;
  const copy = d.mode === 'active' ? COPY[d.stage] : { title: d.title, caption: d.message };
  const caption = d.stage === 'ready' && d.delivery ? DELIVERY_CAPTION[d.delivery] : copy.caption;

  let timeText = `Estimated preparation: ${item.estimatedPreparationMinutes || 15} min`;
  if (d.elapsedMinutes != null) {
    timeText = d.delayed
      ? `Started ${d.elapsedMinutes} min ago · estimate was ${item.estimatedPreparationMinutes} min`
      : `Started ${d.elapsedMinutes} min ago · about ${d.remainingMinutes} min left`;
  }

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <section ref={rootRef} className={`pe pe-${d.mode} pe-stage-${d.stage || d.mode}`} data-visible="true" aria-label={`Preparation of ${item.productName}`}>
          <header className="pe-head">
            <div>
              <span className="pe-eyebrow">{`${item.productName} · ${weight} · ${price}${qty > 1 ? ` · × ${qty}` : ''}`}</span>
              <AnimatePresence mode="wait" initial={false}>
                <m.h3 key={copy.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                  {copy.title}
                </m.h3>
              </AnimatePresence>
            </div>
            <span className={`pe-time${d.delayed ? ' late' : ''}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
              {timeText}
            </span>
          </header>

          <Timeline index={d.index} mode={d.mode} />

          <div className="pe-stage">
            <AnimatePresence mode="wait">
              <m.div key={sceneKey} className="pe-scene" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
                <svg viewBox="0 0 360 220" role="img" aria-label={copy.title}>
                  <Defs />
                  <Scene weight={weight} price={price} reduce={reduce} />
                </svg>
              </m.div>
            </AnimatePresence>
          </div>

          <p className="pe-caption">{caption}</p>
          {d.delayed && (
            <m.p className="pe-banner" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              Running about {d.overdueMinutes} min behind the estimate. Your chips are still being made fresh, and this updates as soon as the kitchen moves on.
            </m.p>
          )}
          <p className="sr-only" aria-live="polite">{`Order ${orderCode}: ${copy.title}`}</p>
        </section>
      </LazyMotion>
    </MotionConfig>
  );
}
