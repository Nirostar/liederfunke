import { DestroyRef, inject, signal, Signal } from '@angular/core';

/** Whether there is room for the menu beside a song. Phones on their side stay below this width. */
export function isWideScreen(): Signal<boolean> {
  const query = matchMedia('(min-width: 60rem)');
  const matches = signal(query.matches);
  const update = () => matches.set(query.matches);
  query.addEventListener('change', update);
  inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  return matches.asReadonly();
}
