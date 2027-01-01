import { DestroyRef, inject, InjectionToken, Service, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';

export const RELOAD_PAGE = new InjectionToken<() => void>('Reloads the page', {
  factory: () => () => location.reload(),
});

const OPENING = 10_000;
const PAUSE = 15 * 60 * 1000;
const RELOADED_FOR = 'liederfunke.reloadedFor';
const BY_HAND = ['pointerdown', 'touchstart', 'wheel', 'keydown'];

/** Brings a new version of the server to this phone. The stored version is used until it is complete. */
@Service()
export class AppUpdate {
  /** Whether a new version is stored that this page does not use yet. */
  readonly isReady = signal(false);

  private readonly updates = inject(SwUpdate);
  private readonly reloadPage = inject(RELOAD_PAGE);
  private readonly listening = new AbortController();
  private isTouched = false;
  private checkedAt = -Infinity;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.listening.abort());
  }

  /** Reloads on its own only while the app opens, and never when it would interrupt somebody. */
  start(wouldInterrupt: () => boolean): void {
    if (!this.updates.isEnabled) return;
    const { signal } = this.listening;
    for (const event of BY_HAND)
      window.addEventListener(event, () => (this.isTouched = true), {
        capture: true,
        once: true,
        passive: true,
        signal,
      });
    this.updates.versionUpdates.subscribe((event) => {
      if (event.type !== 'VERSION_READY') return;
      const isOpening = performance.now() < OPENING && !this.isTouched && !wouldInterrupt();
      if (isOpening && isFirstReloadFor(event.latestVersion.hash)) this.reloadPage();
      else this.isReady.set(true);
    });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.visibilityState === 'visible') this.check();
      },
      { signal },
    );
    this.check();
  }

  use(): void {
    this.reloadPage();
  }

  private check(): void {
    if (performance.now() - this.checkedAt < PAUSE) return;
    this.checkedAt = performance.now();
    this.updates.checkForUpdate().catch(() => {
      // The stored version works, and the next opening looks again.
    });
  }
}

/** Prevents reloading in a circle if the old version appears again. */
function isFirstReloadFor(version: string): boolean {
  try {
    if (sessionStorage.getItem(RELOADED_FOR) === version) return false;
    sessionStorage.setItem(RELOADED_FOR, version);
    return true;
  } catch {
    return false;
  }
}
