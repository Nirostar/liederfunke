const NEWEST_RELEASE = 'https://api.github.com/repos/Nirostar/liederfunke/releases/latest';
const PAUSE = 60 * 60 * 1000;
const LONGEST_WAIT = 5000;

/** Returns a function that finds the version of a newer release, or null. It asks at most once an hour. */
export function newerReleaseThan(version, { url = NEWEST_RELEASE, now = Date.now } = {}) {
  let askedAt = -Infinity;
  let answer;

  async function ask() {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(LONGEST_WAIT) });
      if (!response.ok) throw new Error(`status ${response.status}`);
      const newest = /^v(\d+\.\d+\.\d+)$/.exec((await response.json()).tag_name)?.[1];
      return newest && isNewer(newest, version) ? newest : null;
    } catch (error) {
      console.warn(`The search for a new version failed: ${error.message}`);
      return null;
    }
  }

  return () => {
    if (now() - askedAt >= PAUSE) {
      askedAt = now();
      answer = ask();
    }
    return answer;
  };
}

function isNewer(version, than) {
  const [a, b] = [version, than].map((text) => text.split('.').map(Number));
  const difference = a.findIndex((number, index) => number !== b[index]);
  return difference >= 0 && a[difference] > b[difference];
}
