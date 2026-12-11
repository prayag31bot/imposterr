import assert from 'node:assert/strict';
import { CATS, DEFAULT } from './src/data.ts';
import * as E from './src/game/engine.ts';

let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const mk = (players, o = {}) => ({ ...DEFAULT, players: Array.from({ length: players }, (_, i) => 'Player ' + (i + 1)), ...o });
const freq = (arr, size) => { const f = Array(size).fill(0); arr.forEach((i) => f[i]++); return f; };

// Compare the answer portion so adding a hint cannot hide a duplicate.
const wordKey = (entry) => entry.split('|')[0].normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '');
ok('category database has unique IDs, valid metadata, and no duplicate words per pack', () => {
  assert.equal(CATS.length, 44);
  assert.equal(new Set(CATS.map((c) => c.id)).size, CATS.length);
  for (const c of CATS) {
    assert.ok(c.id && c.name && c.emoji, 'missing category metadata');
    assert.ok(c.words.length > 0, `empty pack: ${c.id}`);
    const keys = c.words.map(wordKey);
    assert.ok(keys.every(Boolean), `empty word: ${c.id}`);
    assert.equal(new Set(keys).size, keys.length, `duplicate word: ${c.id}`);
  }
  assert.ok(DEFAULT.cats.every((id) => CATS.some((c) => c.id === id && !c.premium)));
  assert.equal(CATS.find((c) => c.id === 'adults').premium, true);
  assert.ok(!DEFAULT.cats.includes('adults'));
});
ok('every imported pack can generate a round from its own words', () => {
  for (const c of CATS) {
    const r = E.newRound(mk(5, { cats: [c.id] }), true);
    assert.equal(r.category, c.name);
    assert.ok(c.words.some((entry) => entry.split('|')[0] === r.word));
    assert.ok(r.hint.length > 0, `missing round hint: ${c.id}`);
    assert.ok(c.words.includes(r.word + '|' + r.hint), `mismatched word and hint: ${c.id}`);
  }
});

for (const [players, imposters, premium] of [[3, 1, false], [5, 1, false], [5, 2, false], [12, 2, false], [12, 5, true], [20, 5, true], [3, 5, true], [4, 3, false]]) {
  ok(`round valid: ${players} players, ${imposters} imposters requested, premium=${premium}`, () => {
    const s = mk(players, { imposters, cats: CATS.map((c) => c.id) });
    const max = E.maxImposters(players, premium); let last;
    for (let t = 0; t < 3000; t++) {
      const r = E.newRound(s, premium, last); last = r.word;
      assert.equal(r.imposters.length, Math.min(imposters, max));
      assert.equal(new Set(r.imposters).size, r.imposters.length, 'duplicate imposter');
      assert.ok(r.imposters.every((i) => Number.isInteger(i) && i >= 0 && i < players));
      assert.ok(r.imposters.length < players / 2 + 0.01, 'imposters must stay a minority');
      assert.ok(r.starter >= 0 && r.starter < players);
    }
  });
}
ok('imposter position is uniform (not predictable from seat order)', () => {
  for (const [p, k] of [[5, 1], [10, 3]]) {
    const hits = []; const T = 30000;
    for (let t = 0; t < T; t++) hits.push(...E.pickImposters(p, k));
    freq(hits, p).forEach((c) => assert.ok(Math.abs(c / T - k / p) < 0.02, `${p}p/${k}: ${c / T}`));
  }
});
ok('starting player is uniform', () => {
  const st = []; for (let t = 0; t < 20000; t++) st.push(E.newRound(mk(5), false).starter);
  freq(st, 5).forEach((c) => assert.ok(Math.abs(c / 20000 - 0.2) < 0.02));
});
ok('random imposter count covers 1..max and never exceeds it', () => {
  const s = mk(12, { randomImposters: true }); const seen = new Set();
  for (let t = 0; t < 2000; t++) seen.add(E.newRound(s, true).imposters.length);
  assert.deepEqual([...seen].sort(), ['1', '2', '3', '4', '5'].map(Number).sort());
  for (let t = 0; t < 500; t++) assert.ok(E.newRound(mk(5, { randomImposters: true }), false).imposters.length <= 2);
});
ok('new word never repeats the previous one', () => {
  let last; for (let t = 0; t < 5000; t++) { const r = E.newRound(mk(5, { cats: ['animals'] }), false, last); assert.notEqual(r.word, last); last = r.word; }
});
ok('category filtering + premium filtering + fallback', () => {
  const words = (cats, premium) => { const set = new Set(); for (let t = 0; t < 600; t++) set.add(E.newRound(mk(5, { cats }), premium).category); return [...set]; };
  assert.deepEqual(words(['daily'], false), ['Daily Life']);
  assert.deepEqual(words(['adults'], true), ['Adults Only (18+)']);
  const locked = words(['adults', 'anime'], false); assert.ok(locked.every((c) => c === 'Animals & Nature' || c === 'Daily Life'), 'locked pack leaked');
  assert.equal(words([], false).length > 0, true);
});
ok('hint never leaks the category and never contains the word', () => {
  for (const c of CATS) for (const w of c.words) {
    const parts = w.split('|');
    assert.equal(parts.length, 2, `expected Word|Hint: ${w}`);
    const [word, hint] = parts;
    assert.ok(word.trim() && hint.trim(), `missing word or hint: ${w}`);
    assert.ok(!hint.toLowerCase().includes(word.toLowerCase()), w);
    assert.notEqual(hint, c.name, `category used as hint: ${w}`);
  }
});
ok('question game: normal and imposter questions differ', () => {
  for (let t = 0; t < 200; t++) { const r = E.newRound(mk(5, { mode: 'question' }), false); assert.notEqual(r.qNormal, r.qImposter); }
});
ok('accusation verdicts (word/question x rule x correct/wrong)', () => {
  const r = { imposters: [2, 4], word: 'Lion' }; const players = mk(6).players;
  for (const mode of ['word', 'question']) for (const wrongRule of ['guess', 'imposter']) {
    const s = { mode, wrongRule, players };
    for (const i of [2, 4]) assert.equal(E.judgeAccusation(r, s, i).outcome.winner, 'players'); // any imposter caught
    const w = E.judgeAccusation(r, s, 0);
    if (mode === 'word' && wrongRule === 'guess') assert.equal(w.kind, 'guess');
    else assert.deepEqual([w.kind, w.outcome.winner], ['end', 'imposter']);
  }
});
ok('final guess: correct / wrong / case / punctuation / empty', () => {
  const r = { word: 'Wi-Fi' };
  assert.equal(E.judgeGuess(r, 'wifi').winner, 'imposter');
  assert.equal(E.judgeGuess(r, '  WI-FI ').winner, 'imposter');
  assert.equal(E.judgeGuess(r, 'router').winner, 'players');
  assert.equal(E.judgeGuess({ word: 'Ice Cream' }, 'icecream').winner, 'imposter');
  assert.equal(E.judgeGuess(r, '').winner, 'players');
});
ok('discussion order wraps from last player back to Player 1', () => {
  const p = mk(5).players;
  assert.deepEqual(E.speakingOrder(p, 3), ['Player 4', 'Player 5', 'Player 1', 'Player 2', 'Player 3']);
  for (let st = 0; st < 5; st++) { const o = E.speakingOrder(p, st); assert.equal(o[0], p[st]); assert.equal(new Set(o).size, 5); }
  assert.deepEqual(E.speakingOrder(mk(3).players, 2), ['Player 3', 'Player 1', 'Player 2']);
});
ok('add/rename names never duplicate', () => {
  assert.equal(E.nextPlayerName(['Player 1', 'Player 3', 'Player 4', 'Player 5']), 'Player 2');
  assert.equal(E.nextPlayerName(['Player 1', 'Player 2', 'Player 3']), 'Player 4');
  assert.equal(E.nameTaken(['Rahul', 'Aman'], 'aman'), true);
  assert.equal(E.nameTaken(['Rahul', 'Aman'], 'aman', 1), false); // renaming to itself is fine
  let p = mk(3).players; for (let i = 0; i < 17; i++) p = [...p, E.nextPlayerName(p)]; assert.equal(new Set(p).size, 20);
});
ok('timer maths: full time, mid, last second, zero, overshoot', () => {
  assert.equal(E.remaining(120000, 0), 120); assert.equal(E.remaining(120000, 500), 120); assert.equal(E.remaining(120000, 1000), 119);
  assert.equal(E.remaining(1000, 800), 1); assert.equal(E.remaining(1000, 1000), 0); assert.equal(E.remaining(1000, 5000), 0);
  assert.equal(E.fmtTime(118), '01:58'); assert.equal(E.fmtTime(0), '00:00'); assert.equal(E.fmtTime(600), '10:00');
});
ok('play-again: every round is a fresh independent object', () => {
  const a = E.newRound(mk(5), false); const b = E.newRound(mk(5), false, a.word);
  assert.notEqual(a, b); assert.notEqual(a.imposters, b.imposters); assert.notEqual(a.word, b.word);
});
console.log(`\n${n} test groups passed`);
