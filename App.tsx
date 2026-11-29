import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import { greeting } from './src/lib/format';
import { useData } from './src/hooks/useData';
import { useAppLock } from './src/hooks/useAppLock';
import { ThemeProvider, useTheme } from './src/theme';
import MonthBar from './src/components/MonthBar';
import Avatar from './src/components/Avatar';
import { Icon, IconName } from './src/components/Icon';
import Login from './src/screens/Login';
import Lock from './src/screens/Lock';
import Onboarding from './src/screens/Onboarding';
import Overview from './src/screens/Overview';
import Activity from './src/screens/Activity';
import GoalsTab from './src/screens/GoalsTab';
import More from './src/screens/More';

export default function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  );
}

const nameOf = (s: Session) => String(s.user.user_metadata?.name ?? '') || (s.user.email ?? '').split('@')[0];

function Shell() {
  const { styles, c, dark } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [onboardedNow, setOnboardedNow] = useState(false);
  const lock = useAppLock();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // A different person logging in on the same phone starts fresh.
  useEffect(() => setOnboardedNow(false), [session?.user.id]);

  async function finishOnboarding() {
    await supabase.auth.updateUser({ data: { onboarded: true } });
    setOnboardedNow(true);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {!ready || !lock.loaded ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.green} />
        </View>
      ) : session && lock.enabled && lock.locked ? (
        <Lock onUnlock={lock.unlock} />
      ) : session && !onboardedNow && !session.user.user_metadata?.onboarded ? (
        <Onboarding name={nameOf(session)} onDone={finishOnboarding} />
      ) : session ? (
        <Main
          email={session.user.email ?? ''}
          name={nameOf(session)}
          avatar={String(session.user.user_metadata?.avatar ?? '')}
          lockEnabled={lock.enabled}
          onToggleLock={lock.setEnabled}
        />
      ) : (
        <Login />
      )}
    </SafeAreaView>
  );
}

type Tab = 'overview' | 'activity' | 'goals' | 'more';
const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: 'overview', label: 'Overview', icon: 'home-outline' },
  { key: 'activity', label: 'Activity', icon: 'receipt-text-outline' },
  { key: 'goals', label: 'Goals', icon: 'target' },
  { key: 'more', label: 'More', icon: 'cog-outline' },
];

function Main({
  email, name, avatar, lockEnabled, onToggleLock,
}: {
  email: string;
  name: string;
  avatar?: string;
  lockEnabled: boolean;
  onToggleLock: (on: boolean) => Promise<string | null>;
}) {
  const { styles, c } = useTheme();
  const [tab, setTab] = useState<Tab>('overview');
  const { month, setMonth, cats, tx, prevSpent, goals, challenges, recurring, dates, loading, error, reload } = useData();
  const first = name ? name.charAt(0).toUpperCase() + name.slice(1) : '';

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={c.green} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={[styles.btn, { paddingHorizontal: 24 }]} onPress={reload}>
          <Text style={styles.btnText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const title =
    tab === 'overview'
      ? `${greeting()}${first ? ', ' + first : ''} 👋`
      : TABS.find((t) => t.key === tab)?.label;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.h1} numberOfLines={1}>
          {title}
        </Text>
        <Pressable onPress={() => setTab('more')} accessibilityLabel="Your profile">
          <Avatar name={name} avatar={avatar} size={38} />
        </Pressable>
      </View>
      {(tab === 'overview' || tab === 'activity') && <MonthBar month={month} onChange={setMonth} />}

      <View style={{ flex: 1 }}>
        {tab === 'overview' && (
          <Overview cats={cats} tx={tx} dates={dates} month={month} prevSpent={prevSpent} reload={reload} onAdd={() => setTab('activity')} />
        )}
        {tab === 'activity' && <Activity cats={cats} tx={tx} month={month} reload={reload} />}
        {tab === 'goals' && <GoalsTab goals={goals} challenges={challenges} reload={reload} />}
        {tab === 'more' && (
          <More
            email={email}
            name={name}
            avatar={avatar}
            month={month}
            cats={cats}
            tx={tx}
            recurring={recurring}
            reload={reload}
            lockEnabled={lockEnabled}
            onToggleLock={onToggleLock}
          />
        )}
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={styles.tab} onPress={() => setTab(t.key)} accessibilityLabel={t.label}>
            <View style={[styles.tabPill, tab === t.key && styles.tabPillOn]}>
              <Icon name={t.icon} size={22} color={tab === t.key ? c.green : c.mute} />
            </View>
            <Text style={tab === t.key ? styles.tabTextOn : styles.tabText}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
