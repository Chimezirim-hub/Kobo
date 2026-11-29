import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import Empty from '../components/Empty';
import { Icon } from '../components/Icon';
import { ART } from '../art';
import Field from '../components/Field';
import Screen from '../components/Screen';
import { Challenge, addChallenge, deleteChallenge, updateChallengeDone } from '../lib/api';
import { money } from '../lib/format';
import { useTheme } from '../theme';

type Preset = { key: string; label: string; desc: string; unit: 'day' | 'week'; periods: number; mode: 'fixed' | 'step'; base: number };

const PRESETS: Preset[] = [
  { key: '52', label: '52-week challenge', desc: 'Save a little more each week: week 1 is your base amount, week 2 is double, and so on.', unit: 'week', periods: 52, mode: 'step', base: 100 },
  { key: '30', label: '30-day challenge', desc: 'Set aside the same amount every day for 30 days.', unit: 'day', periods: 30, mode: 'fixed', base: 200 },
  { key: '12', label: '12-week saver', desc: 'Set aside the same amount every week for 12 weeks.', unit: 'week', periods: 12, mode: 'fixed', base: 1000 },
];

const amountFor = (mode: 'fixed' | 'step', base: number, i: number) => (mode === 'step' ? base * i : base);
const totalFor = (mode: 'fixed' | 'step', base: number, periods: number) =>
  mode === 'step' ? (base * periods * (periods + 1)) / 2 : base * periods;

type Props = { challenges: Challenge[]; reload: () => Promise<void> };

export default function Challenges({ challenges, reload }: Props) {
  const { styles } = useTheme();
  const [preset, setPreset] = useState<Preset>(PRESETS[0]);
  const [base, setBase] = useState(String(PRESETS[0].base));
  const [busy, setBusy] = useState(false);

  const baseNum = Number(base);
  const total = baseNum > 0 ? totalFor(preset.mode, baseNum, preset.periods) : 0;

  function choose(p: Preset) {
    setPreset(p);
    setBase(String(p.base));
  }

  async function start() {
    if (!(baseNum > 0)) {
      Alert.alert('Amount needed', 'Enter the base amount (numbers only).');
      return;
    }
    setBusy(true);
    try {
      await addChallenge({ name: preset.label, unit: preset.unit, periods: preset.periods, mode: preset.mode, base_amount: baseNum });
      await reload();
    } catch (e) {
      Alert.alert('Could not start the challenge', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen onRefresh={reload}>
      <View style={styles.card}>
        <Text style={styles.h2}>Start a challenge</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {PRESETS.map((p) => (
            <Pressable key={p.key} style={[styles.chip, preset.key === p.key && styles.chipOn]} onPress={() => choose(p)}>
              <Text style={preset.key === p.key ? styles.chipTextOn : styles.chipText}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={styles.muted}>{preset.desc}</Text>
        <Field style={styles.input} placeholder="Base amount (₦)" keyboardType="numeric" value={base} onChangeText={setBase} />
        {total > 0 && <Text style={styles.text}>If you finish, you’ll have set aside {money(total)}.</Text>}
        <Pressable style={styles.btn} onPress={start} disabled={busy}>
          <Text style={styles.btnText}>{busy ? 'Starting...' : 'Start challenge'}</Text>
        </Pressable>
      </View>

      {challenges.length === 0 ? (
        <View style={styles.card}>
          <Empty art={ART.flag} title="No challenges yet" text="Pick one above. Tick off each day or week when you set the money aside." />
        </View>
      ) : (
        challenges.map((c) => <ChallengeCard key={c.id} ch={c} reload={reload} />)
      )}
    </Screen>
  );
}

function ChallengeCard({ ch, reload }: { ch: Challenge; reload: () => Promise<void> }) {
  const { styles, c } = useTheme();
  const [done, setDone] = useState<number[]>(ch.done);
  useEffect(() => setDone(ch.done), [ch.done]);

  const label = ch.unit === 'week' ? 'Week' : 'Day';
  const all = Array.from({ length: ch.periods }, (_, i) => i + 1);
  const saved = done.reduce((s, i) => s + amountFor(ch.mode, ch.base_amount, i), 0);
  const total = totalFor(ch.mode, ch.base_amount, ch.periods);
  const ratio = total > 0 ? saved / total : 0;
  const next = all.find((i) => !done.includes(i));
  const finished = done.length >= ch.periods;

  async function toggle(i: number) {
    const before = done;
    const after = before.includes(i) ? before.filter((x) => x !== i) : [...before, i].sort((a, b) => a - b);
    setDone(after); // update straight away, then save
    try {
      await updateChallengeDone(ch.id, after);
    } catch (e) {
      setDone(before);
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    }
  }

  function confirmDelete() {
    Alert.alert('Delete challenge?', ch.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteChallenge(ch.id);
            await reload();
          } catch (e) {
            Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again.');
          }
        },
      },
    ]);
  }

  async function share() {
    const msg = finished
      ? `I finished my ${ch.name} and set aside ${money(saved)} with Kobo! 🎉`
      : `I’m ${done.length} of ${ch.periods} ${ch.unit}s into my ${ch.name} and have set aside ${money(saved)} with Kobo 💪`;
    try {
      await Share.share({ message: msg });
    } catch {}
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.row, { flex: 1, justifyContent: 'flex-start' }]}>
          <View style={styles.iconWrap}>
            <Icon name={finished ? 'trophy' : 'flag-checkered'} size={22} color={c.green} />
          </View>
          <Text style={[styles.strong, { flexShrink: 1 }]}>{ch.name}</Text>
        </View>
        <Pressable style={styles.xBtn} onPress={confirmDelete} accessibilityLabel="Delete challenge">
          <Text style={styles.xText}>×</Text>
        </Pressable>
      </View>

      <View style={styles.bar}>
        <View style={{ width: `${Math.min(100, ratio * 100)}%`, height: 8, backgroundColor: c.green }} />
      </View>
      <Text style={styles.text}>
        {money(saved)} <Text style={styles.muted}>of {money(total)} · {done.length}/{ch.periods} {ch.unit}s</Text>
      </Text>
      <Text style={styles.muted}>
        {finished
          ? '🎉 Challenge complete! Well done.'
          : `Next: ${label} ${next}, set aside ${money(amountFor(ch.mode, ch.base_amount, next ?? 1))}`}
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {all.map((i) => {
          const on = done.includes(i);
          return (
            <Pressable
              key={i}
              onPress={() => toggle(i)}
              accessibilityLabel={`${label} ${i}`}
              style={{
                width: 44,
                height: 40,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: on ? c.green : c.line,
                backgroundColor: on ? c.green : c.bg,
              }}
            >
              <Text style={{ color: on ? c.onGreen : c.ink, fontWeight: on ? '700' : '400' }}>{i}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={styles.btnGhost} onPress={share}>
        <Text style={styles.btnGhostText}>Share my progress</Text>
      </Pressable>
    </View>
  );
}
