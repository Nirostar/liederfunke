import { expect, Page, test } from '@playwright/test';
import { openFromHome } from './example-songs';
import { useSongPrelude } from './song-prelude';
import { closeSettings, goHome, openSettings } from './menu';

// These tests are about the song itself, which would otherwise start only after the prelude.
test.beforeEach(({ page }) => useSongPrelude(page, 'NONE'));

async function enlargeToMaximum(page: Page) {
  const larger = page.getByRole('button', { name: 'Larger' });
  for (let size = 110; size <= 200; size += 10) {
    await larger.click();
    await expect(page.getByText(`${size} %`, { exact: true })).toBeAttached();
  }
  await expect(larger).toBeDisabled();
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

for (const [view, target] of [
  ['Notes', '.abcjs-notehead'],
  ['Notes', '.abcjs-lyric'],
  ['Lyrics', '.syllable > :last-child'],
]) {
  test(`does not select ${target} in ${view.toLowerCase()} when touched`, async ({ page }) => {
    await page.goto('/songs/stille-nacht');
    await page.getByText(view, { exact: true }).click();
    const element = page.locator(target).first();
    await expect(element).toBeVisible();
    const appearance = () =>
      element.evaluate((touched) => touched.closest('.abcjs-note, .syllable')!.outerHTML);
    const before = await appearance();
    const { x, y, width, height } = (await element.boundingBox())!;
    await page.mouse.dblclick(x + width / 2, y + height / 2);
    expect(await appearance()).toBe(before);
    expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
  });
}

test('keeps the words below the notes apart', async ({ page }) => {
  await page.goto('/songs/jingle-bells');
  await expect(page.locator('app-notation svg')).toBeVisible();
  const narrowestGap = await page.locator('app-notation svg').evaluate((svg) => {
    const syllables = [...svg.querySelectorAll<SVGTSpanElement>('.abcjs-lyric tspan')]
      .map((element) => ({ element, text: element.textContent.trimEnd() }))
      .filter(({ text }) => text.trim())
      .map(({ element, text }) => ({
        text,
        line: Math.round(element.getStartPositionOfChar(0).y),
        left: element.getStartPositionOfChar(0).x,
        right: element.getEndPositionOfChar(text.length - 1).x,
      }));
    const gaps = syllables.flatMap(({ text, line, right }, index) => {
      const next = syllables[index + 1];
      return next?.line === line && !text.endsWith('-') ? [next.left - right] : [];
    });
    return Math.min(...gaps);
  });
  expect(narrowestGap).toBeGreaterThan(4);
});

test('keeps every verse on its line when several verses hold a syllable', async ({ page }) => {
  const abc = [
    'X:1\nT:Held\nC:traditional\n% prelude: NONE\nM:4/4\nL:1/4\nK:C',
    'C D E F | G4 |]',
    'w:1.~one two three four five',
    'w:2.~one_ three four five',
    'w:3.~one_ three four five',
    'w:4.~one last three four five',
  ].join('\n');
  await page.route('**/songs.json', (route) => route.fulfill({ json: [{ id: 'held', abc }] }));
  await page.goto('/songs/held');
  const heightOf = async (note: number) => {
    const line = page.locator('.abcjs-lyric').nth(note).locator('tspan').nth(3);
    return (await line.boundingBox())!.y;
  };
  await expect(page.locator('.abcjs-lyric').nth(1).locator('tspan').nth(3)).toContainText('last');
  expect(await heightOf(1)).toBeCloseTo(await heightOf(0), 0);
});

for (const view of ['Notes', 'Lyrics']) {
  test(`highlights the words of each pass in ${view.toLowerCase()}`, async ({ page }) => {
    const abc = [
      'X:1\nT:Again\nC:traditional\n% prelude: NONE\nM:4/4\nL:1/4\nQ:1/4=240\nK:C',
      '|: C4 | D4 :|',
      'w:one two',
      '% pass: 2',
      'w:three four',
    ].join('\n');
    await page.route('**/songs.json', (route) => route.fulfill({ json: [{ id: 'again', abc }] }));
    await page.goto('/songs/again');
    await page.getByText(view, { exact: true }).click();
    const highlighted = page.locator(
      view === 'Notes' ? 'tspan.sung' : '.syllable.sounding > :last-child',
    );
    await page.getByRole('button', { name: 'Play' }).click();
    for (const word of ['one', 'two', 'three', 'four'])
      await expect(highlighted).toHaveText(new RegExp(word), { timeout: 15_000 });
  });
}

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
    await openSettings(page);
    await page.getByText(chosen === 'dark' ? 'Dark' : 'Light', { exact: true }).click();
    await closeSettings(page);
    await openFromHome(page, 'Stille Nacht');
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
  });

  test('keeps the screen on only while a song is open', async ({ page }) => {
    expect(await heldLocks(page)).toBe(0);
    await openFromHome(page, 'Stille Nacht');
    await expect.poll(() => heldLocks(page)).toBe(1);
    await goHome(page);
    await expect.poll(() => heldLocks(page)).toBe(0);
  });

  test('lets the screen turn off when the setting is off', async ({ page }) => {
    await openSettings(page);
    await page.getByRole('checkbox', { name: /Keep the screen on/ }).uncheck();
    await closeSettings(page);
    await openFromHome(page, 'Stille Nacht');
    await expect(page.locator('app-notation svg')).toBeVisible();
    expect(await heldLocks(page)).toBe(0);
  });
});

for (const view of ['Notes', 'Lyrics']) {
  test(`shows every line with all its words before it is sung in ${view.toLowerCase()}`, async ({
    page,
  }) => {
    const words = [1, 2, 3, 4, 5].map((verse) => `w:${verse}.~a b c d`).join('\n');
    const abc = [
      'X:1\nT:Long\nC:traditional\n% prelude: NONE\nM:4/4\nL:1/4\nQ:1/4=160\nK:C',
      ...Array.from({ length: 8 }, () => `C D E F |\n${words}`),
    ].join('\n');
    await page.route('**/songs.json', (route) => route.fulfill({ json: [{ id: 'long', abc }] }));
    await page.goto('/songs/long');
    await page.getByText(view, { exact: true }).click();
    const lines = page.locator(
      view === 'Notes' ? '.abcjs-staff-wrapper' : 'section[aria-label="Verse 1"] p',
    );
    const isVisible = (index: number) =>
      lines.nth(index).evaluate((line) => {
        const { top, bottom } = line.getBoundingClientRect();
        const player = document.querySelector('app-player-bar')!.getBoundingClientRect().bottom;
        return top >= player && bottom <= innerHeight;
      });
    await page.getByRole('button', { name: 'Play' }).click();
    for (const index of [1, 2, 3, 4, 5, 6, 7]) {
      await expect(lines.nth(index).locator('.sounding').first()).toBeAttached({ timeout: 15_000 });
      expect(await isVisible(index), `line ${index + 1}`).toBe(true);
    }
  });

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
        const player = document.querySelector('app-player-bar')!.getBoundingClientRect().bottom;
        return Math.max(0, player - top, bottom - innerHeight);
      });

    await page.getByRole('slider', { name: 'Position in the verse' }).fill('85');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await expect.poll(hiddenPart).toBe(0);

    await page.getByRole('slider', { name: 'Position in the verse' }).fill('0');
    await expect.poll(hiddenPart).toBe(0);
  });
}
