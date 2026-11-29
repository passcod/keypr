import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inflateSync} from 'node:zlib';
import vm from 'node:vm';
import {afterEach, beforeEach, describe, test} from 'node:test';
import {startServer} from './helpers.mjs';

const ORIGIN = 'https://keypr.test';

let srv;
beforeEach(async () => { srv = await startServer(); });
afterEach(() => srv.close());

// spec: INST#manifest
describe('manifest', () => {
  test('is served as a web app manifest', async () => {
    const res = await srv.call('GET', '/manifest.webmanifest');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/manifest+json');
  });

  test('names the app Keypr, starts at the root and is displayed as standalone', async () => {
    const m = JSON.parse(await readFile('public/manifest.webmanifest', 'utf8'));
    assert.equal(m.name, 'Keypr');
    assert.equal(m.short_name, 'Keypr');
    assert.equal(m.start_url, '/');
    assert.equal(m.scope, '/');
    assert.equal(m.display, 'standalone');
  });

  test('gives a theme colour and a background colour from the design system palette', async () => {
    const m = JSON.parse(await readFile('public/manifest.webmanifest', 'utf8'));
    assert.equal(m.theme_color, '#16181d');
    assert.equal(m.background_color, '#ffffff');
  });

  test('names a 192 and a 512 pixel PNG icon, both present', async () => {
    const m = JSON.parse(await readFile('public/manifest.webmanifest', 'utf8'));
    const sizes = m.icons.filter(i => i.type === 'image/png').map(i => [i.sizes, i.src]);
    assert.deepEqual(sizes.map(([s]) => s).sort(), ['192x192', '512x512']);
    for (const [, src] of sizes) {
      const res = await srv.call('GET', src);
      assert.equal(res.status, 200, src);
    }
  });
});

// spec: INST#icons
describe('icons', () => {
  test('the 192, 512 and iOS icons are PNGs of the stated size', async () => {
    for (const [file, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
      const img = await decodePng(`public/icons/${file}`);
      assert.equal(img.width, size, file);
      assert.equal(img.height, size, file);
    }
  });

  test('the ground around the keys is transparent', async () => {
    const img = await decodePng('public/icons/icon-512.png');
    assert.equal(alphaAt(img, 0, 0), 0, 'corner');
    assert.equal(alphaAt(img, 256, 60), 0, 'above the keys');
  });

  test('the keys are drawn inverted: the middle white key is black and the C sharp is white', async () => {
    const img = await decodePng('public/icons/icon-512.png');
    const middle = pixelAt(img, 256, 256);
    assert.equal(middle[3], 255);
    assert.ok(middle[0] < 64, `middle key should be dark, was ${middle}`);
    const sharp = pixelAt(img, 207, 150);
    assert.equal(sharp[3], 255);
    assert.ok(sharp[0] > 200, `C sharp should be light, was ${sharp}`);
  });

  test('the iOS icon has the same ground and keys as the manifest icons', async () => {
    const img = await decodePng('public/icons/apple-touch-icon.png');
    assert.equal(alphaAt(img, 0, 0), 0);
    const middle = pixelAt(img, 90, 90);
    assert.equal(middle[3], 255);
    assert.ok(middle[0] < 64, `middle key should be dark, was ${middle}`);
  });
});

// spec: INST#iOS
describe('page head', () => {
  test('links the manifest and the iOS icon, and registers the service worker', async () => {
    const html = await readFile('public/index.html', 'utf8');
    assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/);
    assert.match(html, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png">/);
    assert.match(html, /navigator\.serviceWorker\.register\('\/sw\.js'\)/);
  });
});

// spec: INST#offline-use
describe('service worker', () => {
  test('installing stores the app shell, so the first offline visit works', async () => {
    const w = await loadWorker();
    await install(w);
    const shell = w.stores.get('keypr');
    for (const path of ['/', '/logic.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']) {
      assert.ok(shell.has(ORIGIN + path), path);
    }
  });

  test('online, a load gets the newest copy from the network and stores it', async () => {
    const w = await loadWorker();
    const body = await respond(w, ORIGIN + '/logic.js');
    assert.equal(body, 'network ' + ORIGIN + '/logic.js');
    assert.ok(w.stores.get('keypr').has(ORIGIN + '/logic.js'));
  });

  test('offline, a load is answered from the stored copy', async () => {
    const w = await loadWorker();
    await install(w);
    w.net.online = false;
    assert.equal(await respond(w, ORIGIN + '/logic.js'), 'shell /logic.js');
  });

  test('offline, a file stored by an earlier online load is answered from the store', async () => {
    const w = await loadWorker();
    await respond(w, 'https://fonts.example.test/atkinson.woff2');
    w.net.online = false;
    assert.equal(await respond(w, 'https://fonts.example.test/atkinson.woff2'), 'network https://fonts.example.test/atkinson.woff2');
  });

  test('offline, a file never stored fails rather than being invented', async () => {
    const w = await loadWorker();
    w.net.online = false;
    await assert.rejects(respond(w, ORIGIN + '/never-seen.css'));
  });

  test('the page and every module it imports are stored together by the first online load', async () => {
    const html = await readFile('public/index.html', 'utf8');
    const imports = [...html.matchAll(/from '\.\/([^']+)'/g)].map(m => '/' + m[1]);
    assert.ok(imports.length > 0, 'the page imports a module');
    const w = await loadWorker();
    await respond(w, ORIGIN + '/');
    for (const path of ['/', ...imports]) assert.ok(w.stores.get('keypr').has(ORIGIN + path), path);
  });

  test('when the module cannot be fetched, the page is answered from the stored pair, not a newer page', async () => {
    const w = await loadWorker();
    await respond(w, ORIGIN + '/');
    w.net.tag = ' v2';
    w.net.failing.add(ORIGIN + '/logic.js');
    assert.equal(await respond(w, ORIGIN + '/'), 'network ' + ORIGIN + '/');
    assert.equal(await respond(w, ORIGIN + '/logic.js'), 'network ' + ORIGIN + '/logic.js');
  });

  test('when the whole pair arrives, the newer pair is answered and stored', async () => {
    const w = await loadWorker();
    await respond(w, ORIGIN + '/');
    w.net.tag = ' v2';
    assert.equal(await respond(w, ORIGIN + '/logic.js'), 'network ' + ORIGIN + '/logic.js v2');
    assert.equal(await respond(w, ORIGIN + '/'), 'network ' + ORIGIN + '/ v2');
    assert.equal(await (await w.stores.get('keypr').get(ORIGIN + '/')).text(), 'network ' + ORIGIN + '/ v2');
  });

  test('offline, the page and the module are answered from the same stored pair', async () => {
    const w = await loadWorker();
    await install(w);
    w.net.online = false;
    assert.equal(await respond(w, ORIGIN + '/'), 'shell /');
    assert.equal(await respond(w, ORIGIN + '/logic.js'), 'shell /logic.js');
  });

  test('a failed response is not stored over the copy that worked', async () => {
    const w = await loadWorker();
    await respond(w, ORIGIN + '/logic.js');
    w.net.status = 500;
    await respond(w, ORIGIN + '/logic.js');
    assert.equal(await (await w.stores.get('keypr').get(ORIGIN + '/logic.js')).text(), 'network ' + ORIGIN + '/logic.js');
  });

  test('API requests are never answered by the worker and never stored', async () => {
    const w = await loadWorker();
    const event = fetchEvent(w, ORIGIN + '/api/save/abc');
    assert.equal(event, undefined);
    assert.equal(w.stores.get('keypr')?.has(ORIGIN + '/api/save/abc') ?? false, false);
  });

  test('only GET requests are answered', async () => {
    const w = await loadWorker();
    assert.equal(fetchEvent(w, ORIGIN + '/logic.js', 'POST'), undefined);
  });
});

// Runs sw.js in an isolated context with fake caches and a switchable network.
async function loadWorker() {
  const listeners = {};
  const stores = new Map();
  // tag marks the deployment a network response comes from; failing names URLs whose fetch throws
  const net = {online: true, status: 200, tag: '', failing: new Set()};
  const self = {
    location: {origin: ORIGIN},
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => {},
    clients: {claim: async () => {}},
  };
  const caches = {
    open: async name => {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return {
        addAll: async urls => { for (const u of urls) map.set(new URL(u, ORIGIN).href, new Response('shell ' + u)); },
        put: async (req, res) => { map.set(req.url, res); },
        // as a real cache does, each match is a new response, so reading one does not use up the stored copy
        match: async req => map.get(req.url)?.clone(),
      };
    },
  };
  const fetch = async req => {
    if (!net.online || net.failing.has(req.url)) throw new TypeError('network unavailable');
    return new Response('network ' + req.url + net.tag, {status: net.status});
  };
  const context = vm.createContext({self, caches, fetch, Request, Response, URL, Promise});
  vm.runInContext(await readFile('public/sw.js', 'utf8'), context);
  return {listeners, stores, net};
}

async function install(w) {
  const waits = [];
  w.listeners.install({waitUntil: p => waits.push(p)});
  await Promise.all(waits);
}

// Sends a fetch event to the worker and returns the promise it responded with, or undefined when it did not respond.
function fetchEvent(w, url, method = 'GET') {
  let responded;
  w.listeners.fetch({request: new Request(url, {method}), respondWith: p => { responded = p; }});
  return responded;
}

// The body the worker answers a GET with, awaiting its response.
async function respond(w, url) {
  const p = fetchEvent(w, url);
  assert.ok(p, `worker should answer ${url}`);
  return (await p).text();
}

// A decoded 8-bit RGBA PNG: the width, the height and the unfiltered pixels.
async function decodePng(path) {
  const buf = await readFile(path);
  assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${path} is a PNG`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  assert.equal(buf[24], 8, 'bit depth 8');
  assert.equal(buf[25], 6, 'RGBA colour, so the ground can be transparent');
  const idat = [];
  for (let off = 8; off < buf.length;) {
    const len = buf.readUInt32BE(off);
    if (buf.toString('latin1', off + 4, off + 8) === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  return {width, height, pixels: unfilter(inflateSync(Buffer.concat(idat)), width, height, 4)};
}

function unfilter(raw, width, height, bpp) {
  const stride = width * bpp;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const src = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let predictor;
      switch (filter) {
        case 0: predictor = 0; break;
        case 1: predictor = a; break;
        case 2: predictor = b; break;
        case 3: predictor = (a + b) >> 1; break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
        default: throw new Error(`unknown PNG filter ${filter}`);
      }
      out[y * stride + x] = (src + predictor) & 255;
    }
  }
  return out;
}

const pixelAt = (img, x, y) => [...img.pixels.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)];
const alphaAt = (img, x, y) => pixelAt(img, x, y)[3];
