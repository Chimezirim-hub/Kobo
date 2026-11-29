import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import Empty from '../components/Empty';
import { Icon } from '../components/Icon';
import { ART } from '../art';
import Field from '../components/Field';
import Screen from '../components/Screen';
import { Goal, addGoal, addToGoal, deleteGoal } from '../lib/api';
import { money } from '../lib/format';
import { useTheme } from '../theme';

type Props = { goals: Goal[]; reload: () => Promise<void> };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function Goals({ goals, reload }: Props) {
  const { styles } = useTheme();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    const t = Number(target);
    if (!name.trim() || !(t > 0)) {
      Alert.alert('Almost there', 'Give your goal a name and a target amount (numbers only).');
      return;
    }
    if (due.trim() && !DATE_RE.test(due.trim())) {
      Alert.alert('Check the date', 'Use the format YYYY-MM-DD, or leave it empty.');
      return;
    }
    setBusy(true);
    try {
      await addGoal({ name: name.trim(), target_amount: t, due_on: due.trim() || null });
      setName('');
      setTarget('');
      setDue('');
      await reload();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen onRefresh={reload}>
      <View style={styles.card}>
        <Text style={styles.h2}>New savings goal</Text>
        <Field style={styles.input} placeholder="What are you saving for? (e.g. Laptop)" value={name} onChangeText={setName} />
        <Field style={styles.input} placeholder="Target amount (₦)" keyboardType="numeric" value={target} onChangeText={setTarget} />
        <Field style={styles.input} placeholder="Target date, optional (YYYY-MM-DD)" value={due} onChangeText={setDue} />
        <Pressable style={styles.btn} onPress={create} disabled={busy}>
          <Text style={styles.btnText}>{busy ? 'Saving...' : 'Create goal'}</Text>
        </Pressable>
      </View>

      {goals.length === 0 ? (
        <View style={styles.card}>
          <Empty art={ART.goal} title="Start with one goal" text="A laptop, rent, a trip. Name it, set a target, and watch it fill up." />
        </View>
      ) : (
        goals.map((g) => <GoalCard key={g.id} goal={g} reload={reload} />)
      )}
    </Screen>
  );
}

function hint(g: Goal): string {
  const remaining = g.target_amount - g.saved_amount;
  if (remaining <= 0) return '🎉 Goal reached! Well done.';
  if (!g.due_on) return `${money(remaining)} to go`;
  const days = Math.ceil((new Date(g.due_on + 'T00:00:00').getTime() - Date.now()) / 86400000);
  if (days <= 0) return `${money(remaining)} to go, and the target date has passed`;
  const perMonth = remaining / Math.max(1, days / 30);
  return `Save about ${money(perMonth)} a month to finish by ${g.due_on}`;
}

function GoalCard({ goal, reload }: { goal: Goal; reload: () => Promise<void> }) {
  const { styles, c } = useTheme();
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const ratio = Math.min(1, goal.saved_amount / goal.target_amount);
  const reached = goal.saved_amount >= goal.target_amount;

  async function fund() {
    const a = Number(amount);
    if (!(a > 0)) {
      Alert.alert('Amount needed', 'Enter how much you want to add (numbers only).');
      return;
    }
    setBusy(true);
    try {
      await addToGoal(goal.id, a);
      setAmount('');
      await reload();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete goal?', goal.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteGoal(goal.id);
            await reload();
          } catch (e) {
            Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again.');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.row, { flex: 1, justifyContent: 'flex-start' }]}>
          <View style={styles.iconWrap}>
            <Icon name={reached ? 'party-popper' : 'target'} size={22} color={c.green} />
          </View>
          <Text style={[styles.strong, { flexShrink: 1 }]}>{goal.name}</Text>
        </View>
        <Pressable style={styles.xBtn} onPress={confirmDelete} accessibilityLabel="Delete goal">
          <Text style={styles.xText}>×</Text>
        </Pressable>
      </View>
      <View style={styles.bar}>
        <View style={{ width: `${ratio * 100}%`, height: 8, backgroundColor: c.green }} />
      </View>
      <Text style={styles.text}>
        {money(goal.saved_amount)} <Text style={styles.muted}>of {money(goal.target_amount)} · {Math.round(ratio * 100)}%</Text>
      </Text>
      <Text style={styles.muted}>{hint(goal)}</Text>
      {!reached && (
        <View style={styles.row}>
          <Field style={[styles.input, { flex: 1 }]} placeholder="Add savings (₦)" keyboardType="numeric" value={amount} onChangeText={setAmount} />
          <Pressable style={[styles.btn, { paddingHorizontal: 20 }]} onPress={fund} disabled={busy}>
            <Text style={styles.btnText}>{busy ? '...' : 'Add'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
