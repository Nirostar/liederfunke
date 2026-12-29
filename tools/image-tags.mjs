// Usage: node tools/image-tags.mjs 1.3.0
const version = process.argv[2] ?? '';
const [, major, minor] = /^(\d+)\.(\d+)\.\d+$/.exec(version) ?? [];
if (!major) {
  console.error(`Not a version: "${version}"`);
  process.exit(1);
}
const tags = [version, `${major}.${minor}`, 'latest'];
// Before 1.0.0, every minor version may be incompatible, so there is no tag "0".
if (major !== '0') tags.push(major);
console.log(tags.join('\n'));
