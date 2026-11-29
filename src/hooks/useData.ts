import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyRecurring, listActivityDates, listCategories, listChallenges, listGoals,
  listRecurring, listTransactions,
  Category, Challenge, Goal, Recurring, Transaction,
} from '../lib/api';
import { currentMonth, shiftMonth } from '../lib/format';

export function useData() {
  const [month, setMonth] = useState(currentMonth());
  const [cats, setCats] = useState<Category[]>([]);
  const [tx, setTx] = useState<Transaction[]>([]);
  const [prevSpent, setPrevSpent] = useState(0);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [recurring, setRecurring] = useState<Recurring[]>([]);
  const [dates, setDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    try {
      setError('');
      // Creates this month's recurring items if they are due. Safe to repeat.
      await applyRecurring().catch(() => 0);
      const [c, t, g, r, d, ch, prev] = await Promise.all([
        listCategories(),
        listTransactions(month),
        listGoals(),
        listRecurring(),
        listActivityDates(),
        listChallenges().catch(() => [] as Challenge[]),
        listTransactions(shiftMonth(month, -1)).catch(() => [] as Transaction[]),
      ]);
      if (id !== latest.current) return; // a newer request has taken over
      setCats(c);
      setTx(t);
      setGoals(g);
      setRecurring(r);
      setDates(d);
      setChallenges(ch);
      setPrevSpent(prev.filter((x) => x.type === 'out').reduce((s, x) => s + x.amount, 0));
    } catch (e) {
      if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load your data.');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { month, setMonth, cats, tx, prevSpent, goals, challenges, recurring, dates, loading, error, reload };
}
