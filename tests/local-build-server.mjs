import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const config = JSON.parse(await readFile('vercel.json', 'utf8'));
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.wasm': 'application/wasm',
};

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://127.0.0.1');
    const rewrite = config.rewrites?.find(({ source }) => source === pathname);
    const file = resolve(root, '.' + (rewrite?.destination ?? (pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) {
      response.writeHead(404).end();
      return;
    }
    for (const rule of config.headers ?? []) {
      if (rule.source === '/(.*)' || rule.source === '/:path*' || rule.source === pathname) {
        for (const { key, value } of rule.headers) response.setHeader(key, value);
      }
    }
    response.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    response.end(await readFile(file));
  } catch {
    response.writeHead(404).end();
  }
}).listen(4175, '127.0.0.1');
