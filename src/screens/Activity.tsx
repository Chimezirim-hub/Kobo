import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import Empty from '../components/Empty';
import Field from '../components/Field';
import Screen from '../components/Screen';
import { Category, Transaction, TxType, addTransaction, deleteTransaction, searchTransactions } from '../lib/api';
import { isCurrentMonth, money, monthNameOf, todayISO } from '../lib/format';
import { parseAlert } from '../lib/parseAlert';
import { ART } from '../art';
import { CatIcon } from '../components/Icon';
import { useTheme } from '../theme';

type Props = { cats: Category[]; tx: Transaction[]; month: string; reload: () => Promise<void> };

const INCOME = ['Allowance', 'Salary', 'Side hustle', 'Business', 'Gift', 'Other'];

export default function Activity({ cats, tx, month, reload }: Props) {
  const { styles, c } = useTheme();
  const startDate = () => (isCurrentMonth(month) ? todayISO() : `${month}-01`);

  const [kind, setKind] = useState<TxType>('out');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(startDate());
  const [busy, setBusy] = useState(false);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const [pasteMsg, setPasteMsg] = useState('');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Transaction[]>([]);
  const [searching, setSearching] = useState(false);
  const active = query.trim().length > 0;

  useEffect(() => setDate(startDate()), [month]);

  async function runSearch(q: string) {
    try {
      setResults(await searchTransactions(q));
    } catch (e) {
      Alert.alert('Search failed', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => runSearch(q), 350);
    return () => clearTimeout(t);
  }, [query]);

  const options = kind === 'in' ? INCOME : cats.map((c) => c.name);
  const chosen = options.includes(cat) ? cat : options[0];

  function fillFromAlert() {
    const r = parseAlert(pasted);
    if (!r) {
      setPasteMsg('We couldn’t find an amount in that message. You can still fill the form by hand.');
      return;
    }
    setKind(r.type);
    setAmount(String(r.amount));
    const opts = r.type === 'in' ? INCOME : cats.map((c) => c.name);
    if (r.category && opts.includes(r.category)) setCat(r.category);
    if (r.note) setNote(r.note);
    setPasteMsg(`Filled in ${money(r.amount)} as ${r.type === 'in' ? 'money in' : 'money out'}. Check the details, then tap Add.`);
    setPasted('');
  }

  async function add() {
    const a = Number(amount);
    if (!(a > 0)) {
      Alert.alert('Amount needed', 'Enter an amount greater than zero, using numbers only.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('Check the date', 'Use the format YYYY-MM-DD, for example 2026-11-24.');
      return;
    }
    if (!chosen) {
      Alert.alert('Pick a category', 'Choose a category first.');
      return;
    }
    setBusy(true);
    try {
      await addTransaction({ type: kind, amount: a, category: chosen, note: note.trim(), occurred_on: date });
      setAmount('');
      setNote('');
      setPasteMsg('');
      await reload();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(t: Transaction) {
    Alert.alert('Delete transaction?', `${t.category} · ${money(t.amount)}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTransaction(t.id);
            await reload();
            if (active) await runSearch(query.trim());
          } catch (e) {
            Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again.');
          }
        },
      },
    ]);
  }

  return (
    <Screen
      onRefresh={async () => {
        await reload();
        if (active) await runSearch(query.trim());
      }}
    >
      <Field style={styles.input} placeholder="Search all transactions" value={query} onChangeText={setQuery} />

      {active ? (
        <>
          <Text style={styles.h2}>{searching ? 'Searching...' : `${results.length} result${results.length === 1 ? '' : 's'}`}</Text>
          {!searching && results.length === 0 && (
            <View style={styles.card}>
              <Empty art={ART.search} title="Nothing found" text="Try a category, a word from the note, or an exact amount." />
            </View>
          )}
          {results.map((t) => (
            <TxRow key={t.id} t={t} onDelete={confirmDelete} />
          ))}
        </>
      ) : (
        <>
          <View style={styles.card}>
            <View style={styles.seg}>
              {(['out', 'in'] as TxType[]).map((k) => (
                <Pressable key={k} style={[styles.segBtn, kind === k && styles.segBtnOn]} onPress={() => setKind(k)}>
                  <Text style={kind === k ? styles.segTextOn : styles.segText}>{k === 'out' ? 'Money out' : 'Money in'}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={() => setPasteOpen(!pasteOpen)}>
              <Text style={styles.link}>{pasteOpen ? 'Hide bank alert box' : 'Paste a bank alert to fill this in'}</Text>
            </Pressable>
            {pasteOpen && (
              <>
                <Field
                  style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                  placeholder="Paste your debit or credit alert message here"
                  multiline
                  value={pasted}
                  onChangeText={setPasted}
                />
                <Pressable style={styles.btnGhost} onPress={fillFromAlert}>
                  <Text style={styles.btnGhostText}>Fill the form</Text>
                </Pressable>
              </>
            )}
            {pasteMsg ? <Text style={styles.muted}>{pasteMsg}</Text> : null}

            <Field style={styles.bigAmount} placeholder="₦0" keyboardType="numeric" value={amount} onChangeText={setAmount} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {options.map((o) => (
                <Pressable key={o} style={[styles.chip, chosen === o && styles.chipOn]} onPress={() => setCat(o)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <CatIcon name={o} size={16} color={chosen === o ? c.onGreen : c.mute} />
                    <Text style={chosen === o ? styles.chipTextOn : styles.chipText}>{o}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
            <Field style={styles.input} placeholder="Note (optional)" value={note} onChangeText={setNote} />
            <Field style={styles.input} placeholder="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
            <Pressable style={styles.btn} onPress={add} disabled={busy}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : kind === 'in' ? 'Add income' : 'Add expense'}</Text>
            </Pressable>
          </View>

          <Text style={styles.h2}>{isCurrentMonth(month) ? 'This month' : monthNameOf(month)}</Text>
          {tx.length === 0 ? (
            <View style={styles.card}>
              <Empty
                art={ART.receipt}
                title="No transactions here"
                text={isCurrentMonth(month) ? 'Add your first one above. It only takes a few seconds.' : 'Nothing was logged in this month.'}
              />
            </View>
          ) : (
            tx.map((t) => <TxRow key={t.id} t={t} onDelete={confirmDelete} />)
          )}
        </>
      )}
    </Screen>
  );
}

function TxRow({ t, onDelete }: { t: Transaction; onDelete: (t: Transaction) => void }) {
  const { styles, c } = useTheme();
  return (
    <View style={[styles.card, styles.row, { paddingVertical: 12 }]}>
      <View style={styles.iconWrap}>
        <CatIcon name={t.category} size={20} color={c.green} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.strong}>{t.category}</Text>
        <Text style={styles.muted}>
          {t.occurred_on}
          {t.note ? ` · ${t.note}` : ''}
        </Text>
      </View>
      <Text style={t.type === 'in' ? styles.amtIn : styles.amtOut}>
        {t.type === 'in' ? '+' : '-'}
        {money(t.amount)}
      </Text>
      <Pressable style={styles.xBtn} onPress={() => onDelete(t)} accessibilityLabel="Delete transaction">
        <Text style={styles.xText}>×</Text>
      </Pressable>
    </View>
  );
}
