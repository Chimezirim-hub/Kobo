import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import Empty from '../components/Empty';
import Field from '../components/Field';
import Screen from '../components/Screen';
import { Category, Transaction, setBudget } from '../lib/api';
import { daysLeftInMonth, isCurrentMonth, money, monthName, monthNameOf, shiftMonth } from '../lib/format';
import { computeStreak } from '../lib/insights';
import { COL } from '../styles';
import { ART } from '../art';
import { CardTitle, CatIcon, Icon } from '../components/Icon';
import { useTheme } from '../theme';

type Props = {
  cats: Category[];
  tx: Transaction[];
  dates: string[];
  month: string;
  prevSpent: number;
  reload: () => Promise<void>;
  onAdd: () => void;
};

const total = (tx: Transaction[], type: 'in' | 'out', cat?: string) =>
  tx.filter((t) => t.type === type && (!cat || t.category === cat)).reduce((s, t) => s + t.amount, 0);

export default function Overview({ cats, tx, dates, month, prevSpent, reload, onAdd }: Props) {
  const { styles, c } = useTheme();
  const income = total(tx, 'in');
  const spent = total(tx, 'out');
  const left = income - spent;
  const days = daysLeftInMonth();

  let note = 'Add your income and spending to see your daily allowance.';
  if (income > 0 || spent > 0) {
    note =
      left > 0
        ? `That’s about ${money(left / days)} a day for the next ${days} day${days === 1 ? '' : 's'}.`
        : left < 0
        ? `You’re ${money(-left)} over this month. Small cuts add up.`
        : 'You’ve used everything you earned this month.';
  }
  const isCurrent = isCurrentMonth(month);
  if (!isCurrent) {
    note =
      income === 0 && spent === 0
        ? 'Nothing was logged in this month.'
        : left >= 0
        ? `You finished ${monthNameOf(month)} with ${money(left)} left.`
        : `You finished ${monthNameOf(month)} ${money(-left)} over.`;
  }
  const usedRatio = income > 0 ? Math.min(1, spent / income) : 0;

  const rows = cats
    .map((c, i) => ({ name: c.name, value: total(tx, 'out', c.name), color: COL[i % COL.length] }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={reload}>
        <View style={styles.hero}>
          <View style={styles.heroCircle1} />
          <View style={styles.heroCircle2} />
          <Text style={styles.heroLabel}>{isCurrent ? 'Left to spend in' : 'Left over in'} {monthNameOf(month)}</Text>
          <Text style={styles.heroBig}>{money(left)}</Text>
          <View style={styles.heroRow}>
            <Text style={styles.heroSmall}>↓ In {money(income)}</Text>
            <Text style={styles.heroSmall}>↑ Out {money(spent)}</Text>
          </View>
          {income > 0 && (
            <View style={styles.heroBar}>
              <View style={{ width: `${usedRatio * 100}%`, height: 6, backgroundColor: '#fff' }} />
            </View>
          )}
          <Text style={styles.heroNote}>{note}</Text>
        </View>

        {isCurrent && <StreakCard dates={dates} />}
        {isCurrent && tx.length > 0 && <RunwayCard left={left} spent={spent} days={days} />}

        <View style={styles.card}>
          <Text style={styles.h2}>Where your money goes</Text>
          {prevSpent > 0 && (
            <Text style={styles.muted}>
              {monthNameOf(shiftMonth(month, -1))} total: {money(prevSpent)} spent
            </Text>
          )}
          {spent === 0 ? (
            <Empty art={ART.sprout} title="Nothing spent yet" text="Tap the + button to log your first expense and your breakdown will show up here." />
          ) : (
            <>
              <View style={styles.stack}>
                {rows.map((r) => (
                  <View key={r.name} style={{ flex: r.value, backgroundColor: r.color }} />
                ))}
              </View>
              {rows.map((r) => (
                <View key={r.name} style={styles.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={[styles.dot, { backgroundColor: r.color }]} />
                    <CatIcon name={r.name} size={18} color={c.mute} />
                    <Text style={[styles.text, { marginLeft: 6 }]}>{r.name}</Text>
                  </View>
                  <Text style={styles.text}>
                    {money(r.value)} <Text style={styles.muted}>{Math.round((r.value / spent) * 100)}%</Text>
                  </Text>
                </View>
              ))}
            </>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>Budgets</Text>
          <Text style={styles.muted}>Set a monthly limit for the categories you want to keep an eye on.</Text>
          {cats.map((c) => (
            <BudgetRow key={c.id} cat={c} spent={total(tx, 'out', c.name)} reload={reload} />
          ))}
        </View>
      </Screen>

      <Pressable style={styles.fab} onPress={onAdd} accessibilityLabel="Add a transaction">
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

function BudgetRow({ cat, spent, reload }: { cat: Category; spent: number; reload: () => Promise<void> }) {
  const { styles, c } = useTheme();
  const [text, setText] = useState(cat.budget_limit ? String(cat.budget_limit) : '');
  const limit = cat.budget_limit ?? 0;
  const ratio = limit ? spent / limit : 0;
  const color = ratio >= 1 ? c.bad : ratio >= 0.8 ? c.warn : c.green;

  async function save() {
    const v = Number(text);
    const next = v > 0 ? v : null;
    if (next === (cat.budget_limit ?? null)) return;
    try {
      await setBudget(cat.id, next);
      await reload();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    }
  }

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.row}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <CatIcon name={cat.name} size={20} color={c.green} />
          <Text style={styles.strong}>{cat.name}</Text>
        </View>
        <Field style={styles.limit} keyboardType="numeric" placeholder="Limit" value={text} onChangeText={setText} onEndEditing={save} />
      </View>
      {limit > 0 ? (
        <>
          <View style={styles.bar}>
            <View style={{ width: `${Math.min(100, ratio * 100)}%`, height: 8, backgroundColor: color }} />
          </View>
          <Text style={[styles.muted, ratio >= 0.8 && { color }]}>
            {ratio >= 1
              ? `Over by ${money(spent - limit)}`
              : ratio >= 0.8
              ? `Careful: ${Math.round(ratio * 100)}% used, ${money(limit - spent)} left`
              : `${money(limit - spent)} left of ${money(limit)}`}
          </Text>
        </>
      ) : spent > 0 ? (
        <Text style={styles.muted}>{money(spent)} spent, no limit set</Text>
      ) : null}
    </View>
  );
}

function StreakCard({ dates }: { dates: string[] }) {
  const { styles, c } = useTheme();
  const { streak, loggedToday } = computeStreak(dates);
  const title = streak === 0 ? 'Start your streak' : `${streak}-day streak`;
  const text =
    streak === 0
      ? 'Log a transaction today to begin. Small daily habits add up.'
      : loggedToday
      ? 'You’ve logged today. Come back tomorrow to keep it going.'
      : 'Log something today to keep your streak alive.';
  return (
    <View style={[styles.card, styles.row, { justifyContent: 'flex-start' }]}>
      <View style={styles.iconWrap}>
        <Icon name={streak === 0 ? 'sprout' : 'fire'} size={22} color={streak === 0 ? c.green : '#E8772E'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.strong}>{title}</Text>
        <Text style={styles.muted}>{text}</Text>
      </View>
    </View>
  );
}

// How long the money lasts at this month's average daily spending.
function RunwayCard({ left, spent, days }: { left: number; spent: number; days: number }) {
  const { styles, c } = useTheme();
  const dayOfMonth = new Date().getDate();
  const avg = spent / dayOfMonth;

  if (left <= 0) {
    return (
      <View style={styles.card}>
        <CardTitle icon="airplane-takeoff">Runway</CardTitle>
        <Text style={styles.text}>You’ve used all the money you logged for this month.</Text>
        <Text style={styles.muted}>Add any income you’ve received so this stays accurate.</Text>
      </View>
    );
  }
  if (avg <= 0) return null;

  const runDays = Math.floor(left / avg);
  const onTrack = runDays >= days;
  const ratio = Math.min(1, runDays / days);
  const safeDaily = left / days;

  return (
    <View style={styles.card}>
      <CardTitle icon="airplane-takeoff">Runway</CardTitle>
      <Text style={styles.text}>
        Your money lasts about <Text style={styles.strong}>{runDays} more day{runDays === 1 ? '' : 's'}</Text> at your
        current pace of {money(avg)} a day.
      </Text>
      <View style={styles.bar}>
        <View style={{ width: `${ratio * 100}%`, height: 8, backgroundColor: onTrack ? c.green : c.warn }} />
      </View>
      <Text style={[styles.muted, !onTrack && { color: c.warn }]}>
        {onTrack
          ? `✅ You’re on track to reach the end of ${monthName()}.`
          : `⚠️ That’s about ${days - runDays} day${days - runDays === 1 ? '' : 's'} short of month end. Try keeping spending near ${money(safeDaily)} a day.`}
      </Text>
    </View>
  );
}
