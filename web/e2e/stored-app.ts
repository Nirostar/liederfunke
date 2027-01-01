import type { Page } from '@playwright/test';

/** Waits until the service worker has stored the whole app, including all sounds. */
export async function untilStoredOnPhone(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const isComplete = async () => {
      const names = await caches.keys();
      const sizes = await Promise.all(
        names
          .filter((name) => name.includes('sounds:cache'))
          .map(async (name) => (await (await caches.open(name)).keys()).length),
      );
      return sizes.some((size) => size >= 122);
    };
    while (!(await isComplete())) await new Promise((done) => setTimeout(done, 200));
  });
}
