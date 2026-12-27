const COMFORTABLE_MARGIN = 24;

/** Scrolls only when the element is hidden, including behind the bars at the top and bottom. */
export function scrollIntoReadingArea(element: Element): void {
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const top = (parseFloat(scrollPaddingTop) || 0) + COMFORTABLE_MARGIN;
  const bottom = window.innerHeight - (parseFloat(scrollPaddingBottom) || 0) - COMFORTABLE_MARGIN;
  const position = element.getBoundingClientRect();
  if (position.top >= top && position.bottom <= bottom) return;
  const isReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({
    top: position.top - top - (bottom - top) / 6,
    behavior: isReducedMotion ? 'instant' : 'smooth',
  });
}
