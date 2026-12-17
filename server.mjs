import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { getReview, ReviewError } from './lib/riot.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const publicFiles = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/language.js', ['language.js', 'text/javascript']],
  ['/zh.js', ['zh.js', 'text/javascript']],
  ['/economy.js', ['economy.js', 'text/javascript']],
  ['/data/catalog.json', ['data/catalog.json', 'application/json']],
  ['/data/catalog.zh-CN.json', ['data/catalog.zh-CN.json', 'application/json']],
  ['/data/guides.json', ['data/guides.json', 'application/json']],
]);

const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' https://ddragon.leagueoflegends.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function json(response, status, data) {
  response.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

async function readReviewRequest(request) {
  const origin = request.headers.origin;
  if (origin && ![ `http://${request.headers.host}`, `https://${request.headers.host}` ].includes(origin)) {
    throw new ReviewError(403, 'Open the review page directly to import matches.');
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw new ReviewError(415, 'Expected a JSON review request.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 4096) throw new ReviewError(413, 'The review request was too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks));
    return typeof body?.riotId === 'string' ? body.riotId : '';
  } catch {
    throw new ReviewError(400, 'The review request could not be read.');
  }
}

createServer(async (request, response) => {
  const path = request.url?.split('?')[0];
  try {
    if ((path === '/api/status' || path === '/api/status.json') && request.method === 'GET') {
      json(response, 200, { riotReady: Boolean(process.env.RIOT_API_KEY) });
      return;
    }
    if (path === '/api/review' && request.method === 'POST') {
      const riotId = await readReviewRequest(request);
      const review = await getReview(riotId, process.env.RIOT_API_KEY);
      json(response, 200, review);
      return;
    }
    const file = publicFiles.get(path);
    if (!file || !['GET', 'HEAD'].includes(request.method)) {
      json(response, 404, { error: 'Page not found.' });
      return;
    }
    const [filename, type] = file;
    const content = await readFile(new URL(`./public/${filename}`, import.meta.url));
    response.writeHead(200, {
      ...headers,
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Length': content.length,
      'Cache-Control': 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    if (error instanceof ReviewError) {
      json(response, error.status, { error: error.message });
    } else {
      console.error('Request failed:', error.code ?? error.name);
      json(response, 500, { error: 'The server could not complete this request.' });
    }
  }
}).listen(port, host, () => {
  console.log(`TFT Tactics: http://localhost:${port}`);
  if (host === '0.0.0.0') {
    for (const addresses of Object.values(networkInterfaces())) {
      for (const address of addresses ?? []) {
        if (address.family === 'IPv4' && !address.internal) console.log(`Phone: http://${address.address}:${port}`);
      }
    }
  }
});
