import { isSessionId, newSessionId } from './session-id';
import { sessionLinks } from './session-links';

const ID = '0b7e3c1e-5f0a-4c7e-9b1d-2f6a8c4e1d3b';

describe('session links', () => {
  it('invite to the start page and keep the lead apart', () => {
    const links = sessionLinks(ID, 'https://songs.example.org/');
    expect(links.invitation).toBe(`https://songs.example.org/?session=${ID}`);
    expect(links.lead).toBe(`https://songs.example.org/?session=${ID}&leader=true`);
    expect(links.reachable).toBe(true);
  });

  it('work for an app in a folder', () => {
    expect(sessionLinks(ID, 'https://example.org/songs/').invitation).toBe(
      `https://example.org/songs/?session=${ID}`,
    );
  });

  it('know addresses that only this computer can open', () => {
    for (const host of ['localhost:8080', '127.0.0.1', '[::1]:8080', 'songs.localhost'])
      expect(sessionLinks(ID, `http://${host}/`).reachable).toBe(false);
    for (const host of ['192.168.1.5:8080', 'localhost.example.org'])
      expect(sessionLinks(ID, `http://${host}/`).reachable).toBe(true);
  });
});

describe('session id', () => {
  it('is a different UUID every time', () => {
    expect(newSessionId()).not.toBe(newSessionId());
    expect(newSessionId()).toMatch(/^[0-9a-f-]{14}4[0-9a-f]{3}-[89ab]/);
    expect(isSessionId(newSessionId())).toBe(true);
    expect(isSessionId('evening')).toBe(false);
  });
});
