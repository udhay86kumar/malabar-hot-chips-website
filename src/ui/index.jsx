import React from 'react';
import { createRoot } from 'react-dom/client';
import PrepExperienceView from './prep/PrepExperience';
import HomePageView from './home/HomePage';
import StoryPageView from './story/StoryPage';

/*
 * React islands used by the vanilla app (window.MHC), bundled once so React loads a single time:
 *   MHC.PrepExperience.render(el, { item, orderCode })   live preparation view for an order item
 *   MHC.Home.render(el, props)                           customer homepage
 *   MHC.Story.render(el)                                 scroll-story site (/story/), built section by section
 * render() mounts or updates in place (animations keep running); unmount(el) tears down.
 */
const roots = new WeakMap();

function island(Component) {
  return {
    render(el, props) {
      let root = roots.get(el);
      if (!root) {
        root = createRoot(el);
        roots.set(el, root);
      }
      root.render(<Component {...props} />);
    },
    unmount(el) {
      const root = roots.get(el);
      if (root) {
        root.unmount();
        roots.delete(el);
      }
    },
  };
}

export const PrepExperience = island(PrepExperienceView);
export const Home = island(HomePageView);
export const Story = island(StoryPageView);
