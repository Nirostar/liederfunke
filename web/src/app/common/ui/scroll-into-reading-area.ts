const COMFORTABLE_MARGIN = 24;
const LONGEST_SMOOTH_SCROLL = 1000;
const ROUNDING = 1;

let scrollsAlongUntil = 0;

/** Whether the page moves with the music and not by hand. */
export function isScrollingAlong(): boolean {
  return performance.now() < scrollsAlongUntil;
}

for (const byHand of ['touchstart', 'wheel', 'keydown'])
  window.addEventListener(byHand, () => (scrollsAlongUntil = 0), { passive: true });

/**
 * Scrolls only when the sung line or the one after it is hidden, including behind the bars at the
 * top and bottom. On a screen that is too small for a whole line, only the sung part has to fit.
 */
export function scrollIntoReadingArea(sung: Element, line: Element, nextLine?: Element): void {
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const top = (parseFloat(scrollPaddingTop) || 0) + COMFORTABLE_MARGIN;
  const bottom = window.innerHeight - (parseFloat(scrollPaddingBottom) || 0) - COMFORTABLE_MARGIN;
  const height = bottom - top;

  const candidates = [
    [line, nextLine ?? line],
    [line, line],
    [sung, sung],
  ].map(([first, last]) => ({
    start: first.getBoundingClientRect().top,
    end: last.getBoundingClientRect().bottom,
  }));
  const { start, end } =
    candidates.find((part) => part.end - part.start <= height) ?? candidates.at(-1)!;
  if (start >= top - ROUNDING && end <= bottom + ROUNDING) return;

  const space = Math.max(0, Math.min(height / 6, height - (end - start)));
  const distance = Math.min(start - top - space, distanceToPageEnd());
  if (Math.abs(distance) <= ROUNDING) return;
  const isReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollsAlongUntil = performance.now() + LONGEST_SMOOTH_SCROLL;
  window.scrollBy({ top: distance, behavior: isReducedMotion ? 'instant' : 'smooth' });
}

function distanceToPageEnd(): number {
  return document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
}
