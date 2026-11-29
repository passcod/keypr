// The app's logic with no browser in it: notes and tracks, mastery, selection, guided progression and save merging.
// Every function takes the save `S` it works on, so the page and the tests share it.

export const LET = 'CDEFGAB', SEMI = [0, 2, 4, 5, 7, 9, 11];

export const parse = k => {
  const c = k[0], n = k.slice(2), l = n[0], a = n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0, o = +n.slice(a ? 2 : 1), li = LET.indexOf(l);
  return {c, l, a, o, li, m: 12 * (o + 1) + SEMI[li] + a, d: o * 7 + li, name: n};
};

// a note name as shown to the player, with ♯ and ♭
export const display = n => n.replace('#', '♯').replace(/b(\d)/, '♭$1');

// --- tracks
// spec: NOTE#natural-tracks
export const NAT = {
  t: ['C4', 'E4', 'G4', 'D4', 'F4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'B3', 'A3', 'A5', 'B5', 'C6', 'G3', 'F3'],
  b: ['C3', 'E3', 'G3', 'D3', 'F3', 'A3', 'B3', 'C4', 'B2', 'A2', 'G2', 'F2', 'E2', 'D2', 'C2', 'D4', 'E4'],
};
// spec: NOTE#accidental-tracks
export const accLadder = c => NAT[c].flatMap(n => {
  const l = n[0], o = n.slice(1), r = [];
  if (l !== 'E' && l !== 'B') r.push(l + '#' + o);
  if (l !== 'C' && l !== 'F') r.push(l + 'b' + o);
  return r;
});
export const TR = {
  t: {c: 't', lad: NAT.t, label: 'Treble'},
  b: {c: 'b', lad: NAT.b, label: 'Bass'},
  ta: {c: 't', lad: accLadder('t'), acc: 1, label: 'Treble sharps & flats'},
  ba: {c: 'b', lad: accLadder('b'), acc: 1, label: 'Bass sharps & flats'},
};
export const START_NOTES = 5, GL = [1, 2, 3, 4, 6];
// The treble naturals unlocked before bass joins, the naturals of a clef before its accidentals join, and the accidentals a group adds with them.
export const BASS_AT = 12, ACC_AT = 8, ACC_PER_GROUP = 3;
// The progress toward mastery at which the next waiting note may be introduced.
export const FIRST_LEVEL = .5;

// --- the save
// spec: PROG#shape
export const fresh = () => ({v: 1, saved: 0, trial: 0, epoch: 0, mode: 'guided', g: {len: 1, tgt: 3000, hist: []}, unl: {t: START_NOTES, b: 0, ta: 0, ba: 0}, st: {}, intro: {}, set: {clef: 't', len: '1', acc: '0', target: '3000', labels: 'c', oct: 'exact', err: 'restart', sound: '1', mic: '2'}});
export function adopt(d) {
  const f = fresh(), o = Object.assign(f, d, {set: Object.assign(f.set, d.set || {}), g: Object.assign(f.g, d.g || {}), unl: Object.assign(f.unl, d.unl || {})});
  o.unl.t = Math.max(o.unl.t, START_NOTES);
  return o;
}
// spec: PROG#reset
export function reset(S) {
  const o = fresh();
  o.set = S.set;
  o.epoch = S.epoch + 1;
  o.mode = S.mode;
  return o;
}

// --- practice settings
// guided mode picks the practice settings itself; custom mode uses the settings panel
// spec: MODE#guided-practice
export function eff(S) {
  if (S.mode === 'custom') return S.set;
  return {clef: S.unl.t >= BASS_AT ? 'tb' : 't', len: String(S.g.len), target: String(S.g.tgt), labels: 'c', oct: 'exact', sound: S.set.sound, mic: S.set.mic};
}
export const accOn = (S, c) => S.mode === 'custom' ? S.set.acc === '1' : S.unl[c] >= ACC_AT;
export const tgt = S => +eff(S).target;

// --- pool
export const avail = (S, t) => {
  const T = TR[t];
  if (!T.acc) return T.lad;
  const nat = new Set(NAT[T.c].slice(0, S.unl[T.c]));
  return T.lad.filter(n => nat.has(n[0] + n.slice(2)));
};
export const unlockedOf = (S, t) => avail(S, t).slice(0, S.unl[t]).map(n => TR[t].c + ':' + n);
export const active = S => {
  const cl = eff(S).clef === 'tb' ? ['t', 'b'] : [eff(S).clef];
  return cl.flatMap(c => accOn(S, c) ? [c, c + 'a'] : [c]);
};
// A note is introduced once it is picked for introduction, and a note with statistics is introduced too.
export const introduced = (S, k) => k in S.intro || !!S.st[k];
// spec: MAST#pool
export const pool = S => active(S).flatMap(t => unlockedOf(S, t)).filter(k => introduced(S, k));

// --- mastery
// spec: MAST#mastered
export const mastered = (S, k) => {
  const s = S.st[k];
  return !!s && s.n >= 5 && s.a >= .85 && s.t <= tgt(S);
};
// The product of three fractions, each at most 1: attempts over 5, first-try accuracy over .9, and target over time.
// spec: MAST#first-level-of-mastery
export const progress = (S, k) => {
  const s = S.st[k];
  if (!s) return 0;
  return Math.min(1, s.n / 5) * Math.min(1, s.a / .9) * Math.min(1, tgt(S) / Math.max(s.t, 1));
};

// An attempt that was not answered, such as one abandoned by a restart, is a failure with no time, and does not count down the note's introduction.
// spec: MAST#statistics
export function recordAttempt(S, k, ok, dt, answered = true) {
  const s = S.st[k] || (S.st[k] = {n: 0, c: 0, a: 0, t: 0, k: 0, last: 0});
  s.n++;
  if (ok) s.c++;
  s.a = s.n === 1 ? (ok ? 1 : 0) : s.a + .2 * ((ok ? 1 : 0) - s.a);
  if (ok) s.t = s.t ? s.t + .25 * (dt - s.t) : dt;
  s.k = ok && dt <= tgt(S) ? s.k + 1 : 0;
  s.last = S.trial++;
  if (answered && S.intro[k] > 0) S.intro[k]--;
}

// Opens the next group of the clef in use with the fewest unlocked naturals, the treble clef on a tie: its natural, and with it the
// clef's next accidentals once it has eight naturals. Returns whether a group opened.
// spec: MAST#unlocking
function openGroup(S) {
  const cl = eff(S).clef === 'tb' ? ['t', 'b'] : [eff(S).clef];
  const open = cl.filter(c => S.unl[c] < NAT[c].length);
  if (!open.length) return false;
  const c = open.reduce((best, x) => S.unl[x] < S.unl[best] ? x : best);
  S.unl[c]++;
  if (S.unl[c] >= ACC_AT) {
    const a = c + 'a';
    S.unl[a] += Math.max(0, Math.min(ACC_PER_GROUP, avail(S, a).length - S.unl[a]));
  }
  return true;
}

// Opens a group when every introduced note in use is mastered and none is waiting, then introduces one waiting note at random
// once every introduced note in use is at the first level of mastery. Returns what it introduced, as {track, note} entries.
// spec: MAST#introduction
export function unlockNext(S, rand = Math.random) {
  const inUse = () => active(S).flatMap(t => unlockedOf(S, t).map(k => ({t, k})));
  const waiting = () => inUse().filter(({k}) => !introduced(S, k));
  if (!waiting().length && inUse().every(({k}) => mastered(S, k))) openGroup(S);
  const w = waiting();
  if (w.length && inUse().filter(({k}) => introduced(S, k)).every(({k}) => progress(S, k) >= FIRST_LEVEL)) {
    const {t, k} = w[Math.floor(rand() * w.length)];
    S.intro[k] = 3;
    return [{track: t, note: k.slice(2)}];
  }
  return [];
}

// --- selection
// spec: MAST#selection
export function weight(S, k) {
  const s = S.st[k];
  if (!s) return 4;
  let w = .25 + (1 - s.a) * 4 + Math.max(0, Math.min(2, s.t / tgt(S) - 1)) * 1.5 + (s.n < 5 ? 1.5 : 0);
  const iv = 2 ** Math.min(s.k, 6), over = (S.trial - s.last) / iv;
  w += Math.min(over, 2) * .6;
  if (S.intro[k] > 0) w += 3;
  return w;
}
export function pick(S, list, avoid, rand = Math.random) {
  const fresh = avoid ? list.filter(k => parse(k).m % 12 !== parse(avoid).m % 12) : list;
  const c = fresh.length ? fresh : list;
  let tot = 0;
  const ws = c.map(k => (tot += weight(S, k), tot));
  const r = rand() * tot;
  return c[ws.findIndex(x => x >= r)] || c[0];
}

// The notes of a new card, or null where the pool is empty. `prev` is the last note of the previous card.
// spec: CARD#composition
export function compose(S, prev, rand = Math.random) {
  const P = pool(S);
  if (!P.length) return null;
  const first = pick(S, P, prev, rand), same = P.filter(k => k[0] === first[0]), items = [first];
  while (items.length < +eff(S).len) items.push(pick(S, same, items[items.length - 1], rand));
  return items;
}

// spec: CARD#answering
export function isCorrect(S, key, m) {
  const tm = parse(key).m;
  return eff(S).oct === 'any' ? ((m - tm) % 12 + 12) % 12 === 0 : m === tm;
}

// Whether a wrong key restarts the card, rather than the player keeping going on the current note.
// Guided practice restarts below card length 6, custom practice follows its setting, and a card of one note never restarts.
// spec: MODE#error-behaviour
export function restartsOnWrong(S, card) {
  if (card.items.length < 2) return false;
  return S.mode === 'custom' ? S.set.err !== 'keep' : S.g.len < 6;
}

// After a restart pause the card goes back to its first note, keeping its notes, its wrong-key counts and hints,
// and whether any wrong key was played on it, so that a replayed card is still not clean.
// spec: CARD#restart
export function replayCard(card, now) {
  card.paused = false;
  card.i = 0;
  card.err = [];
  card.ghost = null;
  card.t0 = now;
}

// --- guided progression
// Records a completed card and, once the last twelve were nearly all clean, moves the card length or target on.
// Returns a message for the player when it did, else null.
// spec: MODE#guided-practice
export function guidedProgress(S, clean) {
  const g = S.g;
  g.hist.push(clean ? 1 : 0);
  if (g.hist.length > 12) g.hist.shift();
  if (g.hist.length < 12 || g.hist.reduce((a, b) => a + b) < 11) return null;
  const i = GL.indexOf(g.len);
  let msg;
  if (i < GL.length - 1) {
    if (pool(S).length < 5 + i * 2) return null;
    g.len = GL[i + 1];
    msg = 'Cards now have ' + g.len + ' notes.';
  } else if (g.tgt > 1500 && pool(S).every(k => mastered(S, k))) {
    g.tgt -= 500;
    msg = 'Target time is now ' + g.tgt / 1000 + ' s.';
  } else return null;
  g.hist = [];
  return msg;
}

// --- merging two saves
// per note the entry with more attempts wins; a reset (higher epoch) beats everything older
// spec: SYNC#merging
export function merge(a, b) {
  if ((a.epoch || 0) !== (b.epoch || 0)) return adopt((a.epoch || 0) > (b.epoch || 0) ? a : b);
  const nw = (a.saved || 0) >= (b.saved || 0) ? a : b, o = adopt(nw);
  o.trial = Math.max(a.trial || 0, b.trial || 0);
  for (const k of Object.keys(Object.assign({}, a.unl, b.unl))) o.unl[k] = Math.max((a.unl || {})[k] || 0, (b.unl || {})[k] || 0);
  o.intro = {};
  for (const k of new Set([...Object.keys(a.intro || {}), ...Object.keys(b.intro || {})])) o.intro[k] = Math.max((a.intro || {})[k] || 0, (b.intro || {})[k] || 0);
  const st = {}, sa = a.st || {}, sb = b.st || {};
  for (const k of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
    const x = sa[k], y = sb[k];
    st[k] = !x ? y : !y ? x : x.n !== y.n ? (x.n > y.n ? x : y) : (x.last >= y.last ? x : y);
  }
  o.st = st;
  return o;
}
