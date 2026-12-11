import { CATS, QUESTIONS } from '../data';
import type { Outcome, Round, Settings } from '../types';

export const rnd = (n: number) => Math.floor(Math.random() * n);

// Fisher-Yates: every permutation equally likely, so imposters cannot be predicted from seat order.
export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export const maxImposters = (n: number, premium: boolean) =>
  Math.min(premium ? 5 : 2, Math.max(1, Math.floor((n - 1) / 2)));

// Shuffle all player indexes, take the first k: always k DIFFERENT players.
export const pickImposters = (n: number, k: number) => shuffle([...Array(n).keys()]).slice(0, k);

export function newRound(s: Settings, premium: boolean, last?: string): Round {
  let pool = CATS.filter((c) => s.cats.includes(c.id) && (premium || !c.premium));
  if (!pool.length) pool = CATS.filter((c) => !c.premium);
  const cat = pool[rnd(pool.length)];
  const all = cat.words.map((w) => w.split('|'));
  const fresh = all.filter((w) => w[0] !== last); // never the same word twice in a row
  const list = fresh.length ? fresh : all;
  const [word, hint] = list[rnd(list.length)];
  const max = maxImposters(s.players.length, premium);
  const k = s.randomImposters ? 1 + rnd(max) : Math.min(s.imposters, max);
  const [qNormal, qImposter] = QUESTIONS[rnd(QUESTIONS.length)];
  // hint is '' when a word has none: it must never fall back to the category name (that would leak it).
  return { word, hint: hint || '', category: cat.name, imposters: pickImposters(s.players.length, k), qNormal, qImposter, starter: rnd(s.players.length) };
}

export const norm = (x: string) => x.toLowerCase().normalize('NFC').replace(/[\s\-_.,'"!?]/g, '');
export const fmtTime = (x: number) => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
export const remaining = (endAt: number, now: number) => Math.max(0, Math.ceil((endAt - now) / 1000));
// Discussion order: starts at `starter`, wraps from the last player back to the first.
export const speakingOrder = (players: string[], starter: number) => players.map((_, k) => players[(starter + k) % players.length]);
export const nameTaken = (players: string[], name: string, except = -1) => players.some((x, j) => j !== except && x.toLowerCase() === name.toLowerCase());
export const nextPlayerName = (players: string[]) => { let k = 1; while (nameTaken(players, 'Player ' + k)) k++; return 'Player ' + k; };

export type Verdict = { kind: 'end'; outcome: Outcome } | { kind: 'guess' };
// One accusation = one group decision. Catching ANY imposter wins for the players.
export function judgeAccusation(r: Round, s: Pick<Settings, 'mode' | 'wrongRule' | 'players'>, idx: number): Verdict {
  if (r.imposters.includes(idx)) return { kind: 'end', outcome: { winner: 'players', why: s.players[idx] + ' was an imposter.' } };
  if (s.mode === 'word' && s.wrongRule === 'guess') return { kind: 'guess' };
  return { kind: 'end', outcome: { winner: 'imposter', why: 'The imposter successfully fooled everyone.' } };
}
export function judgeGuess(r: Round, guess: string): Outcome {
  return norm(guess) === norm(r.word)
    ? { winner: 'imposter', why: 'The imposter guessed the secret word.' }
    : { winner: 'players', why: 'The imposter guessed "' + guess.trim() + '" and was wrong.' };
}
