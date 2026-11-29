import {mkdtemp, rm} from 'node:fs/promises';
import {request} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../app.mjs';

export const ID = 'a1'.repeat(16);
export const SECRET = 'b2'.repeat(32);
export const OTHER_SECRET = 'c3'.repeat(32);
export const id = n => n.toString(16).padStart(32, '0');

// A server on a free loopback port with its own saves directory and a clock the test moves.
export async function startServer() {
  const dir = await mkdtemp(join(tmpdir(), 'keypr-test-'));
  const clock = {t: Date.UTC(2030, 0, 1)};
  const server = await createApp({dataDir: dir, now: () => clock.t});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = {
    dir, clock, base, port: server.address().port,
    // returns {status, headers, json, text}
    async call(method, path, {secret, body, raw, ip} = {}) {
      const headers = {};
      if (secret) headers.authorization = 'Bearer ' + secret;
      if (ip) headers['fly-client-ip'] = ip;
      const res = await fetch(base + path, {method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body))});
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch {}
      return {status: res.status, headers: res.headers, json, text};
    },
    put: (saveId, secret, rev, data, opts) => api.call('PUT', '/api/save/' + saveId, {secret, body: {rev, data}, ...opts}),
    get: (saveId, secret, opts) => api.call('GET', '/api/save/' + saveId, {secret, ...opts}),
    // a request whose path is sent exactly as written, which fetch would normalise
    rawPath: path => new Promise((resolve, reject) => {
      const req = request({host: '127.0.0.1', port: api.port, path, method: 'GET'}, res => {
        let text = '';
        res.on('data', c => text += c);
        res.on('end', () => resolve({status: res.statusCode, text}));
      });
      req.on('error', reject);
      req.end();
    }),
    async close() {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      await rm(dir, {recursive: true, force: true});
    },
  };
  return api;
}
