import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { newerReleaseThan } from '../src/newer-release.mjs';

let github, url, tag, status, questions;

before(async () => {
  github = createServer((request, response) => {
    questions++;
    response.writeHead(status).end(JSON.stringify({ tag_name: tag }));
  });
  await new Promise((done) => github.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${github.address().port}`;
});

beforeEach(() => {
  [tag, status, questions] = ['v0.10.0', 200, 0];
});

after(() => {
  github.closeAllConnections();
  github.close();
});

test('names only newer versions', async () => {
  assert.equal(await newerReleaseThan('0.9.2', { url })(), '0.10.0');
  assert.equal(await newerReleaseThan('0.10.0', { url })(), null);
  assert.equal(await newerReleaseThan('0.10.1', { url })(), null);
  assert.equal(await newerReleaseThan('1.0.0', { url })(), null);
});

test('has nothing to say when the answer is no use', async () => {
  tag = 'v1.0.0"><script>';
  assert.equal(await newerReleaseThan('0.1.0', { url })(), null);
  status = 403;
  assert.equal(await newerReleaseThan('0.1.0', { url })(), null);
  assert.equal(await newerReleaseThan('0.1.0', { url: 'http://127.0.0.1:1' })(), null);
});

test('asks once an hour', async () => {
  let time = 0;
  const find = newerReleaseThan('0.1.0', { url, now: () => time });
  await Promise.all([find(), find()]);
  time = 59 * 60 * 1000;
  await find();
  assert.equal(questions, 1);
  time = 60 * 60 * 1000;
  tag = 'v0.11.0';
  assert.equal(await find(), '0.11.0');
  assert.equal(questions, 2);
});
