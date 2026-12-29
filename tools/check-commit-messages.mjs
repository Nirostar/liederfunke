// Usage: node tools/check-commit-messages.mjs main..HEAD
import { execFileSync } from 'node:child_process';

const CONVENTIONAL =
  /^(feat|fix|docs|test|refactor|perf|build|ci|chore|style|revert)(\([\w-]+\))?!?: \S/;

const range = process.argv[2];
if (!range) {
  console.error('Name the commits to check, for example main..HEAD');
  process.exit(1);
}
const commits = execFileSync('git', ['log', '--format=%h %s', range, '--'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);
const wrong = commits.filter((commit) => !CONVENTIONAL.test(commit.slice(commit.indexOf(' ') + 1)));

for (const commit of wrong) console.error(`Type is missing or unknown: ${commit}`);
if (wrong.length) {
  console.error('Write messages such as "feat: Filter the song list by category", see AGENTS.md');
  process.exit(1);
}
console.log(`${commits.length} commit messages are fine`);
