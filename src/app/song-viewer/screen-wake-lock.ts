import { DOCUMENT, effect, inject } from '@angular/core';
import { ViewerSettings } from './viewer-settings';

/** Keeps the screen on for as long as the calling component exists. */
export function keepScreenOnWhileOpen(): void {
  const settings = inject(ViewerSettings);
  const document = inject(DOCUMENT);

  effect((onCleanup) => {
    if (!settings.keepScreenOn() || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let isOpen = true;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (isOpen) lock = granted;
        else await granted.release();
      } catch (error) {
        console.info('The device does not keep the screen on right now', error);
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    onCleanup(() => {
      isOpen = false;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    });
  });
}
