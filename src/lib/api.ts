import { supabase } from './supabase';
import { isoDaysAgo } from './format';

export type TxType = 'in' | 'out';

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string;
  occurred_on: string; // YYYY-MM-DD
}
export interface Category { id: string; name: string; budget_limit: number | null }
export interface Goal {
  id: string; name: string; target_amount: number; saved_amount: number; due_on: string | null;
}
export interface Recurring {
  id: string; type: TxType; amount: number; category: string; note: string; day_of_month: number;
}

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

const num = (v: unknown) => Number(v);

/* ---------- Auth ---------- */
export async function signUp(email: string, password: string, name: string) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
  if (error) throw new Error(error.message);
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

/* ---------- Transactions ---------- */
export async function listTransactions(month: string): Promise<Transaction[]> {
  const [y, m] = month.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const rows = unwrap(
    await supabase
      .from('transactions')
      .select('id,type,amount,category,note,occurred_on')
      .gte('occurred_on', `${month}-01`)
      .lt('occurred_on', next)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false })
  );
  return rows.map((r) => ({ ...r, amount: num(r.amount) }));
}

export const addTransaction = async (t: Omit<Transaction, 'id'>) =>
  unwrap(await supabase.from('transactions').insert(t).select().single());

export const deleteTransaction = async (id: string) =>
  unwrap(await supabase.from('transactions').delete().eq('id', id));

/* ---------- Categories and budgets ---------- */
export async function listCategories(): Promise<Category[]> {
  const rows = unwrap(
    await supabase.from('categories').select('id,name,budget_limit').order('created_at')
  );
  return rows.map((r) => ({ ...r, budget_limit: r.budget_limit == null ? null : num(r.budget_limit) }));
}

export const addCategory = async (name: string) =>
  unwrap(await supabase.from('categories').insert({ name: name.trim() }).select().single());

export const setBudget = async (id: string, limit: number | null) =>
  unwrap(await supabase.from('categories').update({ budget_limit: limit }).eq('id', id));

export async function deleteCategory(cat: Category) {
  const { count, error } = await supabase
    .from('transactions').select('id', { count: 'exact', head: true }).eq('category', cat.name);
  if (error) throw new Error(error.message);
  if ((count ?? 0) > 0) throw new Error('This category has transactions. Delete those first.');
  unwrap(await supabase.from('categories').delete().eq('id', cat.id));
}

/* ---------- Goals ---------- */
export async function listGoals(): Promise<Goal[]> {
  const rows = unwrap(
    await supabase.from('goals').select('id,name,target_amount,saved_amount,due_on').order('created_at')
  );
  return rows.map((r) => ({ ...r, target_amount: num(r.target_amount), saved_amount: num(r.saved_amount) }));
}

export const addGoal = async (g: { name: string; target_amount: number; due_on: string | null }) =>
  unwrap(await supabase.from('goals').insert(g).select().single());

export const addToGoal = async (goalId: string, amount: number) =>
  unwrap(await supabase.rpc('add_to_goal', { p_goal: goalId, p_amount: amount }));

export const deleteGoal = async (id: string) =>
  unwrap(await supabase.from('goals').delete().eq('id', id));

/* ---------- Recurring ---------- */
export async function listRecurring(): Promise<Recurring[]> {
  const rows = unwrap(
    await supabase.from('recurring').select('id,type,amount,category,note,day_of_month').order('created_at')
  );
  return rows.map((r) => ({ ...r, amount: num(r.amount) }));
}

export const addRecurring = async (r: Omit<Recurring, 'id'>) =>
  unwrap(await supabase.from('recurring').insert(r).select().single());

export const deleteRecurring = async (id: string) =>
  unwrap(await supabase.from('recurring').delete().eq('id', id));

export const applyRecurring = async (): Promise<number> =>
  unwrap(await supabase.rpc('apply_recurring')) as number;

/* ---------- Account deletion ---------- */
// Deletes the account and all its data, then clears the local session.
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw new Error(error.message);
  await supabase.auth.signOut({ scope: 'local' });
}

/* ---------- Streaks ---------- */
// The distinct dates (YYYY-MM-DD) on which the user logged something recently.
export async function listActivityDates(days = 70): Promise<string[]> {
  const rows = unwrap(
    await supabase.from('transactions').select('occurred_on').gte('occurred_on', isoDaysAgo(days))
  );
  return Array.from(new Set(rows.map((r) => r.occurred_on as string)));
}

/* ---------- Search ---------- */
export async function searchTransactions(q: string): Promise<Transaction[]> {
  // Remove characters that have a special meaning inside a PostgREST filter.
  const clean = q.replace(/[,()%*\\]/g, ' ').trim();
  if (!clean) return [];
  let filter = `note.ilike.%${clean}%,category.ilike.%${clean}%`;
  if (/^\d+(\.\d+)?$/.test(clean)) filter += `,amount.eq.${clean}`;
  const rows = unwrap(
    await supabase
      .from('transactions')
      .select('id,type,amount,category,note,occurred_on')
      .or(filter)
      .order('occurred_on', { ascending: false })
      .limit(100)
  );
  return rows.map((r) => ({ ...r, amount: num(r.amount) }));
}

/* ---------- Savings challenges ---------- */
export interface Challenge {
  id: string;
  name: string;
  unit: 'day' | 'week';
  periods: number;
  mode: 'fixed' | 'step';
  base_amount: number;
  done: number[];
}

export async function listChallenges(): Promise<Challenge[]> {
  const rows = unwrap(
    await supabase
      .from('challenges')
      .select('id,name,unit,periods,mode,base_amount,done')
      .order('created_at')
  );
  return rows.map((r) => ({ ...r, base_amount: num(r.base_amount) })) as Challenge[];
}

export const addChallenge = async (c: Omit<Challenge, 'id' | 'done'>) =>
  unwrap(await supabase.from('challenges').insert(c).select().single());

export const updateChallengeDone = async (id: string, done: number[]) =>
  unwrap(await supabase.from('challenges').update({ done }).eq('id', id));

export const deleteChallenge = async (id: string) =>
  unwrap(await supabase.from('challenges').delete().eq('id', id));

/* ---------- Profile ---------- */
export async function updateProfile(name: string, avatar: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { name, avatar } });
  if (error) throw new Error(error.message);
}
