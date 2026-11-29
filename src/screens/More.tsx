import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, SafeAreaView, ScrollView, Share, Switch, Text, View } from 'react-native';
import Field from '../components/Field';
import Screen from '../components/Screen';
import {
  Category, Recurring, Transaction, TxType,
  addCategory, addRecurring, deleteAccount, deleteCategory, deleteRecurring, signOut, updateProfile,
} from '../lib/api';
import { money, monthLabelOf } from '../lib/format';
import Avatar, { AVATAR_COLORS, AVATAR_ICONS, parseAvatar } from '../components/Avatar';
import { CardTitle, CatIcon } from '../components/Icon';
import { disableReminder, enableReminder, loadReminder } from '../lib/reminders';
import { Mode, useTheme } from '../theme';

type Props = {
  email: string;
  name: string;
  avatar?: string;
  month: string;
  cats: Category[];
  tx: Transaction[];
  recurring: Recurring[];
  reload: () => Promise<void>;
  lockEnabled: boolean;
  onToggleLock: (on: boolean) => Promise<string | null>;
};

const INCOME = ['Allowance', 'Salary', 'Side hustle', 'Business', 'Gift', 'Other'];

function fail(title: string, e: unknown) {
  Alert.alert(title, e instanceof Error ? e.message : 'Try again.');
}

export default function More({ email, name, avatar, month, cats, tx, recurring, reload, lockEnabled, onToggleLock }: Props) {
  const { styles } = useTheme();
  return (
    <Screen onRefresh={reload}>
      <ProfileCard name={name} avatar={avatar} />
      <AppearanceCard />
      <ReminderCard />
      <SecurityCard enabled={lockEnabled} onToggle={onToggleLock} />
      <RecurringCard cats={cats} recurring={recurring} reload={reload} />
      <CategoriesCard cats={cats} reload={reload} />
      <ExportCard tx={tx} month={month} />
      <PrivacyCard />
      <View style={styles.card}>
        <Text style={styles.h2}>Account</Text>
        <Text style={styles.muted}>Logged in as {email}</Text>
        <Pressable style={styles.btnGhost} onPress={() => signOut().catch((e) => fail('Could not log out', e))}>
          <Text style={styles.btnGhostText}>Log out</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

function AppearanceCard() {
  const { styles, mode, setMode } = useTheme();
  const opts: { key: Mode; label: string }[] = [
    { key: 'auto', label: 'Auto' },
    { key: 'light', label: 'Light' },
    { key: 'dark', label: 'Dark' },
  ];
  return (
    <View style={styles.card}>
      <CardTitle icon="theme-light-dark">Appearance</CardTitle>
      <View style={styles.seg}>
        {opts.map((o) => (
          <Pressable key={o.key} style={[styles.segBtn, mode === o.key && styles.segBtnOn]} onPress={() => setMode(o.key)}>
            <Text style={mode === o.key ? styles.segTextOn : styles.segText}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function RecurringCard({
  cats, recurring, reload,
}: { cats: Category[]; recurring: Recurring[]; reload: () => Promise<void> }) {
  const { styles, c } = useTheme();
  const [kind, setKind] = useState<TxType>('out');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('');
  const [name, setName] = useState('');
  const [day, setDay] = useState('');
  const [busy, setBusy] = useState(false);

  const options = kind === 'in' ? INCOME : cats.map((c) => c.name);
  const chosen = options.includes(cat) ? cat : options[0];

  async function add() {
    const a = Number(amount);
    const d = Number(day);
    if (!(a > 0)) {
      Alert.alert('Amount needed', 'Enter an amount greater than zero (numbers only).');
      return;
    }
    if (!Number.isInteger(d) || d < 1 || d > 28) {
      Alert.alert('Check the day', 'Enter a day of the month between 1 and 28.');
      return;
    }
    setBusy(true);
    try {
      await addRecurring({ type: kind, amount: a, category: chosen, note: name.trim(), day_of_month: d });
      setAmount('');
      setName('');
      setDay('');
      await reload();
    } catch (e) {
      fail('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(r: Recurring) {
    Alert.alert('Delete recurring item?', r.note || r.category, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRecurring(r.id);
            await reload();
          } catch (e) {
            fail('Could not delete', e);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.card}>
      <CardTitle icon="repeat">Recurring bills and income</CardTitle>
      <Text style={styles.muted}>Added to your activity automatically on the day you choose each month.</Text>
      <View style={styles.seg}>
        {(['out', 'in'] as TxType[]).map((k) => (
          <Pressable key={k} style={[styles.segBtn, kind === k && styles.segBtnOn]} onPress={() => setKind(k)}>
            <Text style={kind === k ? styles.segTextOn : styles.segText}>{k === 'out' ? 'Money out' : 'Money in'}</Text>
          </Pressable>
        ))}
      </View>
      <Field style={styles.input} placeholder="Amount (₦)" keyboardType="numeric" value={amount} onChangeText={setAmount} />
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
      <Field style={styles.input} placeholder="Name (e.g. Rent)" value={name} onChangeText={setName} />
      <Field style={styles.input} placeholder="Day of month (1 to 28)" keyboardType="numeric" value={day} onChangeText={setDay} />
      <Pressable style={styles.btn} onPress={add} disabled={busy}>
        <Text style={styles.btnText}>{busy ? 'Saving...' : 'Add recurring item'}</Text>
      </Pressable>

      {recurring.map((r) => (
        <View key={r.id} style={styles.row}>
          <View style={styles.iconWrap}>
            <CatIcon name={r.category} size={20} color={c.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.strong}>{r.note || r.category}</Text>
            <Text style={styles.muted}>
              {r.type === 'in' ? 'In' : 'Out'} · {money(r.amount)} on day {r.day_of_month}
            </Text>
          </View>
          <Pressable style={styles.xBtn} onPress={() => confirmDelete(r)} accessibilityLabel="Delete recurring item">
            <Text style={styles.xText}>×</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function CategoriesCard({ cats, reload }: { cats: Category[]; reload: () => Promise<void> }) {
  const { styles, c: tc } = useTheme();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function add() {
    const n = name.trim();
    if (!n) {
      Alert.alert('Type a name', 'Enter a category name first.');
      return;
    }
    if (cats.some((c) => c.name.toLowerCase() === n.toLowerCase())) {
      Alert.alert('Already exists', 'You already have a category with that name.');
      return;
    }
    setBusy(true);
    try {
      await addCategory(n);
      setName('');
      await reload();
    } catch (e) {
      fail('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: Category) {
    try {
      await deleteCategory(c);
      await reload();
    } catch (e) {
      fail('Can’t remove this category', e);
    }
  }

  return (
    <View style={styles.card}>
      <CardTitle icon="tag-multiple-outline">Categories</CardTitle>
      {cats.map((c) => (
        <View key={c.id} style={styles.row}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <CatIcon name={c.name} size={20} color={tc.green} />
            <Text style={styles.text}>{c.name}</Text>
          </View>
          <Pressable style={styles.xBtn} onPress={() => remove(c)} accessibilityLabel={`Remove ${c.name}`}>
            <Text style={styles.xText}>×</Text>
          </Pressable>
        </View>
      ))}
      <View style={styles.row}>
        <Field style={[styles.input, { flex: 1 }]} placeholder="New category (e.g. School fees)" value={name} onChangeText={setName} />
        <Pressable style={[styles.btn, { paddingHorizontal: 20 }]} onPress={add} disabled={busy}>
          <Text style={styles.btnText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ExportCard({ tx, month }: { tx: Transaction[]; month: string }) {
  const { styles } = useTheme();
  async function share() {
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      'date,type,category,amount,note',
      ...tx.map((t) => [t.occurred_on, t.type, t.category, t.amount, t.note].map(q).join(',')),
    ];
    try {
      await Share.share({ message: lines.join('\n'), title: 'Kobo export' });
    } catch (e) {
      fail('Could not export', e);
    }
  }

  return (
    <View style={styles.card}>
      <CardTitle icon="export-variant">Export</CardTitle>
      <Text style={styles.muted}>Share the transactions for {monthLabelOf(month)} as CSV text, for example to your email or notes app.</Text>
      <Pressable style={styles.btnGhost} onPress={share}>
        <Text style={styles.btnGhostText}>Export {monthLabelOf(month)}</Text>
      </Pressable>
    </View>
  );
}

function SecurityCard({ enabled, onToggle }: { enabled: boolean; onToggle: (on: boolean) => Promise<string | null> }) {
  const { styles, c } = useTheme();
  async function change(v: boolean) {
    const err = await onToggle(v);
    if (err) Alert.alert('Can’t turn on app lock', err);
  }
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <CardTitle icon="lock-outline">App lock</CardTitle>
          <Text style={styles.muted}>Ask for your fingerprint, face or phone PIN when you open Kobo.</Text>
        </View>
        <Switch value={enabled} onValueChange={change} trackColor={{ false: c.track, true: c.green }} thumbColor="#FFFFFF" />
      </View>
    </View>
  );
}

// TODO before launch: replace CONTACT with your real support email and have a
// lawyer review this text. It is a plain-language starting point, not legal advice.
const CONTACT = 'your-support-email@example.com';
const PRIVACY: { title: string; body: string }[] = [
  {
    title: 'What we collect',
    body: 'Your email address, your first name, and the transactions, budgets, goals and recurring items you enter. We never ask for your bank login, card number or PIN.',
  },
  {
    title: 'How we use it',
    body: 'Only to run the app and show your own data back to you. Nobody else can see your entries through the app.',
  },
  {
    title: 'Where it is stored',
    body: 'In a hosted database provided by Supabase. Data travels over encrypted connections, and access rules make sure each account can only read its own rows.',
  },
  {
    title: 'What we do not do',
    body: 'We do not sell your data and we do not show ads.',
  },
  {
    title: 'Your choices',
    body: 'You can export this month’s transactions from the Export section, and you can delete your account at any time. Deleting your account permanently removes all of your data.',
  },
  {
    title: 'Contact',
    body: `Questions about your data? Email ${CONTACT}.`,
  },
];

function PrivacyCard() {
  const { styles, c } = useTheme();
  const [open, setOpen] = useState(false);

  function confirmDelete() {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your account and all your transactions, budgets, goals and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
            } catch (e) {
              fail('Could not delete your account', e);
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.card}>
      <CardTitle icon="shield-check-outline">Privacy and data</CardTitle>
      <Pressable style={styles.btnGhost} onPress={() => setOpen(true)}>
        <Text style={styles.btnGhostText}>Read our privacy policy</Text>
      </Pressable>
      <Pressable style={styles.btnGhost} onPress={confirmDelete}>
        <Text style={[styles.btnGhostText, { color: c.bad }]}>Delete my account</Text>
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.screen}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.h1}>Privacy policy</Text>
            {PRIVACY.map((p) => (
              <View key={p.title} style={styles.card}>
                <Text style={styles.h2}>{p.title}</Text>
                <Text style={styles.text}>{p.body}</Text>
              </View>
            ))}
            <Pressable style={styles.btn} onPress={() => setOpen(false)}>
              <Text style={styles.btnText}>Close</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const HOURS = [
  { h: 18, label: '6 PM' },
  { h: 19, label: '7 PM' },
  { h: 20, label: '8 PM' },
  { h: 21, label: '9 PM' },
  { h: 22, label: '10 PM' },
];

function ReminderCard() {
  const { styles, c } = useTheme();
  const [on, setOn] = useState(false);
  const [hour, setHour] = useState(20);

  useEffect(() => {
    loadReminder().then((r) => {
      setOn(r.on);
      setHour(r.hour);
    });
  }, []);

  async function toggle(v: boolean) {
    try {
      if (v) {
        const err = await enableReminder(hour);
        if (err) {
          Alert.alert('Can’t turn on reminders', err);
          return;
        }
        setOn(true);
      } else {
        await disableReminder(hour);
        setOn(false);
      }
    } catch (e) {
      fail('Could not change reminders', e);
    }
  }

  async function pick(h: number) {
    setHour(h);
    if (!on) return;
    try {
      const err = await enableReminder(h);
      if (err) Alert.alert('Could not update the time', err);
    } catch (e) {
      fail('Could not update the time', e);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <CardTitle icon="bell-outline">Daily reminder</CardTitle>
          <Text style={styles.muted}>A gentle nudge each evening to log your spending and keep your streak.</Text>
        </View>
        <Switch value={on} onValueChange={toggle} trackColor={{ false: c.track, true: c.green }} thumbColor="#FFFFFF" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {HOURS.map((o) => (
          <Pressable key={o.h} style={[styles.chip, hour === o.h && styles.chipOn]} onPress={() => pick(o.h)}>
            <Text style={hour === o.h ? styles.chipTextOn : styles.chipText}>{o.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function ProfileCard({ name, avatar }: { name: string; avatar?: string }) {
  const { styles, c } = useTheme();
  const cur = parseAvatar(avatar);
  const [nameInput, setNameInput] = useState(name);
  const [key, setKey] = useState(cur.key);
  const [colorIndex, setColorIndex] = useState(cur.colorIndex);
  const [busy, setBusy] = useState(false);

  const draft = `${key}:${colorIndex}`;
  const changed = nameInput.trim() !== name || draft !== `${cur.key}:${cur.colorIndex}`;

  async function save() {
    const n = nameInput.trim();
    if (!n) {
      Alert.alert('Name needed', 'Enter the name you want Kobo to greet you with.');
      return;
    }
    setBusy(true);
    try {
      await updateProfile(n, draft);
    } catch (e) {
      fail('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  const options = [{ key: 'initial' }, ...AVATAR_ICONS.map((a) => ({ key: a.key }))];

  return (
    <View style={styles.card}>
      <CardTitle icon="account-circle-outline">Your profile</CardTitle>
      <View style={[styles.row, { justifyContent: 'flex-start' }]}>
        <Avatar name={nameInput} avatar={draft} size={64} />
        <View style={{ flex: 1 }}>
          <Field style={styles.input} placeholder="Your first name" value={nameInput} onChangeText={setNameInput} />
        </View>
      </View>
      <Text style={styles.muted}>Pick a profile icon</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {options.map((o) => (
          <Pressable
            key={o.key}
            onPress={() => setKey(o.key)}
            style={{
              marginRight: 10,
              padding: 3,
              borderRadius: 28,
              borderWidth: 2,
              borderColor: key === o.key ? c.green : 'transparent',
            }}
          >
            <Avatar name={nameInput} avatar={`${o.key}:${colorIndex}`} size={44} />
          </Pressable>
        ))}
      </ScrollView>
      <Text style={styles.muted}>And a color</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {AVATAR_COLORS.map((col, i) => (
          <Pressable
            key={col}
            onPress={() => setColorIndex(i)}
            accessibilityLabel={`Color ${i + 1}`}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: col,
              borderWidth: 3,
              borderColor: colorIndex === i ? c.ink : 'transparent',
            }}
          />
        ))}
      </View>
      {changed && (
        <Pressable style={styles.btn} onPress={save} disabled={busy}>
          <Text style={styles.btnText}>{busy ? 'Saving...' : 'Save profile'}</Text>
        </Pressable>
      )}
    </View>
  );
}
