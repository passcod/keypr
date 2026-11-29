import {createServer} from 'node:http';
import {createHash, randomBytes, timingSafeEqual} from 'node:crypto';
import {mkdir, readFile, rename, stat, writeFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const MAX_BODY = 64 * 1024;
const PAIR_TTL = 10 * 60 * 1000;
const ID_RE = /^[0-9a-f]{32}$/;
const SECRET_RE = /^[0-9a-f]{64}$/;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};

const sha = s => createHash('sha256').update(s).digest();
const safeEq = (a, b) => a.length === b.length && timingSafeEqual(a, b);

const send = (res, code, body, headers = {}) => {
  const json = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, {'cache-control': 'no-store', ...(json ? {'content-type': 'application/json'} : {}), ...headers});
  res.end(json ? JSON.stringify(body) : body);
};

async function readBody(req) {
  let n = 0;
  const chunks = [];
  for await (const c of req) {
    n += c.length;
    if (n > MAX_BODY) throw Object.assign(new Error('too large'), {code: 413});
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString() || 'null'); }
  catch { throw Object.assign(new Error('bad json'), {code: 400}); }
}

const bearer = req => {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization || '');
  return m && m[1];
};
const authed = (rec, secret) => !!secret && safeEq(sha(secret), Buffer.from(rec.hash, 'hex'));

// spec: API#static-files
async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed');
  let rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (rel.split(/[/\\]/).includes('..')) return send(res, 400, 'bad path');
  let file = join(ROOT, rel || 'index.html');
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); }
  catch { return send(res, 404, 'not found'); }
  try {
    const body = await readFile(file);
    res.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { send(res, 404, 'not found'); }
}

// Builds the server, not yet listening. Saves live in `dataDir`; `now` is the clock, replaceable so tests can move time.
export async function createApp({dataDir, now = Date.now}) {
  await mkdir(dataDir, {recursive: true});
  const pairs = new Map();
  const hits = new Map();

  function limited(ip, max, windowMs) {
    const t = now(), h = (hits.get(ip) || []).filter(x => t - x < windowMs);
    h.push(t);
    hits.set(ip, h);
    return h.length > max;
  }
  const sweep = setInterval(() => {
    const t = now();
    for (const [c, p] of pairs) if (p.exp < t) pairs.delete(c);
    for (const [ip, h] of hits) if (!h.some(x => t - x < 60000)) hits.delete(ip);
  }, 60000).unref();

  const savePath = id => join(dataDir, id + '.json');
  async function loadSave(id) {
    try { return JSON.parse(await readFile(savePath(id), 'utf8')); }
    catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  }
  async function storeSave(id, rec) {
    const tmp = savePath(id) + '.' + randomBytes(4).toString('hex') + '.tmp';
    await writeFile(tmp, JSON.stringify(rec));
    await rename(tmp, savePath(id));
  }

  // serialise writes per save so rev checks are not racy
  const locks = new Map();
  const withLock = (id, fn) => {
    const run = (locks.get(id) || Promise.resolve()).then(fn, fn);
    locks.set(id, run.catch(() => {}));
    return run;
  };

  // spec: API#saves
  async function api(req, res, url) {
    const ip = req.headers['fly-client-ip'] || req.socket.remoteAddress || '?';
    const parts = url.pathname.split('/').filter(Boolean).slice(1);

    if (parts[0] === 'save' && ID_RE.test(parts[1] || '')) {
      const id = parts[1], secret = bearer(req);
      if (limited('s' + ip, 120, 60000)) return send(res, 429, {error: 'slow down'});
      if (req.method === 'GET') {
        const rec = await loadSave(id);
        if (!rec) return send(res, 404, {error: 'no such save'});
        if (!authed(rec, secret)) return send(res, 401, {error: 'bad secret'});
        return send(res, 200, {rev: rec.rev, saved: rec.saved, data: rec.data});
      }
      if (req.method === 'PUT') {
        if (!secret) return send(res, 401, {error: 'bad secret'});
        const body = await readBody(req);
        if (!body || typeof body.data !== 'object' || body.data === null || !Number.isInteger(body.rev)) return send(res, 400, {error: 'need {rev, data}'});
        return withLock(id, async () => {
          const rec = await loadSave(id);
          if (!rec) {
            if (body.rev !== 0) return send(res, 409, {error: 'conflict', rev: 0, data: null});
            if (limited('c' + ip, 20, 3600000)) return send(res, 429, {error: 'too many new saves'});
            await storeSave(id, {hash: sha(secret).toString('hex'), rev: 1, saved: now(), data: body.data});
            return send(res, 200, {rev: 1});
          }
          if (!authed(rec, secret)) return send(res, 401, {error: 'bad secret'});
          if (body.rev !== rec.rev) return send(res, 409, {error: 'conflict', rev: rec.rev, saved: rec.saved, data: rec.data});
          rec.rev++;
          rec.saved = now();
          rec.data = body.data;
          await storeSave(id, rec);
          return send(res, 200, {rev: rec.rev});
        });
      }
      return send(res, 405, {error: 'method'});
    }

    if (parts[0] === 'pair' && !parts[1] && req.method === 'POST') {
      if (limited('p' + ip, 10, 60000)) return send(res, 429, {error: 'slow down'});
      const body = await readBody(req);
      if (!body || !ID_RE.test(body.id || '') || !SECRET_RE.test(body.secret || '')) return send(res, 400, {error: 'need {id, secret}'});
      const rec = await loadSave(body.id);
      if (!rec || !authed(rec, body.secret)) return send(res, 401, {error: 'bad secret'});
      let code;
      do code = Array.from(randomBytes(6), b => CODE_CHARS[b % CODE_CHARS.length]).join('');
      while (pairs.has(code));
      pairs.set(code, {id: body.id, secret: body.secret, exp: now() + PAIR_TTL});
      return send(res, 200, {code, expiresIn: PAIR_TTL / 1000});
    }

    if (parts[0] === 'pair' && parts[1] === 'claim' && req.method === 'POST') {
      if (limited('q' + ip, 10, 60000)) return send(res, 429, {error: 'slow down'});
      const body = await readBody(req);
      const code = String(body && body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const p = pairs.get(code);
      if (!p || p.exp < now()) return send(res, 404, {error: 'unknown or expired code'});
      pairs.delete(code);
      return send(res, 200, {id: p.id, secret: p.secret});
    }

    return send(res, 404, {error: 'not found'});
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname.startsWith('/api/')) await api(req, res, url);
      else await serveStatic(req, res, url);
    } catch (e) {
      if (!res.headersSent) send(res, e.code === 413 || e.code === 400 ? e.code : 500, {error: e.code === 413 || e.code === 400 ? e.message : 'server error'});
      if (!e.code) console.error(e);
    }
  });
  server.on('close', () => clearInterval(sweep));
  return server;
}
