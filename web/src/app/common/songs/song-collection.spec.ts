import { TestBed } from '@angular/core/testing';
import { SongCollection } from './song-collection';

const fileOf = (id: string) => ({ id, abc: `X:1\nT:${id}\n% visibility: PUBLIC\nK:C\nC4|]\n` });

describe('SongCollection', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads the songs of another person, also if the browser forbids its cache', async () => {
    const answer = vi.fn().mockResolvedValue(Response.json([fileOf('open')]));
    vi.stubGlobal('fetch', answer);
    vi.stubGlobal('caches', { keys: () => Promise.reject(new DOMException('', 'SecurityError')) });
    vi.spyOn(console, 'warn').mockReturnValue();
    const collection = TestBed.inject(SongCollection);
    await vi.waitFor(() => expect(collection.state()).toBe('ready'));
    answer.mockResolvedValue(Response.json([fileOf('open'), fileOf('secret')]));
    await collection.loadForAnotherPerson();
    expect(collection.songs().map(({ id }) => id)).toEqual(['open', 'secret']);
  });
});
