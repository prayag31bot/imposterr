import React, { useRef, useState } from 'react';
import { Alert, Modal, ScrollView, TextInput, View } from 'react-native';
import { useApp } from '../store';
import { judgeAccusation, judgeGuess, norm } from '../game/engine';
import { Btn, C, Card, Icon, Screen, T } from '../ui';

const Bar = ({ title }: any) => {
  const { back } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Icon e="‹" label="Back" onPress={back} /><T size={22} bold style={{ flex: 1, textAlign: 'center' }}>{title}</T><View style={{ width: 48 }} />
    </View>
  );
};

export function Accuse() {
  const { s, round: r, setStack, finish, stopTimer } = useApp();
  const [pick, setPick] = useState<number | null>(null); const [ask, setAsk] = useState(false);
  const busy = useRef(false);
  const confirm = () => {
    if (busy.current || pick === null) return;
    busy.current = true; setAsk(false);
    const v = judgeAccusation(r, s, pick);
    if (v.kind === 'end') return finish(v.outcome);
    stopTimer();
    Alert.alert('The accusation was wrong!', 'The imposter now gets one final guess.', [{ text: 'OK', onPress: () => setStack(['home', 'setup', 'guess']) }], { cancelable: false });
  };
  return (
    <Screen>
      <Bar title="Who is the Imposter?" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingBottom: 8 }}>
        {s.players.map((p: string, i: number) => (
          <Card key={i} sel={pick === i ? undefined : false} label={p + (pick === i ? ', selected' : '')} onPress={() => setPick(i)}
            style={[{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }, pick === i && { borderColor: C.red }]}>
            <T size={20} bold style={{ flex: 1 }}>{p}</T>{pick === i && <T bold color="#ff6a5a">✓ Selected</T>}
          </Card>
        ))}
      </ScrollView>
      <Btn t="Accuse" color={C.red} disabled={pick === null} onPress={() => setAsk(true)} style={{ marginTop: 8 }} />
      <Modal transparent animationType="fade" visible={ask} onRequestClose={() => setAsk(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.6)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#12305a', borderRadius: 20, padding: 20, gap: 14 }}>
            <T size={24} bold style={{ textAlign: 'center' }}>Accuse {pick !== null ? s.players[pick] : ''}?</T>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Btn t="CANCEL" color="#333a55" onPress={() => setAsk(false)} style={{ flex: 1 }} />
              <Btn t="CONFIRM" color={C.red} onPress={confirm} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

export function Guess() {
  const { round: r, finish } = useApp();
  const [g, setG] = useState(''); const busy = useRef(false);
  const submit = () => { if (busy.current || !norm(g)) return; busy.current = true; finish(judgeGuess(r, g)); };
  return (
    <Screen>
      <View style={{ paddingTop: 40, gap: 14 }}>
        <T size={26} bold style={{ textAlign: 'center' }}>IMPOSTER'S FINAL GUESS</T>
        <T style={{ textAlign: 'center' }}>Guess the secret word.</T>
        <TextInput value={g} onChangeText={setG} autoFocus maxLength={40} onSubmitEditing={submit}
          placeholder="Enter secret word..." placeholderTextColor="#777" accessibilityLabel="Secret word guess"
          style={{ backgroundColor: '#fff', borderRadius: 12, fontSize: 22, padding: 12, minHeight: 56 }} />
        <Btn t="GUESS" color={C.red} disabled={!norm(g)} onPress={submit} />
      </View>
    </Screen>
  );
}

export function Info() {
  const Sec = ({ t, d }: any) => <Card style={{ marginBottom: 12 }}><T size={20} bold>{t}</T><T>{d}</T></Card>;
  return (
    <Screen>
      <Bar title="About" />
      <ScrollView>
        <Sec t="About" d="Who Is The Imposter? A local party game for 3-20 players. Pass one phone around, find the imposter." />
        <Sec t="Privacy Policy" d="This app collects no personal data and needs no account or internet. Your settings and player names are stored only on your device." />
        <Sec t="Terms & Conditions" d="Provided as is for entertainment. Replace this text with your own legal terms before publishing." />
      </ScrollView>
    </Screen>
  );
}
