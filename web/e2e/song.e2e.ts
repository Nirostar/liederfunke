import { expect, test } from '@playwright/test';
import { useSongPrelude } from './song-prelude';

// These tests are about the song itself, which would otherwise start only after the prelude.
test.beforeEach(({ page }) => useSongPrelude(page, 'NONE'));

test('transposes notes, chords and the key', async ({ page }) => {
  await page.goto('/songs/stille-nacht');
  await page.getByText('Lyrics', { exact: true }).click();
  await expect(page.locator('.chord').first()).toHaveText('A');
  await page.getByRole('button', { name: 'Key and tempo' }).click();
  await expect(page.getByTestId('key')).toHaveText('A major');
  await page.getByRole('button', { name: 'Raise the key' }).click();
  await expect(page.getByTestId('key')).toHaveText('B♭ major');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.chord').first()).toHaveText('B♭');
});

test('shows verses that are not aligned to the notes', async ({ page }) => {
  await page.goto('/songs/stille-nacht');
  await expect(page.getByText('Die der Welt Heil gebracht,')).toBeVisible();
});

for (const view of ['Notes', 'Lyrics']) {
  test(`plays, highlights, pauses and resumes in ${view.toLowerCase()}`, async ({ page }) => {
    const missingSounds: string[] = [];
    page.on('response', (response) => {
      if (response.url().includes('soundfont') && !response.ok())
        missingSounds.push(response.url());
    });
    await page.goto('/songs/o-tannenbaum');
    await page.getByText(view, { exact: true }).click();
    const position = page.getByRole('slider', { name: 'Position in the verse' });
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
    await expect.poll(async () => Number(await position.inputValue())).toBeGreaterThan(3);
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    const paused = Number(await position.inputValue());
    await page.waitForTimeout(500);
    expect(Number(await position.inputValue())).toBe(paused);
    await page.getByRole('button', { name: 'Play' }).click();
    await expect.poll(async () => Number(await position.inputValue())).toBeGreaterThan(paused);
    expect(missingSounds).toEqual([]);
  });
}

test('keeps the position when the tempo changes during playback', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  const position = page.getByRole('slider', { name: 'Position in the verse' });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
  await position.fill('50');
  await page.getByRole('button', { name: 'Key and tempo' }).click();
  await page.getByRole('slider', { name: 'Tempo' }).fill('80');
  await expect(page.getByText('80 %')).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect.poll(async () => Number(await position.inputValue())).toBeGreaterThan(52);
});

test('continues with the next verse and stops after the last one', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  await expect(page.getByText('Verse 1 of 3')).toBeVisible();
  const position = page.getByRole('slider', { name: 'Position in the verse' });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
  await position.fill('97');
  await expect(page.getByText('Verse 2 of 3')).toBeVisible({ timeout: 8_000 });
  await page.getByRole('button', { name: 'Next verse' }).click();
  await position.fill('97');
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 8_000 });
  await expect(page.getByText('Verse 1 of 3')).toBeVisible();
});

test('colours only the words of the verse that is sung', async ({ page }) => {
  await page.goto('/songs/ihr-kinderlein-kommet');
  const colouredVerses = () =>
    page.locator('app-notation .sounding').evaluate((note) => {
      const noteColour = getComputedStyle(note.querySelector('.abcjs-notehead')!).fill;
      return [...note.querySelectorAll('.abcjs-lyric tspan')].flatMap((words, verse) =>
        getComputedStyle(words).fill === noteColour ? [verse + 1] : [],
      );
    });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('app-notation .sung')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(colouredVerses).toEqual([1]);
  await page.getByRole('button', { name: 'Next verse' }).click();
  await expect.poll(colouredVerses).toEqual([2]);
});

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('works offline for songs that were never opened', async ({ page, context }) => {
    await page.goto('/');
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
    await page.reload();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await context.setOffline(true);
    await page.goto('/songs/jingle-bells');
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.locator('.sounding').first()).toBeVisible({ timeout: 15_000 });
  });
});

for (const view of ['Notes', 'Lyrics']) {
  test(`starts later verses at the segno in ${view.toLowerCase()}`, async ({ page }) => {
    const abc = [
      'X:1\nT:Sign\nC:traditional\n% prelude: NONE\nM:4/4\nL:1/4\nQ:1/4=240\nK:C',
      '"C"C4 | D4 |',
      'w:1.~one two',
      'w:2.~three four',
      '!segno!E4 | !fine!F4 | !D.S.alfine!z4 |]',
      'w:1\\-2.~sing now',
      'w:3.~last words',
      'w:4.~very end',
    ].join('\n');
    await page.route('**/songs.json', (route) => route.fulfill({ json: [{ id: 'sign', abc }] }));
    await page.goto('/songs/sign');
    await page.getByText(view, { exact: true }).click();
    const highlighted = page.locator(
      view === 'Notes' ? 'tspan.sung' : '.syllable.sounding > :last-child',
    );
    if (view === 'Lyrics') {
      const third = page.getByRole('region', { name: 'Verse 3' });
      await expect(third).toHaveText(/^\s*3\s*last\s*words\s*$/);
    }
    await page.getByRole('button', { name: 'Next verse' }).click();
    await page.getByRole('button', { name: 'Play' }).click();
    for (const word of ['three', 'four', 'sing', 'now', 'last', 'words', 'very', 'end'])
      await expect(highlighted).toHaveText(new RegExp(word), { timeout: 15_000 });
    await expect(page.locator('app-part-name')).toHaveText('Verse 4 of 4');
    await expect(page.getByRole('button', { name: 'Next verse' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.locator('app-part-name')).toHaveText('Verse 1 of 4');
  });

  test(`returns to the refrain after the last verse in ${view.toLowerCase()}`, async ({ page }) => {
    const abc = [
      'X:1\nT:Again\nC:traditional\n% prelude: NONE\nM:4/4\nL:1/4\nQ:1/4=240\nK:C',
      '"C"C4 | !fine!D4 |',
      'w:sing now',
      'E4 | !D.C.alfine!F4 |]',
      'w:1.~one two',
      'w:2.~three four',
    ].join('\n');
    await page.route('**/songs.json', (route) => route.fulfill({ json: [{ id: 'again', abc }] }));
    await page.goto('/songs/again');
    await page.getByText(view, { exact: true }).click();
    const refrain = page.getByRole('region', { name: 'Refrain' });
    if (view === 'Lyrics') await expect(refrain).toHaveText(/C\s*sing\s*now/);
    const highlighted = page.locator(
      view === 'Notes' ? 'tspan.sung' : '.syllable.sounding > :last-child',
    );
    const next = page.getByRole('button', { name: 'Next verse' });
    await next.click();
    await page.getByRole('button', { name: 'Play' }).click();
    for (const word of ['three', 'four', 'sing', 'now'])
      await expect(highlighted).toHaveText(new RegExp(word), { timeout: 15_000 });
    await expect(page.locator('app-part-name')).toHaveText('Refrain');
    await expect(next).toBeDisabled();
    if (view === 'Lyrics') await expect(refrain.locator('.sounding')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.locator('app-part-name')).toHaveText('Verse 1 of 2');
  });
}

test('names the tempo from the start and while it changes', async ({ page }) => {
  await page.goto('/songs/stille-nacht');
  await page.getByRole('button', { name: 'Key and tempo' }).click();
  const shown = page.locator('app-adjust-sheet .tempo output');
  await expect(shown).toHaveText('100 %');
  await page.getByRole('slider', { name: 'Tempo' }).fill('80');
  await expect(shown).toHaveText('80 %');
  await page.getByRole('button', { name: 'Original key and tempo' }).click();
  await expect(shown).toHaveText('100 %');
});
