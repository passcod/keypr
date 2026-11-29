import assert from 'node:assert/strict';
import {describe, test} from 'node:test';
import {
  BASS_AT, NAT, TR, accLadder, active, adopt, avail, compose, display, eff, fresh, guidedProgress, isCorrect,
  mastered, parse, pick, pool, progress, recordAttempt, replayCard, reset, restartsOnWrong, tgt, unlockNext, unlockedOf, weight,
} from '../public/logic.js';

const near = (a, b, msg = '') => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b} ${msg}`);

// a generator with a fixed seed, so a sampled test cannot flake
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

const stat = (o = {}) => ({n: 10, c: 10, a: 1, t: 500, k: 3, last: 0, ...o});
// every unlocked note in use, introduced and mastered
const unlockedIn = S => active(S).flatMap(t => unlockedOf(S, t));
const introduceAll = S => { for (const k of unlockedIn(S)) S.intro[k] ??= 0; };
const masterAll = S => { introduceAll(S); for (const k of unlockedIn(S)) S.st[k] = stat(); };
const custom = (S, set = {}) => { S.mode = 'custom'; Object.assign(S.set, set); return S; };

describe('notes and tracks', () => {
  test('parse reads pitch and staff position from a note key', () => {
    assert.equal(parse('t:C4').m, 60);
    assert.equal(parse('t:A4').m, 69);
    assert.equal(parse('t:F#4').m, 66);
    assert.equal(parse('b:Bb2').m, 46);
    assert.equal(parse('b:C2').m, 36);
    assert.equal(parse('t:C4').d, 28);
    assert.equal(parse('t:D4').d - parse('t:C4').d, 1);
    assert.equal(parse('t:F#4').name, 'F#4');
  });

  test('a sharp and the flat of the neighbouring natural are one pitch', () => {
    assert.equal(parse('t:D#4').m, parse('t:Eb4').m);
  });

  test('display writes sharps and flats with their signs', () => {
    assert.equal(display('F#4'), 'F♯4');
    assert.equal(display('Bb2'), 'B♭2');
    assert.equal(display('B3'), 'B3');
  });

  test('the natural tracks hold their notes in order', () => {
    assert.deepEqual(NAT.t, 'C4 E4 G4 D4 F4 A4 B4 C5 D5 E5 F5 G5 B3 A3 A5 B5 C6 G3 F3'.split(' '));
    assert.deepEqual(NAT.b, 'C3 E3 G3 D3 F3 A3 B3 C4 B2 A2 G2 F2 E2 D2 C2 D4 E4'.split(' '));
    assert.equal(TR.t.lad, NAT.t);
  });

  test('an accidental track lists a sharp unless E or B, then a flat unless C or F, per natural in order', () => {
    assert.deepEqual(accLadder('t').slice(0, 9), ['C#4', 'Eb4', 'G#4', 'Gb4', 'D#4', 'Db4', 'F#4', 'A#4', 'Ab4']);
    for (const clef of ['t', 'b']) {
      const lad = accLadder(clef);
      for (const n of NAT[clef]) {
        const l = n[0], o = n.slice(1);
        assert.equal(lad.includes(l + '#' + o), l !== 'E' && l !== 'B', l + '#' + o);
        assert.equal(lad.includes(l + 'b' + o), l !== 'C' && l !== 'F', l + 'b' + o);
      }
    }
  });

  test('a fresh save has five treble naturals unlocked, and no bass or accidental notes', () => {
    assert.deepEqual(fresh().unl, {t: 5, b: 0, ta: 0, ba: 0});
  });

  test('an accidental track offers only notes whose natural is unlocked in the same clef', () => {
    const S = fresh();
    assert.deepEqual(avail(S, 'ta'), ['C#4', 'Eb4', 'G#4', 'Gb4', 'D#4', 'Db4', 'F#4']);
    S.unl.t = 8;
    assert.ok(avail(S, 'ta').includes('C#5'));
    assert.ok(!avail(S, 'ta').includes('E5'));
    assert.ok(!avail(S, 'ta').some(n => n.endsWith('3')), 'no note of a natural that is still locked');
    assert.deepEqual(avail(S, 'ba').filter(n => n.endsWith('2')), [], 'bass accidentals follow bass naturals, not treble');
  });

  test('unlockedOf gives note keys, naturals first in track order', () => {
    const S = fresh();
    assert.deepEqual(unlockedOf(S, 't'), ['t:C4', 't:E4', 't:G4', 't:D4', 't:F4']);
    S.unl.b = 5;
    assert.deepEqual(unlockedOf(S, 'b'), ['b:C3', 'b:E3', 'b:G3', 'b:D3', 'b:F3']);
  });

  test('adopt fills missing members and lifts the treble naturals to five notes', () => {
    const o = adopt({v: 1, unl: {t: 2}, g: {len: 3}, set: {clef: 'b'}, epoch: 4});
    assert.equal(o.unl.t, 5);
    assert.equal(o.unl.b, 0);
    assert.equal(o.unl.ta, 0);
    assert.equal(o.g.len, 3);
    assert.equal(o.g.tgt, 3000);
    assert.deepEqual(o.g.hist, []);
    assert.equal(o.set.clef, 'b');
    assert.equal(o.set.mic, '2');
    assert.equal(o.mode, 'guided');
    assert.equal(o.epoch, 4);
    assert.deepEqual(adopt({}), fresh());
  });

  test('adopt keeps unlocked counts above five', () => {
    assert.equal(adopt({unl: {t: 9}}).unl.t, 9);
  });
});

describe('practice modes', () => {
  test('guided practice uses treble until twelve treble notes are unlocked, then both clefs', () => {
    const S = fresh();
    assert.equal(eff(S).clef, 't');
    assert.deepEqual(active(S), ['t']);
    S.unl.t = 8;
    assert.equal(eff(S).clef, 't', 'eight treble notes are not yet enough for bass');
    S.unl.t = BASS_AT;
    assert.equal(eff(S).clef, 'tb');
    assert.deepEqual(active(S), ['t', 'ta', 'b']);
  });

  test('guided practice opens a clef\'s accidentals once eight of its naturals are unlocked', () => {
    const S = fresh();
    S.unl.t = BASS_AT;
    S.unl.b = 8;
    assert.deepEqual(active(S), ['t', 'ta', 'b', 'ba']);
  });

  test('guided practice takes length and target from the guided state and fixes the rest', () => {
    const S = fresh();
    S.g.len = 3;
    S.g.tgt = 2000;
    S.set.sound = '0';
    S.set.mic = '3';
    S.set.labels = 'all';
    S.set.oct = 'any';
    assert.deepEqual(eff(S), {clef: 't', len: '3', target: '2000', labels: 'c', oct: 'exact', sound: '0', mic: '3'});
    assert.equal(tgt(S), 2000);
  });

  test('custom practice uses the player\'s settings', () => {
    const S = custom(fresh(), {clef: 'b', len: '4', target: '1000', acc: '1', oct: 'any'});
    assert.equal(eff(S), S.set);
    assert.equal(tgt(S), 1000);
    assert.deepEqual(active(S), ['b', 'ba']);
    S.set.clef = 'tb';
    S.set.acc = '0';
    assert.deepEqual(active(S), ['t', 'b']);
  });

  test('the pool is the introduced notes of every track in use', () => {
    const S = fresh();
    assert.deepEqual(pool(S), [], 'nothing is introduced yet');
    introduceAll(S);
    assert.deepEqual(pool(S), unlockedOf(S, 't'));
    S.unl.t = 8;
    S.unl.ta = 3;
    S.unl.b = 5;
    S.mode = 'custom';
    S.set.clef = 'tb';
    S.set.acc = '1';
    assert.deepEqual(pool(S), unlockedOf(S, 't').slice(0, 5), 'waiting notes stay out of the pool');
    introduceAll(S);
    assert.deepEqual(pool(S), [...unlockedOf(S, 't'), ...unlockedOf(S, 'ta'), ...unlockedOf(S, 'b')]);
  });

  test('changing mode keeps statistics and unlocked notes', () => {
    const S = fresh();
    S.st['t:C4'] = stat();
    S.unl.t = 7;
    S.mode = 'custom';
    S.mode = 'guided';
    assert.equal(S.st['t:C4'].n, 10);
    assert.equal(S.unl.t, 7);
    assert.ok(mastered(S, 't:C4'));
  });
});

describe('answers', () => {
  test('an exact key is correct only for the same pitch', () => {
    const S = fresh();
    assert.ok(isCorrect(S, 't:C4', 60));
    assert.ok(!isCorrect(S, 't:C4', 72));
    assert.ok(!isCorrect(S, 't:C4', 61));
  });

  test('any octave accepts every octave of the pitch class and nothing else', () => {
    const S = custom(fresh(), {oct: 'any'});
    for (const m of [24, 48, 60, 72, 96]) assert.ok(isCorrect(S, 't:C4', m), String(m));
    for (const m of [59, 61, 71]) assert.ok(!isCorrect(S, 't:C4', m), String(m));
    assert.ok(isCorrect(S, 'b:C2', 84));
  });

  test('a sharp and its enharmonic flat are answered by the same key', () => {
    const S = fresh();
    assert.ok(isCorrect(S, 't:D#4', 63));
    assert.ok(isCorrect(S, 't:Eb4', 63));
  });
});

describe('statistics', () => {
  test('the first attempt sets accuracy to 1 on a first-try success and 0 otherwise', () => {
    const a = fresh(), b = fresh();
    recordAttempt(a, 't:C4', true, 1200);
    recordAttempt(b, 't:C4', false, 1200);
    assert.deepEqual(a.st['t:C4'], {n: 1, c: 1, a: 1, t: 1200, k: 1, last: 0});
    assert.deepEqual(b.st['t:C4'], {n: 1, c: 0, a: 0, t: 0, k: 0, last: 0});
  });

  test('every attempt raises the trial counter and stamps the note with its value before', () => {
    const S = fresh();
    recordAttempt(S, 't:C4', true, 500);
    recordAttempt(S, 't:E4', true, 500);
    recordAttempt(S, 't:C4', true, 500);
    assert.equal(S.trial, 3);
    assert.equal(S.st['t:C4'].last, 2);
    assert.equal(S.st['t:E4'].last, 1);
  });

  test('later attempts move accuracy towards 1 or 0 by a factor of 0.2', () => {
    const S = fresh();
    recordAttempt(S, 't:C4', false, 900);
    recordAttempt(S, 't:C4', true, 900);
    near(S.st['t:C4'].a, 0.2);
    recordAttempt(S, 't:C4', true, 900);
    near(S.st['t:C4'].a, 0.2 + 0.2 * 0.8);
    recordAttempt(S, 't:C4', false, 900);
    near(S.st['t:C4'].a, (0.2 + 0.2 * 0.8) * 0.8);
  });

  test('time is set by the first first-try success and then moves towards each new one by 0.25', () => {
    const S = fresh();
    recordAttempt(S, 't:C4', false, 5000);
    assert.equal(S.st['t:C4'].t, 0, 'a miss does not set the time');
    recordAttempt(S, 't:C4', true, 2000);
    assert.equal(S.st['t:C4'].t, 2000);
    recordAttempt(S, 't:C4', true, 1000);
    near(S.st['t:C4'].t, 2000 + 0.25 * (1000 - 2000));
    recordAttempt(S, 't:C4', false, 9000);
    near(S.st['t:C4'].t, 1750, 'a miss leaves it');
  });

  test('the streak counts first-try successes within the target and any other attempt resets it', () => {
    const S = fresh();
    recordAttempt(S, 't:C4', true, 1000);
    recordAttempt(S, 't:C4', true, 3000);
    assert.equal(S.st['t:C4'].k, 2, 'exactly at the target counts');
    recordAttempt(S, 't:C4', true, 3001);
    assert.equal(S.st['t:C4'].k, 0, 'slow');
    recordAttempt(S, 't:C4', true, 100);
    recordAttempt(S, 't:C4', false, 100);
    assert.equal(S.st['t:C4'].k, 0, 'wrong key first');
  });

  test('the streak is measured against the current mode\'s target', () => {
    const S = custom(fresh(), {target: '1000'});
    recordAttempt(S, 't:C4', true, 1500);
    assert.equal(S.st['t:C4'].k, 0);
    recordAttempt(S, 't:C4', true, 900);
    assert.equal(S.st['t:C4'].k, 1);
  });

  test('every attempt counts as one, and c counts only first-try successes', () => {
    const S = fresh();
    for (const ok of [true, false, true, false, false]) recordAttempt(S, 't:C4', ok, 800);
    assert.equal(S.st['t:C4'].n, 5);
    assert.equal(S.st['t:C4'].c, 2);
  });

  test('an attempt counts down the note\'s introduction showings, to zero', () => {
    const S = fresh();
    S.intro['t:C4'] = 2;
    recordAttempt(S, 't:C4', true, 500);
    assert.equal(S.intro['t:C4'], 1);
    recordAttempt(S, 't:C4', true, 500);
    recordAttempt(S, 't:C4', true, 500);
    assert.equal(S.intro['t:C4'], 0);
    recordAttempt(S, 't:E4', true, 500);
    assert.equal(S.intro['t:E4'], undefined);
  });
});

describe('mastery', () => {
  const S0 = () => { const S = fresh(); S.st['t:C4'] = stat({n: 5, a: 0.85, t: 3000}); return S; };

  test('a note is mastered at 5 attempts, 0.85 accuracy and the target time', () => {
    assert.ok(mastered(S0(), 't:C4'));
  });

  test('a note with fewer than 5 attempts is not mastered', () => {
    const S = S0();
    S.st['t:C4'].n = 4;
    assert.ok(!mastered(S, 't:C4'));
  });

  test('a note below 0.85 accuracy is not mastered', () => {
    const S = S0();
    S.st['t:C4'].a = 0.8499;
    assert.ok(!mastered(S, 't:C4'));
  });

  test('a note slower than the target is not mastered', () => {
    const S = S0();
    S.st['t:C4'].t = 3001;
    assert.ok(!mastered(S, 't:C4'));
  });

  test('a note with no statistics is not mastered', () => {
    assert.ok(!mastered(fresh(), 't:C4'));
  });

  test('mastery follows the practice mode\'s target', () => {
    const S = custom(S0(), {target: '2000'});
    assert.ok(!mastered(S, 't:C4'));
    S.set.target = '3000';
    assert.ok(mastered(S, 't:C4'));
    S.mode = 'guided';
    S.g.tgt = 2500;
    assert.ok(!mastered(S, 't:C4'));
  });
});

describe('unlocking', () => {
  const first = () => 0, last = () => 0.999;
  // a note at a given first-try accuracy with enough attempts for that accuracy to be the limit on its progress
  const at = (S, k, a) => { S.st[k] = stat({n: 5, a}); };

  test('a fresh save introduces one of its five treble naturals, picked at random', () => {
    const S = fresh();
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'C4'}]);
    assert.equal(S.intro['t:C4'], 3);
    assert.deepEqual(pool(S), ['t:C4']);
    assert.deepEqual(unlockNext(fresh(), last), [{track: 't', note: 'F4'}]);
  });

  test('the next waiting note is introduced once the introduced notes reach the first level', () => {
    const S = fresh();
    unlockNext(S, first);
    at(S, 't:C4', .4);
    assert.deepEqual(unlockNext(S, first), [], 'progress is 0.44, below one half');
    at(S, 't:C4', .46);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'E4'}]);
  });

  test('at most one note is introduced per attempt', () => {
    const S = fresh();
    unlockNext(S, first);
    at(S, 't:C4', .46);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'E4'}]);
    assert.deepEqual(unlockNext(S, first), [], 'E4 has no progress yet');
    assert.equal(S.unl.t, 5, 'no group opens while notes wait');
  });

  test('a group opens once every introduced note is mastered and none is waiting', () => {
    const S = fresh();
    masterAll(S);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'A4'}]);
    assert.equal(S.unl.t, 6);
    assert.equal(S.intro['t:A4'], 3);
  });

  test('no group opens while an introduced note is not yet mastered', () => {
    const S = fresh();
    masterAll(S);
    S.st['t:G4'] = stat({a: .8});
    assert.deepEqual(unlockNext(S, first), []);
    assert.equal(S.unl.t, 5);
    assert.equal(Object.keys(S.intro).length, 5, 'nothing new is introduced');
  });

  test('a clef not in use opens no group', () => {
    const S = fresh();
    S.unl.b = 5;
    masterAll(S);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'A4'}]);
    assert.equal(S.unl.b, 5);
  });

  test('the clef with fewer unlocked naturals opens next, and treble wins a tie', () => {
    const S = custom(fresh(), {clef: 'tb'});
    S.unl.b = 5;
    masterAll(S);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'A4'}]);
    assert.equal(S.unl.t, 6);
    S.st['t:A4'] = stat();
    assert.deepEqual(unlockNext(S, first), [{track: 'b', note: 'A3'}], 'bass is now the clef behind');
    assert.equal(S.unl.b, 6);
  });

  test('a group\'s accidentals join with the natural that gives a clef eight, three at a time', () => {
    const S = fresh();
    S.unl.t = 7;
    masterAll(S);
    assert.deepEqual(unlockNext(S, first), [{track: 't', note: 'C5'}]);
    assert.equal(S.unl.t, 8);
    assert.equal(S.unl.ta, 3);
    assert.deepEqual(unlockedOf(S, 'ta'), ['t:C#4', 't:Eb4', 't:G#4']);
  });

  test('a track whose notes are all unlocked opens no more', () => {
    const S = custom(fresh(), {clef: 't', acc: '0'});
    S.unl.t = NAT.t.length;
    masterAll(S);
    assert.deepEqual(unlockNext(S), []);
    assert.equal(S.unl.t, NAT.t.length);
  });

  test('an introduced note is favoured for its first showings and then not', () => {
    const S = fresh();
    masterAll(S);
    unlockNext(S);
    const k = 't:A4';
    assert.equal(weight(S, k), 4, 'no statistics yet');
    S.st[k] = stat({n: 6, k: 6, last: S.trial});
    S.intro[k] = 1;
    const with3 = weight(S, k);
    S.intro[k] = 0;
    near(with3 - weight(S, k), 3);
  });

  test('progress toward mastery is the product of attempts, accuracy and target over time, each at most one', () => {
    const S = fresh();
    assert.equal(progress(S, 't:C4'), 0, 'no statistics');
    S.st['t:C4'] = stat({n: 5, a: .45, t: 6000});
    near(progress(S, 't:C4'), .25);
    S.st['t:C4'] = stat({n: 10, a: 1, t: 1000});
    near(progress(S, 't:C4'), 1);
  });
});

describe('selection weights', () => {
  const S1 = (s, o = {}) => { const S = fresh(); S.trial = 100; S.st['t:C4'] = {n: 10, c: 10, a: 1, t: 3000, k: 6, last: 100, ...s}; Object.assign(S, o); return S; };

  test('a note with no statistics has weight 4', () => {
    assert.equal(weight(fresh(), 't:C4'), 4);
  });

  test('a settled, fast, accurate, recent note has the baseline weight', () => {
    near(weight(S1({}), 't:C4'), 0.25);
  });

  test('inaccuracy adds 4 × (1 − a)', () => {
    near(weight(S1({a: 0.5}), 't:C4'), 0.25 + 2);
    near(weight(S1({a: 0}), 't:C4'), 0.25 + 4);
  });

  test('slowness adds 1.5 × t/target − 1.5, limited to between 0 and 3', () => {
    near(weight(S1({t: 1000}), 't:C4'), 0.25, 'faster than the target adds nothing');
    near(weight(S1({t: 4500}), 't:C4'), 0.25 + 0.75);
    near(weight(S1({t: 6000}), 't:C4'), 0.25 + 1.5);
    near(weight(S1({t: 30000}), 't:C4'), 0.25 + 3);
  });

  test('slowness is relative to the practice mode\'s target', () => {
    near(weight(custom(S1({t: 1500}), {target: '1000'}), 't:C4'), 0.25 + 0.75);
  });

  test('fewer than 5 attempts adds 1.5', () => {
    near(weight(S1({n: 4}), 't:C4'), 0.25 + 1.5);
    near(weight(S1({n: 5}), 't:C4'), 0.25);
  });

  test('overdue adds 0.6 per trial since last answered, shrinking with the streak and capped at 1.2', () => {
    near(weight(S1({k: 0, last: 99}), 't:C4'), 0.25 + 0.6);
    near(weight(S1({k: 1, last: 98}), 't:C4'), 0.25 + 0.6, 'two trials at streak 1 is one interval');
    near(weight(S1({k: 0, last: 90}), 't:C4'), 0.25 + 1.2);
    near(weight(S1({k: 6, last: 100 - 64}), 't:C4'), 0.25 + 0.6);
    near(weight(S1({k: 20, last: 100 - 64}), 't:C4'), 0.25 + 0.6, 'the streak counts only to 6');
    near(weight(S1({k: 3, last: 0}), 't:C4'), 0.25 + 1.2);
  });

  test('a note with introduction showings left adds 3', () => {
    const S = S1({});
    S.intro['t:C4'] = 3;
    near(weight(S, 't:C4'), 0.25 + 3);
  });

  test('the terms add up', () => {
    const S = S1({n: 2, a: 0.5, t: 4500, k: 0, last: 99});
    S.intro['t:C4'] = 1;
    near(weight(S, 't:C4'), 0.25 + 2 + 0.75 + 1.5 + 0.6 + 3);
  });
});

describe('selection', () => {
  const pickMany = (S, list, n, avoid, seed = 1) => {
    const rand = seeded(seed), counts = {};
    for (let i = 0; i < n; i++) { const k = pick(S, list, avoid, rand); counts[k] = (counts[k] || 0) + 1; }
    return counts;
  };

  test('a pick lands on the note whose share of the total weight contains the draw', () => {
    const S = fresh();
    S.trial = 10;
    S.st['t:E4'] = stat({last: 10, k: 6});
    const list = ['t:C4', 't:E4'];
    assert.equal(weight(S, 't:C4'), 4);
    assert.equal(weight(S, 't:E4'), 0.25);
    assert.equal(pick(S, list, null, () => 0), 't:C4');
    assert.equal(pick(S, list, null, () => 4 / 4.25 - 0.001), 't:C4');
    assert.equal(pick(S, list, null, () => 4 / 4.25 + 0.001), 't:E4');
    assert.equal(pick(S, list, null, () => 0.999999), 't:E4');
  });

  test('notes are chosen in proportion to their weights', () => {
    const S = fresh();
    S.trial = 10;
    S.st['t:E4'] = stat({last: 10, k: 6, a: 0.5});
    S.st['t:G4'] = stat({last: 10, k: 6});
    const counts = pickMany(S, ['t:C4', 't:E4', 't:G4'], 20000);
    const tot = 4 + 2.25 + 0.25;
    for (const [k, w] of [['t:C4', 4], ['t:E4', 2.25], ['t:G4', 0.25]]) assert.ok(Math.abs(counts[k] / 20000 - w / tot) < 0.015, `${k}: ${counts[k] / 20000} vs ${w / tot}`);
  });

  test('a weak note comes up more often than a mastered one', () => {
    const S = fresh();
    S.trial = 50;
    S.st['t:C4'] = stat({last: 50, k: 6});
    S.st['t:E4'] = stat({a: 0.3, t: 6000, n: 3, last: 50, k: 0});
    const counts = pickMany(S, ['t:C4', 't:E4'], 5000);
    assert.ok(counts['t:E4'] > counts['t:C4'] * 5);
  });

  test('the note to avoid is never chosen where there is another', () => {
    const S = fresh();
    introduceAll(S);
    const counts = pickMany(S, pool(S), 3000, 't:G4');
    assert.equal(counts['t:G4'], undefined);
    assert.equal(Object.keys(counts).length, 4);
  });

  test('a pool of one note repeats it', () => {
    assert.equal(pick(fresh(), ['t:C4'], 't:C4'), 't:C4');
  });

  test('a pick avoids the pitch class of the note it avoids, in any octave', () => {
    const S = fresh();
    const rand = seeded(9);
    const list = ['t:C4', 't:C5', 't:D4'];
    for (let i = 0; i < 300; i++) assert.equal(pick(S, list, 't:C4', rand), 't:D4');
    const two = ['t:C4', 't:C5'];
    assert.ok(two.includes(pick(S, two, 't:C4', rand)), 'a pool with only that pitch class still picks from it');
  });

  test('every note in a pool is reachable', () => {
    const S = fresh();
    introduceAll(S);
    const counts = pickMany(S, pool(S), 2000);
    assert.equal(Object.keys(counts).length, 5);
  });
});

describe('cards', () => {
  test('a card holds as many notes as the practice mode\'s card length', () => {
    for (const len of [1, 2, 3, 4, 6]) {
      const c = custom(fresh(), {len: String(len)});
      introduceAll(c);
      assert.equal(compose(c, null, seeded(len)).length, len);
    }
    const S = fresh();
    introduceAll(S);
    S.g.len = 4;
    assert.equal(compose(S, null).length, 4);
  });

  test('every note comes from the pool and shares the first note\'s clef', () => {
    const S = custom(fresh(), {clef: 'tb', len: '6'});
    S.unl.t = S.unl.b = 8;
    introduceAll(S);
    const P = new Set(pool(S));
    const rand = seeded(7);
    const clefs = new Set();
    for (let i = 0; i < 300; i++) {
      const items = compose(S, null, rand);
      assert.ok(items.every(k => P.has(k)));
      assert.ok(items.every(k => k[0] === items[0][0]));
      clefs.add(items[0][0]);
    }
    assert.equal(clefs.size, 2, 'both clefs come up as first notes');
  });

  test('no note follows one of its pitch class on a card, octaves included', () => {
    const S = custom(fresh(), {len: '6', clef: 't'});
    S.unl.t = 8;
    introduceAll(S);
    const rand = seeded(3);
    const pc = k => parse(k).m % 12;
    for (let i = 0; i < 300; i++) {
      const items = compose(S, null, rand);
      for (let j = 1; j < items.length; j++) assert.notEqual(pc(items[j]), pc(items[j - 1]));
    }
  });

  test('the first note differs in pitch class from the previous card\'s last note where the pool offers another', () => {
    const S = fresh();
    S.unl.t = 8;
    introduceAll(S);
    const rand = seeded(11);
    for (let i = 0; i < 300; i++) assert.notEqual(parse(compose(S, 't:C5', rand)[0]).m % 12, 0);
  });

  test('a one-note pool can only repeat', () => {
    const S = fresh();
    S.unl.t = 1;
    introduceAll(S);
    assert.deepEqual(compose(S, 't:C4'), ['t:C4']);
    const c = custom(fresh(), {len: '3'});
    c.unl.t = 1;
    introduceAll(c);
    assert.deepEqual(compose(c, null), ['t:C4', 't:C4', 't:C4']);
  });

  test('an empty pool makes no card', () => {
    const S = fresh();
    S.unl.t = 0;
    assert.equal(compose(S, null), null);
  });

  test('accidentals join the pool in guided practice once eight naturals are unlocked', () => {
    const S = fresh();
    S.unl.t = 8;
    S.unl.ta = 2;
    introduceAll(S);
    const seen = new Set();
    const rand = seeded(5);
    for (let i = 0; i < 500; i++) for (const k of compose(S, null, rand)) seen.add(k);
    assert.ok(seen.has('t:C#4') && seen.has('t:Eb4'));
  });
});

describe('guided progression', () => {
  const finish = (S, results) => results.map(clean => guidedProgress(S, clean));
  const clean = n => Array(n).fill(true);

  test('nothing changes before twelve cards are recorded', () => {
    const S = fresh();
    assert.deepEqual(finish(S, clean(11)), Array(11).fill(null));
    assert.equal(S.g.len, 1);
    assert.equal(S.g.hist.length, 11);
  });

  test('twelve clean cards lengthen the cards and clear the records', () => {
    const S = fresh();
    introduceAll(S);
    const out = finish(S, clean(12));
    assert.equal(out[11], 'Cards now have 2 notes.');
    assert.equal(S.g.len, 2);
    assert.deepEqual(S.g.hist, []);
  });

  test('eleven clean cards in twelve are enough, ten are not', () => {
    const a = fresh();
    introduceAll(a);
    finish(a, [false, ...clean(11)]);
    assert.equal(a.g.len, 2);
    const b = fresh();
    introduceAll(b);
    finish(b, [false, false, ...clean(10)]);
    assert.equal(b.g.len, 1);
    assert.equal(b.g.hist.length, 12, 'the records are kept');
  });

  test('only the last twelve records count', () => {
    const S = fresh();
    introduceAll(S);
    finish(S, [false, false, false, ...clean(9)]);
    assert.equal(S.g.hist.length, 12);
    assert.equal(S.g.len, 1);
    assert.equal(guidedProgress(S, true), null, 'two misses still in the last twelve');
    assert.equal(guidedProgress(S, true), 'Cards now have 2 notes.', 'one miss left in the last twelve');
  });

  test('records never exceed twelve', () => {
    const S = fresh();
    finish(S, Array(30).fill(false));
    assert.equal(S.g.hist.length, 12);
  });

  test('the length steps through 1, 2, 3, 4, 6', () => {
    const S = custom(fresh(), {clef: 't', acc: '0'});
    S.unl.t = 19;
    introduceAll(S);
    const seen = [S.g.len];
    for (let i = 0; i < 4; i++) { finish(S, clean(12)); seen.push(S.g.len); }
    assert.deepEqual(seen, [1, 2, 3, 4, 6]);
  });

  test('the length waits for a pool of 5 + 2 × i notes, and keeps the records meanwhile', () => {
    const S = fresh();
    S.g.len = 2;
    introduceAll(S);
    assert.equal(pool(S).length, 5);
    assert.deepEqual(finish(S, clean(12)).filter(Boolean), [], 'a pool of five is short of seven');
    assert.equal(S.g.len, 2);
    assert.equal(S.g.hist.length, 12);
    S.unl.t = 7;
    introduceAll(S);
    assert.equal(guidedProgress(S, true), 'Cards now have 3 notes.');
  });

  test('each step needs its own pool size', () => {
    for (const [len, need] of [[1, 5], [2, 7], [3, 9], [4, 11]]) {
      const short = custom(fresh(), {clef: 't', acc: '0'});
      short.g.len = len;
      short.unl.t = need - 1;
      introduceAll(short);
      assert.equal(pool(short).length, need - 1);
      assert.deepEqual(finish(short, clean(12)).filter(Boolean), [], `length ${len} with ${need - 1} notes`);
      const enough = custom(fresh(), {clef: 't', acc: '0'});
      enough.g.len = len;
      enough.unl.t = need;
      introduceAll(enough);
      assert.equal(finish(enough, clean(12)).filter(Boolean).length, 1, `length ${len} with ${need} notes`);
    }
  });

  test('at length 6 the target shortens by 500 ms once every pooled note is mastered', () => {
    const S = fresh();
    S.g.len = 6;
    masterAll(S);
    const out = finish(S, clean(12));
    assert.equal(out[11], 'Target time is now 2.5 s.');
    assert.equal(S.g.tgt, 2500);
    assert.deepEqual(S.g.hist, []);
  });

  test('the target stops at 1.5 s', () => {
    const S = fresh();
    S.g.len = 6;
    S.g.tgt = 2000;
    masterAll(S);
    assert.equal(finish(S, clean(12))[11], 'Target time is now 1.5 s.');
    assert.equal(S.g.tgt, 1500);
    masterAll(S);
    assert.deepEqual(finish(S, clean(12)).filter(Boolean), []);
    assert.equal(S.g.tgt, 1500);
  });

  test('the target waits while any pooled note is unmastered, and keeps the records', () => {
    const S = fresh();
    S.g.len = 6;
    masterAll(S);
    S.st['t:C4'].a = 0.5;
    assert.deepEqual(finish(S, clean(12)).filter(Boolean), []);
    assert.equal(S.g.tgt, 3000);
    assert.equal(S.g.hist.length, 12);
  });

  test('mastery for the target step is judged against the current target', () => {
    const S = fresh();
    S.g.len = 6;
    S.g.tgt = 2500;
    masterAll(S);
    for (const k of pool(S)) S.st[k].t = 2600;
    assert.deepEqual(finish(S, clean(12)).filter(Boolean), []);
  });
});

describe('error behaviour', () => {
  const card = n => ({items: Array(n).fill('t:C4')});

  test('guided practice restarts below card length 6 and keeps going at 6', () => {
    const S = fresh();
    const at = len => { S.g.len = len; return restartsOnWrong(S, card(len)); };
    assert.deepEqual([1, 2, 3, 4, 6].map(at), [false, true, true, true, false]);
  });

  test('a card of one note keeps going in both modes', () => {
    const S = fresh();
    assert.equal(restartsOnWrong(S, card(1)), false);
    assert.equal(restartsOnWrong(custom(S), card(1)), false);
  });

  test('custom practice restarts unless the player chose to keep going', () => {
    const S = custom(fresh());
    S.set.len = '3';
    assert.equal(restartsOnWrong(S, card(3)), true);
    S.set.err = 'keep';
    assert.equal(restartsOnWrong(S, card(3)), false);
  });

  test('a save with no error setting restarts the card', () => {
    const S = adopt({mode: 'custom', set: {clef: 't'}});
    assert.equal(S.set.err, 'restart');
    assert.equal(restartsOnWrong(S, card(3)), true);
  });

  test('a replay returns to the first note and keeps the notes, miss counts and whether the card was wrong', () => {
    const c = {items: ['t:C4', 't:E4', 't:G4'], i: 2, err: [false, false, true], miss: [0, 0, 2], hint: [false, false, true], ghost: {i: 2, m: 67}, wrong: true, paused: true};
    replayCard(c, 500);
    assert.equal(c.paused, false);
    assert.equal(c.i, 0);
    assert.deepEqual(c.err, []);
    assert.equal(c.ghost, null);
    assert.equal(c.t0, 500);
    assert.deepEqual(c.items, ['t:C4', 't:E4', 't:G4']);
    assert.deepEqual(c.miss, [0, 0, 2]);
    assert.deepEqual(c.hint, [false, false, true]);
    assert.equal(c.wrong, true);
  });

  test('an unanswered attempt is a failure with no time and leaves the introduction alone', () => {
    const S = fresh();
    S.st['t:C4'] = {n: 5, c: 5, a: 1, t: 800, k: 4, last: 0};
    S.intro['t:C4'] = 3;
    recordAttempt(S, 't:C4', false, 0, false);
    const s = S.st['t:C4'];
    assert.equal(s.n, 6);
    assert.equal(s.c, 5);
    near(s.a, .8);
    assert.equal(s.t, 800);
    assert.equal(s.k, 0);
    assert.equal(S.intro['t:C4'], 3);
  });
});

describe('reset', () => {
  test('a reset clears progress, keeps mode and settings, and raises the epoch', () => {
    const S = fresh();
    S.mode = 'custom';
    S.set.clef = 'b';
    S.set.sound = '0';
    S.epoch = 2;
    S.trial = 40;
    S.unl = {t: 9, b: 7, ta: 3, ba: 2};
    S.st['t:C4'] = stat();
    S.intro['t:C4'] = 2;
    S.g = {len: 4, tgt: 1500, hist: [1, 0]};
    const o = reset(S);
    assert.equal(o.epoch, 3);
    assert.equal(o.mode, 'custom');
    assert.equal(o.set.clef, 'b');
    assert.equal(o.set.sound, '0');
    assert.equal(o.trial, 0);
    assert.deepEqual(o.st, {});
    assert.deepEqual(o.intro, {});
    assert.deepEqual(o.g, {len: 1, tgt: 3000, hist: []});
    assert.deepEqual(o.unl, {t: 5, b: 0, ta: 0, ba: 0});
  });

  test('a reset leaves every note waiting to be introduced, with accidentals on', () => {
    const o = reset(custom(fresh(), {acc: '1'}));
    assert.equal(o.unl.ta, 0);
    assert.deepEqual(pool(o), []);
  });
});
