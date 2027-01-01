import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdate, RELOAD_PAGE } from './app-update';

const MINUTE = 60_000;

describe('AppUpdate', () => {
  let now: number;
  let versionUpdates: Subject<unknown>;
  const reload = vi.fn();
  const checkForUpdate = vi.fn();

  const open = (wouldInterrupt = false) => {
    versionUpdates = new Subject();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: { isEnabled: true, versionUpdates, checkForUpdate } },
        { provide: RELOAD_PAGE, useValue: reload },
      ],
    });
    const update = TestBed.inject(AppUpdate);
    update.start(() => wouldInterrupt);
    return update;
  };
  const find = (hash = 'new') =>
    versionUpdates.next({ type: 'VERSION_READY', latestVersion: { hash } });
  const returnToApp = () => document.dispatchEvent(new Event('visibilitychange'));

  beforeEach(() => {
    now = 1000;
    sessionStorage.clear();
    reload.mockReset();
    checkForUpdate.mockReset().mockResolvedValue(true);
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });

  afterEach(() => vi.restoreAllMocks());

  it('changes to the new version while the app opens', () => {
    const update = open();
    expect(checkForUpdate).toHaveBeenCalledTimes(1);
    find();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(update.isReady()).toBe(false);
  });

  it.each(['pointerdown', 'touchstart', 'wheel', 'keydown'])('only offers it after %s', (event) => {
    const update = open();
    window.dispatchEvent(new Event(event));
    find();
    expect(reload).not.toHaveBeenCalled();
    expect(update.isReady()).toBe(true);
    update.use();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('only offers it when a reload would interrupt', () => {
    const update = open(true);
    find();
    expect(reload).not.toHaveBeenCalled();
    expect(update.isReady()).toBe(true);
  });

  it('only offers it 10 seconds after opening', () => {
    const update = open();
    now = 10_000;
    find();
    expect(reload).not.toHaveBeenCalled();
    expect(update.isReady()).toBe(true);
  });

  it('reloads once for each version', () => {
    open();
    find('a');
    const update = open();
    find('a');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(update.isReady()).toBe(true);
    open();
    find('b');
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('looks again after 15 minutes when a person returns', () => {
    open();
    now += 14 * MINUTE;
    returnToApp();
    expect(checkForUpdate).toHaveBeenCalledTimes(1);
    now += MINUTE;
    returnToApp();
    expect(checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('ignores a failed check', async () => {
    checkForUpdate.mockRejectedValue(new Error('no reception'));
    const update = open();
    await Promise.resolve();
    expect(update.isReady()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
