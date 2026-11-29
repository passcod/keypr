import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, test} from 'node:test';
import {ID, OTHER_SECRET, SECRET, id, startServer} from './helpers.mjs';

let srv;
beforeEach(async () => { srv = await startServer(); });
afterEach(() => srv.close());

const CODE_CHARS = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

describe('saves', () => {
  test('a PUT with rev 0 creates the save and a GET returns it', async () => {
    const put = await srv.put(ID, SECRET, 0, {hello: 1});
    assert.equal(put.status, 200);
    assert.deepEqual(put.json, {rev: 1});
    const get = await srv.get(ID, SECRET);
    assert.equal(get.status, 200);
    assert.deepEqual(get.json, {rev: 1, saved: srv.clock.t, data: {hello: 1}});
  });

  test('an update with the current rev raises the rev by one and sets the modification time', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    srv.clock.t += 5000;
    const put = await srv.put(ID, SECRET, 1, {n: 2});
    assert.deepEqual(put.json, {rev: 2});
    const get = await srv.get(ID, SECRET);
    assert.deepEqual(get.json, {rev: 2, saved: srv.clock.t, data: {n: 2}});
  });

  test('a PUT with a stale rev answers 409 with the current rev, saved and data', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    await srv.put(ID, SECRET, 1, {n: 2});
    const stale = await srv.put(ID, SECRET, 1, {n: 3});
    assert.equal(stale.status, 409);
    assert.equal(stale.json.rev, 2);
    assert.equal(stale.json.saved, srv.clock.t);
    assert.deepEqual(stale.json.data, {n: 2});
    assert.deepEqual((await srv.get(ID, SECRET)).json.data, {n: 2});
  });

  test('a PUT with rev 0 on an existing save is a conflict', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const again = await srv.put(ID, SECRET, 0, {n: 9});
    assert.equal(again.status, 409);
    assert.equal(again.json.rev, 1);
    assert.deepEqual(again.json.data, {n: 1});
  });

  test('a PUT with a rev above 0 where no save exists answers 409 with rev 0 and null data', async () => {
    const put = await srv.put(ID, SECRET, 3, {n: 1});
    assert.equal(put.status, 409);
    assert.equal(put.json.rev, 0);
    assert.equal(put.json.data, null);
    assert.equal((await srv.get(ID, SECRET)).status, 404);
  });

  test('a GET for an unknown save answers 404', async () => {
    assert.equal((await srv.get(ID, SECRET)).status, 404);
  });

  test('a request with the wrong secret answers 401 and changes nothing', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    assert.equal((await srv.get(ID, OTHER_SECRET)).status, 401);
    assert.equal((await srv.get(ID, undefined)).status, 401);
    assert.equal((await srv.put(ID, OTHER_SECRET, 1, {n: 2})).status, 401);
    assert.equal((await srv.put(ID, undefined, 1, {n: 2})).status, 401);
    assert.deepEqual((await srv.get(ID, SECRET)).json, {rev: 1, saved: srv.clock.t, data: {n: 1}});
  });

  test('a secret that is not 64 lower-case hex digits is no secret', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    assert.equal((await srv.get(ID, SECRET.toUpperCase())).status, 401);
    assert.equal((await srv.get(ID, SECRET.slice(1))).status, 401);
    assert.equal((await srv.put(ID, 'x'.repeat(64), 0, {n: 1})).status, 401);
  });

  test('an identifier that is not 32 lower-case hex digits is not a save path', async () => {
    assert.equal((await srv.put('abc', SECRET, 0, {n: 1})).status, 404);
    assert.equal((await srv.put(ID.toUpperCase(), SECRET, 0, {n: 1})).status, 404);
    assert.equal((await srv.get(ID + '0', SECRET)).status, 404);
  });

  test('only a SHA-256 hash of the secret is stored', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const text = await readFile(join(srv.dir, ID + '.json'), 'utf8');
    assert.ok(!text.includes(SECRET));
    assert.equal(JSON.parse(text).hash, createHash('sha256').update(SECRET).digest('hex'));
  });

  test('a body that is not JSON answers 400', async () => {
    const res = await srv.call('PUT', '/api/save/' + ID, {secret: SECRET, raw: '{not json'});
    assert.equal(res.status, 400);
  });

  test('a body of the wrong shape answers 400', async () => {
    for (const body of [null, [], 'x', {}, {rev: 0}, {data: {}}, {rev: '0', data: {}}, {rev: 0.5, data: {}}, {rev: 0, data: null}, {rev: 0, data: 'x'}, {rev: 0, data: 5}]) {
      const res = await srv.call('PUT', '/api/save/' + ID, {secret: SECRET, body});
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal((await srv.get(ID, SECRET)).status, 404);
  });

  test('a body over 64 KiB answers 413 and one at the limit is accepted', async () => {
    const wrap = pad => JSON.stringify({rev: 0, data: {pad}});
    const overhead = Buffer.byteLength(wrap(''));
    const big = await srv.call('PUT', '/api/save/' + ID, {secret: SECRET, raw: wrap('x'.repeat(64 * 1024 - overhead + 1))});
    assert.equal(big.status, 413);
    assert.equal((await srv.get(ID, SECRET)).status, 404);
    const fits = await srv.call('PUT', '/api/save/' + ID, {secret: SECRET, raw: wrap('x'.repeat(64 * 1024 - overhead))});
    assert.equal(fits.status, 200);
  });

  test('a method other than GET and PUT answers 405', async () => {
    assert.equal((await srv.call('DELETE', '/api/save/' + ID, {secret: SECRET})).status, 405);
    assert.equal((await srv.call('POST', '/api/save/' + ID, {secret: SECRET})).status, 405);
  });

  test('concurrent writes with the same rev: one wins and the rest conflict', async () => {
    await srv.put(ID, SECRET, 0, {n: 0});
    const results = await Promise.all([1, 2, 3, 4, 5, 6].map(n => srv.put(ID, SECRET, 1, {n})));
    const statuses = results.map(r => r.status).sort();
    assert.deepEqual(statuses, [200, 409, 409, 409, 409, 409]);
    const winner = results.findIndex(r => r.status === 200) + 1;
    const get = await srv.get(ID, SECRET);
    assert.equal(get.json.rev, 2);
    assert.deepEqual(get.json.data, {n: winner});
  });

  test('successive writes each raise the rev by one', async () => {
    await srv.put(ID, SECRET, 0, {n: 0});
    for (let rev = 1; rev <= 5; rev++) assert.equal((await srv.put(ID, SECRET, rev, {n: rev})).json.rev, rev + 1);
  });

  test('a write leaves one whole file and no temporary files', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    await Promise.all([1, 2, 3].map(n => srv.put(ID, SECRET, 1, {n})));
    assert.deepEqual(await readdir(srv.dir), [ID + '.json']);
    JSON.parse(await readFile(join(srv.dir, ID + '.json'), 'utf8'));
  });

  test('API responses are not cached', async () => {
    const res = await srv.get(ID, SECRET);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  test('an unknown API path answers 404', async () => {
    assert.equal((await srv.call('GET', '/api/nothing')).status, 404);
    assert.equal((await srv.call('GET', '/api/')).status, 404);
  });
});

describe('pairing', () => {
  const pair = (saveId = ID, secret = SECRET, opts) => srv.call('POST', '/api/pair', {body: {id: saveId, secret}, ...opts});
  const claim = (code, opts) => srv.call('POST', '/api/pair/claim', {body: {code}, ...opts});

  test('a code is six characters from the permitted set and expires in ten minutes', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const res = await pair();
    assert.equal(res.status, 200);
    assert.match(res.json.code, CODE_CHARS);
    assert.equal(res.json.expiresIn, 600);
  });

  test('codes drawn from many requests all use the permitted set and differ', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const codes = new Set();
    for (let i = 0; i < 8; i++) {
      srv.clock.t += 61000; // stay under the rate limit
      const res = await pair();
      assert.match(res.json.code, CODE_CHARS);
      codes.add(res.json.code);
    }
    assert.equal(codes.size, 8);
  });

  test('claiming a code returns the save credentials, which then work', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const {code} = (await pair()).json;
    const res = await claim(code);
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, {id: ID, secret: SECRET});
    assert.equal((await srv.get(res.json.id, res.json.secret)).status, 200);
  });

  test('a code is usable once', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const {code} = (await pair()).json;
    assert.equal((await claim(code)).status, 200);
    const second = await claim(code);
    assert.equal(second.status, 404);
  });

  test('a code expires ten minutes after it was issued', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const early = (await pair()).json.code;
    srv.clock.t += 10 * 60 * 1000;
    assert.equal((await claim(early)).status, 200, 'still valid at exactly ten minutes');
    const late = (await pair()).json.code;
    srv.clock.t += 10 * 60 * 1000 + 1;
    const res = await claim(late);
    assert.equal(res.status, 404);
    assert.equal(res.json.error, 'unknown or expired code');
  });

  test('an expired code stays unusable after the clock has moved on', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const {code} = (await pair()).json;
    srv.clock.t += 11 * 60 * 1000;
    assert.equal((await claim(code)).status, 404);
    assert.equal((await claim(code)).status, 404);
  });

  test('an unknown code answers 404', async () => {
    assert.equal((await claim('ABCDEF')).status, 404);
    assert.equal((await claim('')).status, 404);
    assert.equal((await srv.call('POST', '/api/pair/claim', {body: {}})).status, 404);
    assert.equal((await srv.call('POST', '/api/pair/claim', {raw: 'null'})).status, 404);
  });

  test('a claimed code is matched without regard to case and ignoring other characters', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    for (const fmt of [c => c.toLowerCase(), c => c.slice(0, 3) + '-' + c.slice(3), c => ' ' + c.slice(0, 2) + ' ' + c.slice(2).toLowerCase() + '! ']) {
      srv.clock.t += 61000;
      const {code} = (await pair()).json;
      const res = await claim(fmt(code));
      assert.equal(res.status, 200, fmt(code));
      assert.equal(res.json.id, ID);
    }
  });

  test('a code is not issued for an unknown save or the wrong secret', async () => {
    assert.equal((await pair()).status, 401);
    await srv.put(ID, SECRET, 0, {n: 1});
    assert.equal((await pair(ID, OTHER_SECRET)).status, 401);
  });

  test('a pairing request of the wrong shape answers 400', async () => {
    for (const body of [null, {}, {id: ID}, {secret: SECRET}, {id: 'short', secret: SECRET}, {id: ID, secret: 'short'}]) {
      const res = await srv.call('POST', '/api/pair', {body});
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  test('codes are held in memory only', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const {code} = (await pair()).json;
    for (const f of await readdir(srv.dir)) assert.ok(!(await readFile(join(srv.dir, f), 'utf8')).includes(code));
  });
});

describe('limits', () => {
  test('save requests: 120 a minute per address, then 429, then allowed again', async () => {
    for (let i = 0; i < 120; i++) assert.equal((await srv.get(ID, SECRET, {ip: '10.0.0.1'})).status, 404, 'request ' + (i + 1));
    assert.equal((await srv.get(ID, SECRET, {ip: '10.0.0.1'})).status, 429);
    assert.equal((await srv.get(ID, SECRET, {ip: '10.0.0.2'})).status, 404, 'another address is not limited');
    srv.clock.t += 60001;
    assert.equal((await srv.get(ID, SECRET, {ip: '10.0.0.1'})).status, 404);
  });

  test('new saves: 20 an hour per address, then 429, then allowed again', async () => {
    const ip = '10.0.0.3';
    for (let n = 1; n <= 20; n++) {
      srv.clock.t += 1000;
      assert.equal((await srv.put(id(n), SECRET, 0, {n}, {ip})).status, 200, 'save ' + n);
    }
    srv.clock.t += 1000;
    const over = await srv.put(id(21), SECRET, 0, {n: 21}, {ip});
    assert.equal(over.status, 429);
    assert.equal((await srv.get(id(21), SECRET, {ip})).status, 404, 'the refused save was not created');
    assert.equal((await srv.put(ID, SECRET, 1, {n: 1}, {ip})).status, 409, 'updates are not counted as new saves');
    assert.equal((await srv.put(id(22), SECRET, 0, {n: 22}, {ip: '10.0.0.4'})).status, 200, 'another address is not limited');
    srv.clock.t += 3600001;
    assert.equal((await srv.put(id(23), SECRET, 0, {n: 23}, {ip})).status, 200);
  });

  test('updating existing saves does not use up the new-save allowance', async () => {
    const ip = '10.0.0.5';
    await srv.put(ID, SECRET, 0, {n: 0}, {ip});
    for (let rev = 1; rev <= 25; rev++) {
      if (rev % 100 === 0) srv.clock.t += 61000;
      assert.equal((await srv.put(ID, SECRET, rev, {n: rev}, {ip})).status, 200);
    }
    assert.equal((await srv.put(id(2), SECRET, 0, {n: 1}, {ip})).status, 200);
  });

  test('code requests: 10 a minute per address, then 429, then allowed again', async () => {
    await srv.put(ID, SECRET, 0, {n: 1});
    const ip = '10.0.0.6';
    for (let i = 0; i < 10; i++) assert.equal((await srv.call('POST', '/api/pair', {body: {id: ID, secret: SECRET}, ip})).status, 200, 'request ' + (i + 1));
    assert.equal((await srv.call('POST', '/api/pair', {body: {id: ID, secret: SECRET}, ip})).status, 429);
    assert.equal((await srv.call('POST', '/api/pair', {body: {id: ID, secret: SECRET}, ip: '10.0.0.7'})).status, 200);
    srv.clock.t += 60001;
    assert.equal((await srv.call('POST', '/api/pair', {body: {id: ID, secret: SECRET}, ip})).status, 200);
  });

  test('claims: 10 a minute per address, then 429, then allowed again', async () => {
    const ip = '10.0.0.8';
    for (let i = 0; i < 10; i++) assert.equal((await srv.call('POST', '/api/pair/claim', {body: {code: 'ABCDEF'}, ip})).status, 404, 'claim ' + (i + 1));
    assert.equal((await srv.call('POST', '/api/pair/claim', {body: {code: 'ABCDEF'}, ip})).status, 429);
    srv.clock.t += 60001;
    assert.equal((await srv.call('POST', '/api/pair/claim', {body: {code: 'ABCDEF'}, ip})).status, 404);
  });

  test('the limits are separate from one another', async () => {
    const ip = '10.0.0.9';
    for (let i = 0; i < 10; i++) await srv.call('POST', '/api/pair/claim', {body: {code: 'ABCDEF'}, ip});
    assert.equal((await srv.call('POST', '/api/pair/claim', {body: {code: 'ABCDEF'}, ip})).status, 429);
    assert.equal((await srv.get(ID, SECRET, {ip})).status, 404);
  });
});

describe('static files', () => {
  test('/ serves index.html, revalidated', async () => {
    const res = await srv.call('GET', '/');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/html/);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.match(res.text, /<title>Keypr<\/title>/);
  });

  test('a file is served with its type', async () => {
    const res = await srv.call('GET', '/logic.js');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/javascript/);
    assert.match(res.text, /export function merge/);
  });

  test('HEAD answers without a body', async () => {
    const res = await srv.call('HEAD', '/');
    assert.equal(res.status, 200);
    assert.equal(res.text, '');
  });

  test('a missing file answers 404', async () => {
    assert.equal((await srv.call('GET', '/nothing.html')).status, 404);
  });

  test('a method other than GET and HEAD answers 405', async () => {
    assert.equal((await srv.call('POST', '/')).status, 405);
  });

  test('a path that leaves the public directory is never served', async () => {
    // fetch and URL parsing collapse plain dot segments, so these are sent as written
    const escapes = ['/..%2fserver.mjs', '/..%2Fapp.mjs', '/..%5cserver.mjs', '/a/..%2f..%2fserver.mjs', '/..%2f..%2f..%2f..%2fetc%2fpasswd', '/%2e%2e%2fserver.mjs'];
    for (const path of escapes) {
      const res = await srv.rawPath(path);
      assert.ok(res.status === 400 || res.status === 404, path + ' answered ' + res.status);
      assert.ok(!/createApp|"name": "keypr"|root:/.test(res.text), path + ' leaked a file');
    }
    const collapsed = ['/../server.mjs', '/%2e%2e/server.mjs', '/.%2e/package.json', '//../server.mjs', '/..', '/..%2f'];
    for (const path of collapsed) {
      const res = await srv.rawPath(path);
      assert.ok(!/createApp|"name": "keypr"/.test(res.text), path + ' leaked a file');
    }
  });

  test('a path with a null byte is not served', async () => {
    const res = await srv.rawPath('/index.html%00.png');
    assert.notEqual(res.status, 200);
  });
});
