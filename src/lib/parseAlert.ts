// Reads a pasted bank alert and pulls out the amount, direction, a note and a likely category.
// It only looks at text the user pasted. The user always confirms the result before saving.
export type ParsedAlert = { type: 'in' | 'out'; amount: number; category?: string; note?: string };

const CUR = '(?:[Nn][Gg][Nn]|₦|\\bN(?=\\s?\\d))';

const OUT_RULES: [RegExp, string][] = [
  [/airtime|\bdata\b|\bmtn\b|\bglo\b|airtel|9mobile|\bvtu\b/i, 'Airtime and data'],
  [/uber|\bbolt\b|indrive|transport|\bfare\b|fuel|petrol/i, 'Transport'],
  [/food|restaurant|chicken|kfc|shoprite|market|bukka|eatery|pizza|suya/i, 'Food'],
  [/\brent\b/i, 'Rent'],
  [/pharmacy|hospital|clinic|\bdrugs?\b/i, 'Health'],
  [/dstv|gotv|startimes|nepa|electric|disco|\bbills?\b|spectranet|\bwifi\b/i, 'Bills'],
];
const IN_RULES: [RegExp, string][] = [
  [/salary|payroll/i, 'Salary'],
  [/allowance|pocket/i, 'Allowance'],
];

export function parseAlert(text: string): ParsedAlert | null {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t) return null;

  // 1. Prefer an amount that is labelled "Amt" or "Amount".
  let raw: string | undefined;
  const labelled = t.match(new RegExp(`(?:amt|amount)\\s*[:\\-]?\\s*${CUR}?\\s*([\\d,]+(?:\\.\\d{1,2})?)`, 'i'));
  if (labelled) {
    raw = labelled[1];
  } else {
    // 2. Otherwise the first currency amount that is not a balance.
    const re = new RegExp(`${CUR}\\s?([\\d,]+(?:\\.\\d{1,2})?)`, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const before = t.slice(Math.max(0, m.index - 14), m.index);
      if (/bal|avail/i.test(before)) continue;
      raw = m[1];
      break;
    }
  }
  if (!raw) return null;
  const amount = Number(raw.replace(/,/g, ''));
  if (!(amount > 0)) return null;

  // Direction: whichever of the two keyword groups shows up first.
  const inIdx = t.search(/\b(credit|credited|cr|received|deposit)\b/i);
  const outIdx = t.search(/\b(debit|debited|dr|purchase|withdraw|withdrawal|sent|payment|paid)\b/i);
  let type: 'in' | 'out' = 'out';
  if (inIdx >= 0 && (outIdx < 0 || inIdx < outIdx)) type = 'in';

  // Note: the description or narration, trimmed.
  let note: string | undefined;
  const d = t.match(
    /(?:desc(?:ription)?|narration|remark)\s*[:\-]\s*(.+?)(?=\s+(?:bal|avail|date|time|amt|amount|acct|account)\b|$)/i
  );
  if (d) note = d[1].trim().slice(0, 60);

  const rules = type === 'in' ? IN_RULES : OUT_RULES;
  const category = rules.find(([re]) => re.test(t))?.[1];

  return { type, amount, category, note };
}
