export function money(n: number): string {
  const r = Math.round(Math.abs(n));
  const s = r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (n < 0 ? '-' : '') + '₦' + s;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthName(): string {
  return MONTHS[new Date().getMonth()];
}

export function monthLabel(): string {
  const d = new Date();
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function daysLeftInMonth(): number {
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return last - d.getDate() + 1;
}

const ICONS: Record<string, string> = {
  Food: '🍲', Transport: '🚌', Bills: '💡', 'Airtime and data': '📱', Rent: '🏠',
  Health: '💊', Fun: '🎉', Other: '✨', Salary: '💼', Business: '🏪', Gift: '🎁', Allowance: '🎓', 'Side hustle': '💪',
};
export const catIcon = (name: string): string => ICONS[name] ?? '🏷️';

// Local date n days ago as YYYY-MM-DD (0 = today).
export function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ---- month helpers (months are "YYYY-MM" strings) ----
export function monthNameOf(ym: string): string {
  return MONTHS[Number(ym.slice(5, 7)) - 1];
}

export function monthLabelOf(ym: string): string {
  return `${monthNameOf(ym)} ${ym.slice(0, 4)}`;
}

export function shiftMonth(ym: string, delta: number): string {
  const d = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function isCurrentMonth(ym: string): boolean {
  return ym === currentMonth();
}
