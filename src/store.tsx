import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Vibration } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT } from './data';
import { newRound, remaining } from './game/engine';
import { billing } from './billing';
import { DEVELOPER_PREMIUM_OVERRIDE, hasPremiumAccess } from './buildConfig';
import type { Outcome, Round, Settings } from './types';

const KEY = 'imposter.v1';
const NO_TIMER = { left: 0, run: false };
const Ctx = createContext<any>(null);
export const useApp = () => useContext(Ctx);

function sanitize(d: any): Settings {
  const st: any = { ...DEFAULT, ...(d || {}) };
  const okP = Array.isArray(st.players) && st.players.length >= 3 && st.players.length <= 20 && st.players.every((p: any) => typeof p === 'string' && p.trim());
  if (!okP) st.players = DEFAULT.players;
  if (!Array.isArray(st.cats) || !st.cats.length) st.cats = DEFAULT.cats;
  if (![1, 2, 3, 5, 10].includes(st.minutes)) st.minutes = DEFAULT.minutes;
  if (!(st.imposters >= 1)) st.imposters = 1;
  return st;
}

export function Provider({ children }: any) {
  const [s, setS] = useState<Settings>(DEFAULT);
  // No entitlement verifier exists yet. Purchase completion alone is not verification.
  const verifiedPremiumEntitlement = false;
  const premium = hasPremiumAccess(DEVELOPER_PREMIUM_OVERRIDE, verifiedPremiumEntitlement);
  const [stack, setStack] = useState<string[]>(['home']);
  const [round, setRound] = useState<Round | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [timer, setTimer] = useState(NO_TIMER);
  const [ready, setReady] = useState(false);
  const last = useRef<string | undefined>(undefined);
  const endAt = useRef(0);
  const sRef = useRef(s); sRef.current = s;
  const guarding = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v) { const d = JSON.parse(v); setS(sanitize(d.s)); } })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ s })).catch(() => {}); }, [s, ready]);

  // The timer lives here (not in the Vote screen) so it survives visiting Accuse / Final Guess and coming back.
  useEffect(() => {
    if (!timer.run) return;
    const id = setInterval(() => {
      const left = remaining(endAt.current, Date.now());
      if (left <= 0) { clearInterval(id); setTimer(NO_TIMER); if (sRef.current.vibration) Vibration.vibrate([0, 300, 150, 300]); }
      else setTimer((t) => (t.left === left ? t : { ...t, left }));
    }, 250);
    return () => clearInterval(id);
  }, [timer.run]);

  const go = (x: string) => setStack((a) => [...a, x]);
  const back = useCallback(() => setStack((a) => (a.length > 1 ? a.slice(0, -1) : a)), []);
  const set = (p: Partial<Settings>) => setS((o) => ({ ...o, ...p }));
  const stopTimer = () => setTimer((t) => ({ ...t, run: false }));

  const start = () => {
    const r = newRound(s, premium, last.current);
    last.current = r.word;
    endAt.current = 0; setTimer(NO_TIMER); setOutcome(null); setRound(r);
    setStack(['home', 'setup', 'reveal']);
  };
  const beginVote = () => {
    const secs = s.timeOn ? s.minutes * 60 : 0;
    endAt.current = Date.now() + secs * 1000;
    setTimer({ left: secs, run: secs > 0 });
    setStack((a) => [...a.slice(0, -1), 'vote']);
  };
  const finish = (o: Outcome | null) => { stopTimer(); setOutcome(o); setStack(['home', 'setup', 'result']); };
  const endGame = () => { stopTimer(); setOutcome(null); setStack(['home', 'setup']); };
  const confirmEnd = () => {
    if (guarding.current) return;
    guarding.current = true;
    const done = () => { guarding.current = false; };
    Alert.alert('End game?', 'The current round will be lost.', [
      { text: 'Cancel', style: 'cancel', onPress: done },
      { text: 'End game', style: 'destructive', onPress: () => { done(); endGame(); } },
    ], { cancelable: true, onDismiss: done });
  };

  // Android back button: never silently abandon a round.
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length <= 1) return false; // home: let Android exit
      const top = stack[stack.length - 1]; const below = stack[stack.length - 2];
      if (top === 'reveal' || top === 'vote' || (top === 'guess' && below === 'setup')) confirmEnd();
      else back();
      return true;
    });
    return () => h.remove();
  }, [stack, back]);

  const unlock = async () => {
    await billing.purchase();
    // Future billing must verify entitlement before granting access.
    return verifiedPremiumEntitlement;
  };
  return <Ctx.Provider value={{ s, set, premium, unlock, round, outcome, timer, start, beginVote, stopTimer, finish, confirmEnd, stack, setStack, go, back, ready }}>{children}</Ctx.Provider>;
}
