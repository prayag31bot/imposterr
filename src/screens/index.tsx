import React, { useEffect, useState } from 'react';
import { Alert, AppState, FlatList, Modal, Pressable, ScrollView, Switch, TextInput, Vibration, View } from 'react-native';
import { useApp } from '../store';
import { CATS } from '../data';
import { DEVELOPER_PREMIUM_OVERRIDE } from '../buildConfig';
import { fmtTime, maxImposters, nameTaken, nextPlayerName, speakingOrder } from '../game/engine';
import { Btn, C, Card, Icon, Pop, Screen, T } from '../ui';
import { Accuse, Guess, Info } from './extra';

const Head = ({ title }: any) => {
  const { back } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Icon e="‹" label="Back" onPress={back} /><T size={24} bold>{title}</T><View style={{ width: 48 }} />
    </View>
  );
};
const Row = ({ label, v, on }: any) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
    <T size={17} style={{ flex: 1 }}>{label}</T><Switch value={v} onValueChange={on} accessibilityLabel={label} />
  </View>
);

function Home() {
  const { go } = useApp();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Icon e="⚙️" label="Settings" onPress={() => go('settings')} /><Icon e="⭐" label="Premium packs" onPress={() => go('cats')} />
      </View>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ flex: 1, textAlign: 'center' }} size={84}>🥷</T><T style={{ flex: 1, textAlign: 'center' }} size={84}>🕵️</T>
      </View>
      {DEVELOPER_PREMIUM_OVERRIDE && <T size={11} color={C.gold} style={{ textAlign: 'center', marginBottom: 8 }}>DEVELOPER BUILD</T>}
      <T size={18} style={{ textAlign: 'center', marginBottom: 16 }}>Party Game for 3+ Players</T>
      <View style={{ gap: 12, paddingHorizontal: 24 }}>
        <Btn t="NEW GAME" onPress={() => go('setup')} /><Btn t="CATEGORY" onPress={() => go('cats')} /><Btn t="HOW TO PLAY" onPress={() => go('how')} />
      </View>
    </Screen>
  );
}

const Sec = ({ t, children }: any) => (
  <Card style={{ marginBottom: 12 }}><T size={20} bold style={{ marginBottom: 6 }}>{t}</T>{children}</Card>
);
function How() {
  const { back } = useApp();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <View style={{ width: 48 }} /><T size={24} bold>How to play</T><Icon e="✕" label="Close" onPress={back} />
      </View>
      <ScrollView>
        <Sec t="Role Distribution">
          <T>Each player receives a hidden role:</T>
          <T color={C.cyan}>• Player: <T>knows the secret word.</T></T>
          <T color="#ff5a4d">• Imposter: <T>doesn't know the word and must pretend they do.</T></T>
        </Sec>
        <Sec t="Questions & Answers">
          <T>Take turns asking subtle questions about the word. Keep it vague, not obvious.</T>
          <T>• "Hot or cold?"</T><T>• "Crowded or quiet?"</T><T>• "Used at home or outside?"</T>
        </Sec>
        <Sec t="Final Move">
          <T>When time runs out, or you stop the timer, discuss and vote for who you think the imposter is, then tap Reveal Results.</T>
        </Sec>
        <Card sel={false}><T color={C.gold} bold style={{ textAlign: 'center' }}>💡 Pro Tip</T>
          <T style={{ textAlign: 'center' }}>Imposter should listen carefully and try to blend in. Give clues that could fit the category!</T></Card>
      </ScrollView>
    </Screen>
  );
}

function Cats() {
  const { s, set, premium, unlock, back } = useApp();
  const tog = (c: any) => {
    if (c.premium && !premium) return Alert.alert('Premium pack', 'Unlock everything to use ' + c.name + '.');
    const on = s.cats.includes(c.id);
    if (on && s.cats.length === 1) return;
    set({ cats: on ? s.cats.filter((x: string) => x !== c.id) : [...s.cats, c.id] });
  };
  const buy = async () => {
    if (!(await unlock())) Alert.alert('Purchases not connected', 'Subscriptions are not available yet. Premium requires a verified subscription.');
  };
  return (
    <Screen>
      <Head title="Select Packs" />
      <FlatList style={{ flex: 1 }} data={CATS.length % 2 ? [...CATS, { id: '_pad', pad: true }] : CATS} numColumns={2} keyExtractor={(c: any) => c.id}
        columnWrapperStyle={{ gap: 12 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
        renderItem={({ item: c }: any) => {
          if (c.pad) return <View style={{ flex: 1 }} />;
          const locked = c.premium && !premium; const on = s.cats.includes(c.id);
          return (
            <Card sel={!locked} label={c.name + (locked ? ', locked' : on ? ', selected' : '')} onPress={() => tog(c)}
              style={[{ flex: 1, minHeight: 130, alignItems: 'center', justifyContent: 'center' }, on && { borderColor: '#2ecc71' }]}>
              <T style={{ position: 'absolute', top: 6, right: 8 }} size={20}>{locked ? '🔒' : on ? '✅' : ''}</T>
              {c.premium && <T size={11} bold color="#111" style={{ position: 'absolute', top: 6, left: 8, backgroundColor: C.gold, paddingHorizontal: 6, borderRadius: 6 }}>{c.id === 'adults' ? '+18' : 'PRO'}</T>}
              <T size={46}>{c.emoji}</T><T bold style={{ textAlign: 'center', marginTop: 6 }}>{c.name}</T>
            </Card>
          );
        }} />
      {!premium && <Btn t="💎 Unlock Everything" color="#7a1020" onPress={buy} style={{ marginTop: 8 }} />}
      <Btn t="Continue" color="#0fbf5a" onPress={back} style={{ marginTop: 8 }} />
    </Screen>
  );
}

const TIMES = [1, 2, 3, 5, 10];
function Setup() {
  const { s, set, premium, go, start } = useApp();
  const [m, setM] = useState(false);
  const n = s.players.length; const max = maxImposters(n, premium); const k = Math.min(s.imposters, max);
  const avail = CATS.filter((c) => s.cats.includes(c.id) && (premium || !c.premium)).length;
  const modes: any[] = [['word', 'Aa', 'Word Game', "Find who doesn't know the secret word"], ['question', '💬', 'Question Game', 'Find who got a different question']];
  return (
    <Screen>
      <Head title="New game" />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
        <View style={{ borderRadius: 14, padding: 14, backgroundColor: premium ? '#12a88a' : '#4a3bd0' }}>
          <T size={20} bold style={{ textAlign: 'center' }}>{premium ? "You're Premium!" : 'Free Version'}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card onPress={() => go('players')} label={'Players: ' + n + '. Tap to edit'} style={{ flex: 1, alignItems: 'center' }}>
            <T size={30}>👥</T><T style={{ textAlign: 'center' }}>How many players?</T><T size={32} bold>{n}</T></Card>
          <Card onPress={() => setM(true)} label="Imposters. Tap to edit" style={{ flex: 1, alignItems: 'center' }}>
            <T size={30}>🕵️</T><T style={{ textAlign: 'center' }}>How many imposters?</T><T size={32} bold>{s.randomImposters ? '1-' + max : k}</T></Card>
        </View>
        <Card style={{ flexDirection: 'row', alignItems: 'center' }}
          onPress={() => s.timeOn && set({ minutes: TIMES[(TIMES.indexOf(s.minutes) + 1) % TIMES.length] })} label="Time limit. Tap to change minutes">
          <View style={{ flex: 1 }}><T size={20} bold>Time Limit</T><T>{s.timeOn ? s.minutes + ' Minutes (tap to change)' : 'Off'}</T></View>
          <Switch value={s.timeOn} onValueChange={(v) => set({ timeOn: v })} accessibilityLabel="Time limit" />
        </Card>
        <T size={20} bold>Game Mode</T>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {modes.map(([id, e, t, d]) => (
            <Card key={id} sel={s.mode === id ? undefined : false} label={t + (s.mode === id ? ', selected' : '')} onPress={() => set({ mode: id })} style={{ flex: 1, alignItems: 'center' }}>
              <T size={28} bold color={s.mode === id ? C.cyan : '#fff'}>{e}</T><T bold>{t}</T>
              <T size={14} style={{ textAlign: 'center' }}>{d}</T>{s.mode === id && <T color={C.cyan} bold>✓ Selected</T>}
            </Card>
          ))}
        </View>
        <T size={20} bold>Categories</T>
        <Card>
          <Pressable accessibilityRole="button" onPress={() => go('cats')} style={{ minHeight: 48, justifyContent: 'center' }}>
            <T size={18}>{avail === 0 ? 'Free packs (default)' : avail === CATS.length ? 'All Categories' : avail + ' selected'}  ›</T>
            <T size={13} color={C.gold}>{premium ? 'All premium categories unlocked' : 'Free packs only. Tap to choose'}</T>
          </Pressable>
          <Row label="Show Category to Imposter" v={s.showCategory} on={(v: boolean) => set({ showCategory: v })} />
          {s.mode === 'word' && <Row label="Show Hint to Imposter" v={s.showHint} on={(v: boolean) => set({ showHint: v })} />}
        </Card>
      </ScrollView>
      <Btn t="Start Game" onPress={start} style={{ marginTop: 8 }} />
      <Modal transparent animationType="slide" visible={m} onRequestClose={() => setM(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.5)' }}>
          <View style={{ backgroundColor: '#12305a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 8 }}>
            <T size={22} bold>Select Imposters</T>
            <Row label={'Random (1-' + max + ')'} v={s.randomImposters} on={(v: boolean) => set({ randomImposters: v })} />
            <Row label="Show Imposter Count" v={s.showCount} on={(v: boolean) => set({ showCount: v })} />
            {!s.randomImposters && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginVertical: 8 }}>
                <Btn t="−" color="#7a1020" disabled={k <= 1} onPress={() => set({ imposters: k - 1 })} style={{ width: 64 }} />
                <T size={44} bold>{k}</T>
                <Btn t="+" disabled={k >= max} onPress={() => set({ imposters: k + 1 })} style={{ width: 64 }} />
              </View>
            )}
            <T size={13} style={{ textAlign: 'center' }}>Max {max} for {n} players{premium ? '' : ' (premium allows up to 5)'}</T>
            <Btn t="Done" onPress={() => setM(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Players() {
  const { s, set } = useApp();
  const [ed, setEd] = useState<number | null>(null); const [txt, setTxt] = useState('');
  const p: string[] = s.players;
  const del = (i: number) => { if (p.length > 3) set({ players: p.filter((_, j) => j !== i) }); };
  const save = () => {
    const name = txt.trim();
    if (!name) return setEd(null);
    if (nameTaken(p, name, ed as number)) return Alert.alert('Name already used', 'Each player needs a different name.');
    set({ players: p.map((x, j) => (j === ed ? name : x)) }); setEd(null);
  };
  return (
    <Screen>
      <Head title="Players" />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>👥 Players: {p.length}</T><T>3-20</T></View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 10 }}>
        {p.map((x, i) => (
          <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: C.cyan, alignItems: 'center', justifyContent: 'center' }}><T bold size={20}>{i + 1}</T></View>
            <T size={18} style={{ flex: 1 }} numberOfLines={1}>{x}</T>
            <Icon e="🗑️" label={'Delete ' + x} onPress={() => del(i)} />
            <Icon e="✏️" label={'Edit ' + x} onPress={() => { setTxt(x); setEd(i); }} />
          </Card>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn t="Remove" color="#5a1018" disabled={p.length <= 3} onPress={() => del(p.length - 1)} style={{ flex: 1 }} />
        <Btn t="Add" disabled={p.length >= 20} onPress={() => set({ players: [...p, nextPlayerName(p)] })} style={{ flex: 1 }} />
      </View>
      <Modal transparent animationType="fade" visible={ed !== null} onRequestClose={() => setEd(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.6)', justifyContent: 'flex-start', paddingTop: 120, paddingHorizontal: 20 }}>
          <View style={{ backgroundColor: '#12305a', borderRadius: 20, padding: 20, gap: 12 }}>
            <T size={20} bold>Edit name</T>
            <TextInput value={txt} onChangeText={setTxt} autoFocus maxLength={14} onSubmitEditing={save} accessibilityLabel="Player name"
              style={{ backgroundColor: '#fff', borderRadius: 12, fontSize: 20, padding: 12, minHeight: 52 }} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Btn t="Cancel" color="#333a55" onPress={() => setEd(null)} style={{ flex: 1 }} /><Btn t="Save" onPress={save} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

// Privacy: only ONE player's role is ever rendered. "Got it!" hides the role and advances the index in the same state update.
function Reveal() {
  const { s, round: r, beginVote, confirmEnd } = useApp();
  const [i, setI] = useState(0); const [show, setShow] = useState(false);
  // Leaving the app (home button, app switcher, notification shade) always hides the role again.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st: string) => { if (st !== 'active') setShow(false); });
    return () => sub.remove();
  }, []);
  if (!r) return null;
  const name = s.players[i]; const imp = r.imposters.includes(i); const word = s.mode === 'word';
  const last = i + 1 >= s.players.length;
  const next = () => { setShow(false); if (last) beginVote(); else setI(i + 1); };
  const card = { width: '100%', maxWidth: 380, minHeight: 340, borderRadius: 26, padding: 20, alignItems: 'center', justifyContent: 'center', gap: 10 } as any;
  const cat = !imp || s.showCategory; // question game: the imposter only sees the category if that option is on
  return (
    <Screen>
      <View style={{ alignItems: 'flex-end' }}><Icon e="✕" label="End game" onPress={confirmEnd} /></View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}>
        {!show ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Pass the phone to ' + name + '. Tap to reveal your role'}
            onPress={() => { setShow(true); if (s.vibration) Vibration.vibrate(40); }}
            style={[card, { backgroundColor: '#2a3fc4', borderWidth: 3, borderColor: '#c0181f' }]}>
            <T size={16}>PASS THE PHONE TO</T><T size={34} bold numberOfLines={1} adjustsFontSizeToFit>{name}</T><T size={72}>🕵️</T><T size={18}>Tap to reveal</T>
          </Pressable>
        ) : (
          <View style={[card, { backgroundColor: imp && word ? '#5a0808' : '#0a1a6e' }]}>
            <T size={15}>{name}</T>
            {word ? (imp ? (
              <>
                <T size={38} bold color="#ff5a4d">Imposter</T><T size={54}>🕵️</T>
                {s.showCategory && <T size={18} bold>Category: {r.category}</T>}
                {s.showHint && !!r.hint && <><T color={C.gold}>💡 Your Clue</T><T size={24} bold style={{ textAlign: 'center' }}>{r.hint}</T><T size={14}>Use this in the first round to blend in!</T></>}
              </>
            ) : (
              <>
                <T size={18}>You are a PLAYER</T><T size={14} color={C.gold}>SECRET WORD</T>
                <T size={40} bold numberOfLines={2} adjustsFontSizeToFit style={{ textAlign: 'center' }}>{r.word}</T>
                <T size={18}>Category: {r.category}</T>
              </>
            )) : (
              <>
                <T size={14} color={C.gold}>YOUR QUESTION</T>
                <T size={26} bold style={{ textAlign: 'center' }}>{imp ? r.qImposter : r.qNormal}</T>
                {cat && <T size={16}>Category: {r.category}</T>}
              </>
            )}
          </View>
        )}
      </ScrollView>
      {show
        ? <View style={{ gap: 12 }}><Btn t={last ? 'Hide & start' : 'Hide & pass'} onPress={next} />
            <T style={{ textAlign: 'center' }}>{last ? 'Everyone has seen their role' : 'Then pass the phone to ' + s.players[i + 1]}</T></View>
        : <T style={{ textAlign: 'center' }}>Tap your card to reveal. Make sure no one else sees it.</T>}
    </Screen>
  );
}

function Vote() {
  const { s, round: r, timer, stopTimer, go, finish } = useApp();
  if (!r) return null;
  const n = r.imposters.length; const order = speakingOrder(s.players, r.starter);
  const up = s.timeOn && timer.left <= 0;
  const steps: any[] = [
    ['Starting Player', s.players[r.starter] + ' starts the round', C.cyan],
    ['Group Discussion', 'Go clockwise: ' + [...order, order[0]].join(' → '), '#9b59d0'],
    ['Vote Time', s.mode === 'word' ? 'Each player says a word related to the secret. Go around two or three times.' : 'Each player answers their question out loud. Spot who got a different one.', '#f0a030'],
    ['Reveal Phase', 'Vote for the player you think is the imposter, then tap Accuse.', '#e0563a'],
  ];
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 8 }}>
        <T size={30} bold>Voting Phase</T>
        <T>Time to discuss and vote for the imposter!{s.showCount ? ' There ' + (n > 1 ? 'are ' + n + ' imposters.' : 'is 1 imposter.') : ''}</T>
        {steps.map(([t, d, c], i) => (
          <Card key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}><T bold>{i + 1}</T></View>
            <View style={{ flex: 1 }}><T size={18} bold>{t}</T><T size={15}>{d}</T></View>
          </Card>
        ))}
        {s.timeOn && (
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <T color="#ff6a4a">{up ? "Time's up!" : timer.run ? 'Timer' : 'Timer stopped'}</T>
            <T size={40} bold color={timer.run && timer.left <= 10 ? '#ff4a3a' : '#fff'}>{fmtTime(timer.left)}</T>
            {timer.run && <Btn t="Stop" color="#12305a" onPress={stopTimer} style={{ width: 160, marginTop: 6 }} />}
          </View>
        )}
      </ScrollView>
      <View style={{ gap: 10 }}>
        <Btn t="Accuse" color={C.red} onPress={() => go('accuse')} />
        {s.mode === 'word' && <Btn t="Imposter's Final Guess" onPress={() => go('guess')} />}
        {!timer.run && <Btn t="Reveal Results" color="#12305a" onPress={() => finish(null)} />}
      </View>
    </Screen>
  );
}

function Result() {
  const { s, round: r, start, setStack, outcome } = useApp();
  const n = r.imposters.length; const names = r.imposters.map((i: number) => s.players[i]).join(', ');
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        {outcome && (
          <Pop on={s.animations}>
            <T size={36} bold color={outcome.winner === 'players' ? C.cyan : '#ff5a4d'} style={{ textAlign: 'center' }}>{outcome.winner === 'players' ? 'PLAYERS WIN' : 'IMPOSTER WINS'}</T>
            <T style={{ textAlign: 'center', marginBottom: 16 }}>{outcome.why}</T>
          </Pop>
        )}
        <T color="#ff6a5a" size={18}>{n > 1 ? 'THE IMPOSTERS WERE' : 'THE IMPOSTER WAS'}</T>
        <T size={38} bold style={{ textAlign: 'center' }}>{names}</T>
        {s.mode === 'word' ? (
          <><T color={C.gold} size={18} style={{ marginTop: 24 }}>SECRET WORD</T><T color={C.gold} size={40} bold style={{ textAlign: 'center' }}>{r.word}</T></>
        ) : (
          <View style={{ marginTop: 24, gap: 8 }}>
            <T color={C.gold} style={{ textAlign: 'center' }}>Players were asked: {r.qNormal}</T>
            <T color="#ff6a5a" style={{ textAlign: 'center' }}>Imposter was asked: {r.qImposter}</T>
          </View>
        )}
      </View>
      <View style={{ gap: 12 }}>
        <Btn t="Play Again" onPress={start} />
        <Btn t="New Game" color="#12305a" onPress={() => setStack(['home', 'setup'])} />
        <Btn t="Home" color="#12305a" onPress={() => setStack(['home'])} />
      </View>
    </Screen>
  );
}

function SettingsScreen() {
  const { s, set, go } = useApp();
  return (
    <Screen>
      <Head title="Settings" />
      <ScrollView contentContainerStyle={{ gap: 12 }}>
        <Card>
          <Row label="Vibration" v={s.vibration} on={(v: boolean) => set({ vibration: v })} />
          <Row label="Animations" v={s.animations} on={(v: boolean) => set({ animations: v })} />
          <Row label="Wrong accusation gives imposter a final guess (Word Game)" v={s.wrongRule === 'guess'} on={(v: boolean) => set({ wrongRule: v ? 'guess' : 'imposter' })} />
        </Card>
        <Btn t="How to Play" onPress={() => go('how')} />
        <Btn t="About, Privacy & Terms" onPress={() => go('info')} />
      </ScrollView>
    </Screen>
  );
}

const M: any = { home: Home, how: How, cats: Cats, setup: Setup, players: Players, reveal: Reveal, vote: Vote, result: Result, settings: SettingsScreen, accuse: Accuse, guess: Guess, info: Info };
export default function Router() {
  const { stack, ready } = useApp();
  if (!ready) return null;
  const S = M[stack[stack.length - 1]];
  return <S key={stack.join('/')} />;
}
