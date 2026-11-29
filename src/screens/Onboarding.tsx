import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import Field from '../components/Field';
import { addGoal, addTransaction } from '../lib/api';
import { todayISO } from '../lib/format';
import { ART } from '../art';
import { CatIcon } from '../components/Icon';
import { useTheme } from '../theme';

const SOURCES = ['Allowance', 'Salary', 'Side hustle', 'Business'];
const GOAL_IDEAS = ['Phone', 'Laptop', 'School fees', 'Trip', 'Emergency fund'];

export default function Onboarding({ name, onDone }: { name: string; onDone: () => Promise<void> }) {
  const { styles, c } = useTheme();
  const [step, setStep] = useState(0);
  const [source, setSource] = useState('Allowance');
  const [income, setIncome] = useState('');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [busy, setBusy] = useState(false);

  const first = name ? name.charAt(0).toUpperCase() + name.slice(1) : 'there';

  async function saveIncome() {
    const a = Number(income);
    if (!(a > 0)) {
      Alert.alert('Amount needed', 'Enter an amount (numbers only), or tap Skip for now.');
      return;
    }
    setBusy(true);
    try {
      await addTransaction({ type: 'in', amount: a, category: source, note: '', occurred_on: todayISO() });
      setStep(2);
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function finish(withGoal: boolean) {
    setBusy(true);
    try {
      if (withGoal) {
        const t = Number(goalTarget);
        if (!goalName.trim() || !(t > 0)) {
          Alert.alert('Almost there', 'Give your goal a name and a target amount, or tap Skip for now.');
          setBusy(false);
          return;
        }
        await addGoal({ name: goalName.trim(), target_amount: t, due_on: null });
      }
      await onDone();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.loginWrap} keyboardShouldPersistTaps="handled">
      <View style={[styles.row, { justifyContent: 'center', gap: 8 }]}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{ width: i === step ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i <= step ? c.green : c.track }}
          />
        ))}
      </View>

      {step === 0 && (
        <>
          <Image source={ART.welcome} style={{ width: 240, height: 240, alignSelf: 'center' }} resizeMode="contain" />
          <Text style={styles.brand}>Welcome, {first}</Text>
          <Text style={styles.tagline}>Kobo helps you see where your money goes and save for what matters.</Text>
          <View style={styles.card}>
            <Text style={styles.text}>🧾  Log what you spend in seconds</Text>
            <Text style={styles.text}>📊  See how long your money will last</Text>
            <Text style={styles.text}>🎯  Save towards goals and challenges</Text>
          </View>
          <Pressable style={styles.btn} onPress={() => setStep(1)}>
            <Text style={styles.btnText}>Let’s set you up</Text>
          </Pressable>
        </>
      )}

      {step === 1 && (
        <>
          <Image source={ART.income} style={{ width: 200, height: 200, alignSelf: 'center' }} resizeMode="contain" />
          <Text style={styles.brand}>Money coming in</Text>
          <Text style={styles.tagline}>How much have you received this month? Allowance, salary, or anything else.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {SOURCES.map((s) => (
              <Pressable key={s} style={[styles.chip, source === s && styles.chipOn]} onPress={() => setSource(s)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <CatIcon name={s} size={16} color={source === s ? c.onGreen : c.mute} />
                  <Text style={source === s ? styles.chipTextOn : styles.chipText}>{s}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
          <Field style={styles.bigAmount} placeholder="₦0" keyboardType="numeric" value={income} onChangeText={setIncome} />
          <Pressable style={styles.btn} onPress={saveIncome} disabled={busy}>
            <Text style={styles.btnText}>{busy ? 'Saving...' : 'Save and continue'}</Text>
          </Pressable>
          <Pressable onPress={() => setStep(2)}>
            <Text style={styles.link}>Skip for now</Text>
          </Pressable>
        </>
      )}

      {step === 2 && (
        <>
          <Image source={ART.goal} style={{ width: 200, height: 200, alignSelf: 'center' }} resizeMode="contain" />
          <Text style={styles.brand}>Your first goal</Text>
          <Text style={styles.tagline}>What would you like to save for? You can add more later.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {GOAL_IDEAS.map((g) => (
              <Pressable key={g} style={[styles.chip, goalName === g && styles.chipOn]} onPress={() => setGoalName(g)}>
                <Text style={goalName === g ? styles.chipTextOn : styles.chipText}>{g}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Field style={styles.input} placeholder="Goal name" value={goalName} onChangeText={setGoalName} />
          <Field style={styles.input} placeholder="Target amount (₦)" keyboardType="numeric" value={goalTarget} onChangeText={setGoalTarget} />
          <Pressable style={styles.btn} onPress={() => finish(true)} disabled={busy}>
            <Text style={styles.btnText}>{busy ? 'Saving...' : 'Create goal and start'}</Text>
          </Pressable>
          <Pressable onPress={() => finish(false)} disabled={busy}>
            <Text style={styles.link}>Skip for now</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
