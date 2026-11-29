import assert from 'node:assert/strict';
import {describe, test} from 'node:test';
import {adopt, fresh, merge} from '../public/logic.js';

const stat = (n, last, extra = {}) => ({n, c: n, a: 1, t: 1000, k: 1, last, ...extra});
const save = (o = {}) => adopt({v: 1, ...o});

describe('merging saves', () => {
  test('the save with the greater epoch is the result, whole', () => {
    const old = save({epoch: 0, saved: 9000, trial: 500, unl: {t: 12, b: 9, ta: 4, ba: 3}, st: {'t:C4': stat(50, 400)}, mode: 'custom'});
    const reset = save({epoch: 1, saved: 1000, trial: 2, st: {'t:E4': stat(1, 1)}});
    for (const [a, b] of [[old, reset], [reset, old]]) {
      const m = merge(a, b);
      assert.equal(m.epoch, 1);
      assert.deepEqual(m.st, {'t:E4': stat(1, 1)});
      assert.equal(m.trial, 2);
      assert.deepEqual(m.unl, {t: 5, b: 0, ta: 0, ba: 0});
      assert.equal(m.mode, 'guided');
    }
  });

  test('a missing epoch counts as 0', () => {
    const a = {v: 1, saved: 5, st: {'t:C4': stat(3, 1)}};
    const b = save({epoch: 1});
    assert.equal(merge(a, b).epoch, 1);
    assert.equal(merge(b, a).epoch, 1);
    assert.equal(merge(a, save({epoch: 0, st: {'t:E4': stat(1, 0)}})).epoch, 0);
    assert.deepEqual(Object.keys(merge(a, save({st: {'t:E4': stat(1, 0)}})).st).sort(), ['t:C4', 't:E4']);
  });

  test('mode, guided state and settings come from the save with the greater saved time', () => {
    const older = save({saved: 100, mode: 'guided', g: {len: 4, tgt: 1500, hist: [1, 1]}, set: {clef: 't', sound: '1'}});
    const newer = save({saved: 200, mode: 'custom', g: {len: 2, tgt: 2500, hist: [0]}, set: {clef: 'b', sound: '0'}});
    for (const [a, b] of [[older, newer], [newer, older]]) {
      const m = merge(a, b);
      assert.equal(m.mode, 'custom');
      assert.deepEqual(m.g, {len: 2, tgt: 2500, hist: [0]});
      assert.equal(m.set.clef, 'b');
      assert.equal(m.set.sound, '0');
      assert.equal(m.saved, 200);
    }
  });

  test('on equal saved times the first argument supplies them', () => {
    const a = save({saved: 100, mode: 'custom'}), b = save({saved: 100, mode: 'guided'});
    assert.equal(merge(a, b).mode, 'custom');
    assert.equal(merge(b, a).mode, 'guided');
  });

  test('a missing saved time counts as 0', () => {
    const a = {v: 1, mode: 'custom'}, b = save({saved: 1, mode: 'guided'});
    assert.equal(merge(a, b).mode, 'guided');
    assert.equal(merge(b, a).mode, 'guided');
  });

  test('the trial counter is the greater of the two', () => {
    assert.equal(merge(save({trial: 7}), save({trial: 40})).trial, 40);
    assert.equal(merge(save({trial: 40, saved: 9}), save({trial: 7})).trial, 40);
  });

  test('each unlocked count is the greater of the two, even from the older save', () => {
    const a = save({saved: 200, unl: {t: 6, b: 5, ta: 0, ba: 4}});
    const b = save({saved: 100, unl: {t: 9, b: 5, ta: 3, ba: 0}});
    for (const [x, y] of [[a, b], [b, a]]) assert.deepEqual(merge(x, y).unl, {t: 9, b: 5, ta: 3, ba: 4});
  });

  test('a track one save lacks is taken from the other', () => {
    const a = {v: 1, saved: 1, unl: {t: 6}}, b = {v: 1, saved: 0, unl: {t: 5, b: 8}};
    const m = merge(a, b);
    assert.equal(m.unl.t, 6);
    assert.equal(m.unl.b, 8);
    assert.equal(m.unl.ta, 0);
  });

  test('a note\'s statistics come from the save with more attempts', () => {
    const few = stat(3, 90, {a: 0.5}), many = stat(8, 10, {a: 0.9});
    for (const [x, y] of [[few, many], [many, few]]) {
      const m = merge(save({saved: x === few ? 200 : 100, st: {'t:C4': x}}), save({saved: x === few ? 100 : 200, st: {'t:C4': y}}));
      assert.deepEqual(m.st['t:C4'], many);
    }
  });

  test('with equal attempts the statistics with the greater last win', () => {
    const early = stat(5, 10, {a: 0.5}), late = stat(5, 30, {a: 0.9});
    for (const [x, y] of [[early, late], [late, early]]) assert.deepEqual(merge(save({st: {'t:C4': x}}), save({st: {'t:C4': y}})).st['t:C4'], late);
  });

  test('with equal attempts and last the first argument wins', () => {
    const a = stat(5, 10, {a: 0.5}), b = stat(5, 10, {a: 0.9});
    assert.deepEqual(merge(save({st: {'t:C4': a}}), save({st: {'t:C4': b}})).st['t:C4'], a);
  });

  test('notes known to only one save are all kept', () => {
    const m = merge(save({st: {'t:C4': stat(2, 1), 't:E4': stat(1, 0)}}), save({st: {'b:C3': stat(4, 3), 't:E4': stat(6, 5)}}));
    assert.deepEqual(Object.keys(m.st).sort(), ['b:C3', 't:C4', 't:E4']);
    assert.equal(m.st['t:E4'].n, 6);
    assert.equal(m.st['t:C4'].n, 2);
  });

  test('notes are merged one at a time, so each save can win different notes', () => {
    const a = save({st: {'t:C4': stat(9, 5), 't:E4': stat(1, 5)}});
    const b = save({st: {'t:C4': stat(2, 9), 't:E4': stat(7, 9)}});
    const m = merge(a, b);
    assert.equal(m.st['t:C4'].n, 9);
    assert.equal(m.st['t:E4'].n, 7);
  });

  test('merging a save with itself changes nothing', () => {
    const a = save({saved: 5, trial: 9, mode: 'custom', unl: {t: 7, b: 5, ta: 2, ba: 0}, st: {'t:C4': stat(4, 3)}, intro: {'t:G4': 2}});
    assert.deepEqual(merge(a, a), a);
  });

  test('the result does not depend on argument order where saved times differ', () => {
    const a = save({saved: 10, trial: 5, unl: {t: 8, b: 5, ta: 0, ba: 0}, st: {'t:C4': stat(4, 3), 't:E4': stat(2, 1)}});
    const b = save({saved: 20, trial: 9, unl: {t: 6, b: 7, ta: 2, ba: 0}, st: {'t:C4': stat(6, 8), 'b:C3': stat(1, 2)}});
    assert.deepEqual(merge(a, b), merge(b, a));
  });

  test('merging in a second round of a save that already holds the first changes nothing', () => {
    const a = save({saved: 10, st: {'t:C4': stat(4, 3)}});
    const b = save({saved: 20, st: {'t:C4': stat(6, 8)}});
    const m = merge(a, b);
    assert.deepEqual(merge(m, b), m);
    assert.deepEqual(merge(m, a), m);
  });

  test('neither input is changed', () => {
    const a = save({saved: 10, st: {'t:C4': stat(4, 3)}, unl: {t: 7, b: 5, ta: 0, ba: 0}});
    const b = save({saved: 20, st: {'t:C4': stat(6, 8), 'b:C3': stat(1, 0)}, unl: {t: 5, b: 9, ta: 0, ba: 0}});
    const ca = structuredClone(a), cb = structuredClone(b);
    merge(a, b);
    merge(b, a);
    assert.deepEqual(a, ca);
    assert.deepEqual(b, cb);
  });

  test('the result is a whole save with every member filled', () => {
    const m = merge({v: 1, st: {}}, {v: 1, st: {}});
    assert.deepEqual(m, {...fresh(), st: {}});
    assert.equal(m.v, 1);
  });

  test('a result differing from the device\'s own save is detectable by comparison', () => {
    const own = save({saved: 20, st: {'t:C4': stat(6, 8)}});
    const server = save({saved: 10, st: {'t:C4': stat(4, 3)}});
    assert.equal(JSON.stringify(merge(own, server)), JSON.stringify(own), 'nothing new from the server');
    const newer = save({saved: 10, st: {'t:C4': stat(4, 3), 't:E4': stat(2, 1)}});
    assert.notEqual(JSON.stringify(merge(own, newer)), JSON.stringify(own));
  });

  test('introduction showings are the greater of the two saves, for each note', () => {
    const a = save({saved: 5, intro: {'t:C4': 1, 't:E4': 3}});
    const b = save({saved: 9, intro: {'t:C4': 2, 't:G4': 3}});
    for (const [x, y] of [[a, b], [b, a]]) assert.deepEqual(merge(x, y).intro, {'t:C4': 2, 't:E4': 3, 't:G4': 3});
  });
});
