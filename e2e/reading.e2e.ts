import { expect, Page, test } from '@playwright/test';

async function enlargeToMaximum(page: Page) {
  await page.getByRole('button', { name: 'Key, tempo and size' }).click();
  const larger = page.getByRole('button', { name: 'Larger' });
  while (await larger.isEnabled()) await larger.click();
  await expect(page.getByText('200 %')).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
}

const sidewaysOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('enlarges the lyrics, wraps long lines and remembers the size', async ({ page }) => {
  await page.goto('/songs/stille-nacht');
  await page.getByText('Lyrics', { exact: true }).click();
  const line = page.locator('app-lyrics p').first();
  const syllable = page.locator('.syllable').first();
  const lineBefore = (await line.boundingBox())!;
  const syllableBefore = (await syllable.boundingBox())!;

  await enlargeToMaximum(page);

  const syllableAfter = (await syllable.boundingBox())!;
  expect(syllableAfter.height / syllableBefore.height).toBeCloseTo(2, 1);
  expect((await line.boundingBox())!.height).toBeGreaterThan(lineBefore.height * 2.5);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  const misplacedChords = await page.locator('.syllable').evaluateAll(
    (syllables) =>
      syllables.filter((element) => {
        const [chord, text] = [...element.children].map((child) => child.getBoundingClientRect());
        return Math.abs(chord.left - text.left) > 1 || chord.bottom > text.top + 1;
      }).length,
  );
  expect(misplacedChords).toBe(0);

  await page.reload();
  await expect
    .poll(async () => (await syllable.boundingBox())?.height)
    .toBeCloseTo(syllableAfter.height, 0);
});

test('keeps the syllables of a word together when the chord is wider', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  await page.getByText('Lyrics', { exact: true }).click();
  const word = page.locator('.word', { hasText: /En\s*ge\s*lein/ }).first();
  await expect(word.locator('.chord').first()).toHaveText('D7');
  const gap = await word.evaluate((element) => {
    const [first, second] = [...element.querySelectorAll('.syllable > :last-child')].map((text) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      return range.getBoundingClientRect();
    });
    return second.left - first.right;
  });
  expect(Math.abs(gap)).toBeLessThan(1);
});

test('enlarges the sheet music without cutting it off', async ({ page }, testInfo) => {
  await page.goto('/songs/stille-nacht');
  const noteHead = page.locator('app-notation .abcjs-notehead').first();
  const before = (await noteHead.boundingBox())!;

  await enlargeToMaximum(page);

  await expect
    .poll(async () => (await noteHead.boundingBox())!.height / before.height)
    .toBeGreaterThan(1.3);
  await page.screenshot({ path: testInfo.outputPath('page.png'), fullPage: true });
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  const cutOff = await page.locator('app-notation svg').evaluate((svg) => {
    const { left, right } = svg.getBoundingClientRect();
    return [...svg.querySelectorAll('.abcjs-note, .abcjs-lyric, .abcjs-chord, .abcjs-bar')].filter(
      (element) => {
        const box = element.getBoundingClientRect();
        return box.left < left - 1 || box.right > right + 1;
      },
    ).length;
  });
  expect(cutOff).toBe(0);
});

/** Lightness from 0 (black) to 1 (white) of the paper and of a drawn note head. */
async function lightness(page: Page) {
  await expect(page.locator('app-notation .abcjs-notehead').first()).toBeVisible();
  return page.evaluate(() => {
    const context = document.createElement('canvas').getContext('2d', {
      willReadFrequently: true,
    })!;
    const measure = (color: string) => {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return (red + green + blue) / (3 * 255);
    };
    return {
      paper: measure(getComputedStyle(document.body).backgroundColor),
      notes: measure(getComputedStyle(document.querySelector('.abcjs-notehead')!).fill),
    };
  });
}

async function expectAppearance(page: Page, appearance: 'light' | 'dark') {
  await expect
    .poll(async () => {
      const { paper, notes } = await lightness(page);
      if (paper > 0.8 && notes < 0.2) return 'light';
      if (paper < 0.2 && notes > 0.8) return 'dark';
      return `unreadable: paper ${paper}, notes ${notes}`;
    })
    .toBe(appearance);
}

test('follows the appearance of the device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/songs/stille-nacht');
  await expectAppearance(page, 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectAppearance(page, 'dark');
});

for (const [chosen, device] of [
  ['dark', 'light'],
  ['light', 'dark'],
] as const) {
  test(`stays ${chosen} on a ${device} device when chosen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device });
    await page.goto('/');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText(chosen === 'dark' ? 'Dark' : 'Light', { exact: true }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('link', { name: /Stille Nacht/ }).click();
    await expectAppearance(page, chosen);
    await page.reload();
    await expectAppearance(page, chosen);
  });
}

test.describe('screen lock', () => {
  const heldLocks = (page: Page) =>
    page.evaluate(() => (window as unknown as { heldLocks: number }).heldLocks);

  test.beforeEach(async ({ page }) => {
    // Test browsers have no screen to keep on, so this counts what the app asks for.
    await page.addInitScript(() => {
      const counter = window as unknown as { heldLocks: number };
      counter.heldLocks = 0;
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          request: async () => {
            counter.heldLocks++;
            return { release: async () => void counter.heldLocks-- };
          },
        },
      });
    });
    await page.goto('/');
    await expect(page.getByRole('listitem')).toHaveCount(5);
  });

  test('keeps the screen on only while a song is open', async ({ page }) => {
    expect(await heldLocks(page)).toBe(0);
    await page.getByRole('link', { name: /Stille Nacht/ }).click();
    await expect.poll(() => heldLocks(page)).toBe(1);
    await page.getByRole('link', { name: 'Back to all songs' }).click();
    await expect.poll(() => heldLocks(page)).toBe(0);
  });

  test('lets the screen turn off when the setting is off', async ({ page }) => {
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('checkbox', { name: /Keep the screen on/ }).uncheck();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('link', { name: /Stille Nacht/ }).click();
    await expect(page.locator('app-notation svg')).toBeVisible();
    expect(await heldLocks(page)).toBe(0);
  });
});

for (const view of ['Notes', 'Lyrics']) {
  test(`scrolls along when the song is longer than the screen in ${view.toLowerCase()}`, async ({
    page,
  }) => {
    await page.goto('/songs/stille-nacht');
    await page.getByText(view, { exact: true }).click();
    await enlargeToMaximum(page);
    await page.getByRole('button', { name: 'Play' }).click();
    const sounding = page.locator('.sounding').first();
    await expect(sounding).toBeVisible({ timeout: 15_000 });
    expect(await page.evaluate(() => scrollY)).toBeLessThan(200);

    const hiddenPart = () =>
      sounding.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        const header = document.querySelector('header')!.getBoundingClientRect().bottom;
        const player = document.querySelector('app-player-bar section')!.getBoundingClientRect();
        return Math.max(0, header - top, bottom - player.top);
      });

    await page.getByRole('slider', { name: 'Position in the verse' }).fill('85');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await expect.poll(hiddenPart).toBe(0);

    await page.getByRole('slider', { name: 'Position in the verse' }).fill('0');
    await expect.poll(hiddenPart).toBe(0);
  });
}
