const COMFORTABLE_MARGIN = 24;
const LONGEST_SMOOTH_SCROLL = 1000;

let scrollsAlongUntil = 0;

/** Whether the page moves with the music and not by hand. */
export function isScrollingAlong(): boolean {
  return performance.now() < scrollsAlongUntil;
}

for (const byHand of ['touchstart', 'wheel', 'keydown'])
  window.addEventListener(byHand, () => (scrollsAlongUntil = 0), { passive: true });

/** Scrolls only when the element is hidden, including behind the bars at the top and bottom. */
export function scrollIntoReadingArea(element: Element): void {
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const top = (parseFloat(scrollPaddingTop) || 0) + COMFORTABLE_MARGIN;
  const bottom = window.innerHeight - (parseFloat(scrollPaddingBottom) || 0) - COMFORTABLE_MARGIN;
  const position = element.getBoundingClientRect();
  if (position.top >= top && position.bottom <= bottom) return;
  const isReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollsAlongUntil = performance.now() + LONGEST_SMOOTH_SCROLL;
  window.scrollBy({
    top: position.top - top - (bottom - top) / 6,
    behavior: isReducedMotion ? 'instant' : 'smooth',
  });
}
