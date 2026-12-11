export type Mode = 'word' | 'question';
export interface Settings {
  players: string[]; imposters: number; randomImposters: boolean; showCount: boolean;
  timeOn: boolean; minutes: number; mode: Mode; cats: string[];
  showCategory: boolean; showHint: boolean; vibration: boolean; animations: boolean; wrongRule: 'guess' | 'imposter';
}
export interface Round {
  word: string; hint: string; category: string; imposters: number[];
  qNormal: string; qImposter: string; starter: number;
}
export interface Outcome { winner: 'players' | 'imposter'; why: string }
