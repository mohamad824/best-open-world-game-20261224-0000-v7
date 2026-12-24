// serve.ts — tiny static server for game/ (Node standard library only).
// Runs the entry's game/ over HTTP so the shots can be captured headlessly.
// Usage: node serve.ts   (serves game/ on PORT, default 8080)

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTRY_DIR = fileURLToPath(new URL('.', import.meta.url));
const GAME_DIR = join(ENTRY_DIR, 'game');
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

createServer((req, res) => {
  let url = req.url.split('?')[0] || '/';
  if (url === '/') url = '/index.html';
  const target = join(GAME_DIR, url.replace(/^\/+/, ''));
  if (!target.startsWith(GAME_DIR + '/') && target !== GAME_DIR) {
    res.writeHead(403); res.end('forbidden'); return;
  }
  const ext = extname(target).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const stream = createReadStream(target);
  stream.on('error', (err) => {
    if (err.code === 'ENOENT' && ext === '') {
      createReadStream(join(GAME_DIR, 'index.html')).on('error', () => {
        res.writeHead(404); res.end('not found');
      }).pipe(res);
    } else {
      res.writeHead(404); res.end('not found');
    }
  });
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  stream.pipe(res);
}).listen(PORT, () => console.log('serve: http://localhost:' + PORT + ' (game/)'));
