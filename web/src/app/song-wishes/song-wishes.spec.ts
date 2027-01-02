import { TestBed } from '@angular/core/testing';
import { SongWishes } from './song-wishes';

describe('SongWishes', () => {
  let sent: { id: string; text: string }[];
  let isReachable: boolean;

  beforeEach(() => {
    localStorage.clear();
    sent = [];
    isReachable = true;
    vi.stubGlobal('fetch', async (_: string, options: RequestInit) => {
      if (!isReachable) throw new TypeError('Failed to fetch');
      if (options.body) sent.push(JSON.parse(options.body as string));
      const wishes = sent.map((wish) => ({ ...wish, addedBy: 'Ada', isRemovable: true }));
      return Response.json({ wishes });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const textsOf = (wishes: SongWishes) => wishes.wishes().map(({ text }) => text);

  it('sends a waiting wish only for the person who wrote it', async () => {
    const wishes = TestBed.inject(SongWishes);
    isReachable = false;
    wishes.usedBy('Ada');
    await wishes.add('Bella ciao');
    expect(wishes.wishes()).toMatchObject([{ text: 'Bella ciao', isWaiting: true }]);
    expect(wishes.problem()).toBe('NO_CONNECTION');

    isReachable = true;
    wishes.usedBy('Ben');
    await wishes.load();
    expect(sent).toEqual([]);
    expect(textsOf(wishes)).toEqual([]);

    wishes.usedBy('Ada');
    await wishes.load();
    expect(sent.map(({ text }) => text)).toEqual(['Bella ciao']);
    expect(wishes.wishes()).toMatchObject([{ text: 'Bella ciao', addedBy: 'Ada' }]);
    expect(wishes.problem()).toBeNull();
  });

  it('removes a waiting wish without sending it', async () => {
    const wishes = TestBed.inject(SongWishes);
    isReachable = false;
    wishes.usedBy('Ada');
    await wishes.add('Bella ciao');
    await wishes.remove(wishes.wishes()[0].id);
    isReachable = true;
    await wishes.load();
    expect(textsOf(wishes)).toEqual([]);
    expect(sent).toEqual([]);
  });

  it('ignores an empty field and damaged stored wishes', async () => {
    localStorage.setItem('liederfunke.waitingWishes', '[{"text":7}]');
    const wishes = TestBed.inject(SongWishes);
    wishes.usedBy('Ada');
    await wishes.add('  ');
    expect(textsOf(wishes)).toEqual([]);
    expect(sent).toEqual([]);
  });
});
