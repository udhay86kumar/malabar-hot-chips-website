import React from 'react';
import { createRoot } from 'react-dom/client';
import PrepExperience from './PrepExperience';

/**
 * Island API used by the vanilla app (window.PrepExperience):
 *   render(el, { item, orderCode })  mount or update in place (animations keep running across updates)
 *   unmount(el)
 */
const roots = new WeakMap();

export function render(el, props) {
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(<PrepExperience {...props} />);
}

export function unmount(el) {
  const root = roots.get(el);
  if (root) {
    root.unmount();
    roots.delete(el);
  }
}
