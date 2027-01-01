import { createReadStream, existsSync } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A local page on which the user listens, follows the notes and marks what sounds wrong. */
export function createReview(song, work) {
  const inWork = (name) => join(work, name);
  const marks = inWork('marks.json');
  const files = {
    '/': [fileURLToPath(new URL('review.html', import.meta.url)), 'text/html; charset=utf-8'],
    '/abcjs.js': [
      createRequire(import.meta.url).resolve('abcjs/dist/abcjs-basic-min.js'),
      'text/javascript',
    ],
    '/song.abc': [song, 'text/plain; charset=utf-8'],
    '/aligned.json': [inWork('aligned.json'), 'application/json'],
    '/check.mp3': [inWork('check.mp3'), 'audio/mpeg'],
    '/recording.mp3': [inWork('recording.mp3'), 'audio/mpeg'],
    '/vocals.mp3': [inWork('vocals.mp3'), 'audio/mpeg'],
  };

  async function saveMarks(request, response) {
    if (request.headers.origin !== `http://${request.headers.host}`)
      return response.writeHead(403).end();
    let body = '';
    for await (const chunk of request) body += chunk;
    await writeFile(marks, JSON.stringify(JSON.parse(body), null, 2));
    response.writeHead(204).end();
  }

  async function sendMarks(response) {
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    response.end(existsSync(marks) ? await readFile(marks) : '[]');
  }

  async function sendFile([file, type], request, response) {
    const { size } = await stat(file);
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (range && start > end) return response.writeHead(416).end();
    response.writeHead(range ? 206 : 200, {
      'content-type': type,
      'content-length': end - start + 1,
      'accept-ranges': 'bytes',
      'cache-control': 'no-cache',
      ...(range && { 'content-range': `bytes ${start}-${end}/${size}` }),
    });
    createReadStream(file, { start, end }).pipe(response);
  }

  return createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    try {
      if (path === '/marks' && request.method === 'PUT') await saveMarks(request, response);
      else if (path === '/marks') await sendMarks(response);
      else if (Object.hasOwn(files, path)) await sendFile(files[path], request, response);
      else response.writeHead(404).end();
    } catch (error) {
      console.error(path, error.message);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [song, work, port = '8095'] = process.argv.slice(2);
  if (!work) {
    console.error('Usage: node review.mjs <song.abc> <work folder> [<port>]');
    process.exit(1);
  }
  createReview(song, work).listen(Number(port), 'localhost', () =>
    console.log(`Marking page on http://localhost:${port}`),
  );
}
