import { StyleSheet } from 'react-native';

export const light = {
  dark: false,
  bg: '#F6F4EF',
  card: '#FFFFFF',
  ink: '#1B2B26',
  mute: '#6B7A74',
  line: '#E7E3DA',
  green: '#0E7C66',
  onGreen: '#FFFFFF',
  soft: '#E3F2EC',
  hero: '#0B5F4E',
  warn: '#C9821A',
  bad: '#C0453A',
  track: '#ECE8DF',
};
export type Palette = typeof light;

export const darkP: Palette = {
  dark: true,
  bg: '#0E1512',
  card: '#17211D',
  ink: '#EAF1EE',
  mute: '#93A39C',
  line: '#26332E',
  green: '#3FBF9F',
  onGreen: '#0B1511',
  soft: '#1C2E28',
  hero: '#134E41',
  warn: '#E0A64A',
  bad: '#E27B67',
  track: '#243230',
};

export const COL = ['#0E7C66', '#C9821A', '#4A6FA5', '#C0453A', '#7A5C99', '#2E9CA6', '#8A9A3B', '#6B7A75'];

export function makeStyles(c: Palette) {
  const lift = c.dark
    ? { borderWidth: 1, borderColor: c.line }
    : { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 };

  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },

    // login
    loginWrap: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
    logo: { width: 64, height: 64, borderRadius: 20, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
    logoText: { fontSize: 32 },
    brand: { fontSize: 34, fontWeight: '800', color: c.ink, letterSpacing: -0.5 },
    tagline: { fontSize: 16, color: c.mute, marginBottom: 8 },

    // inputs and buttons
    input: { backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 14, fontSize: 16, color: c.ink },
    bigAmount: { backgroundColor: c.bg, borderRadius: 14, padding: 14, fontSize: 34, fontWeight: '700', textAlign: 'center', color: c.ink },
    btn: { backgroundColor: c.green, borderRadius: 12, padding: 15, alignItems: 'center' },
    btnGhost: { borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 14, alignItems: 'center' },
    btnText: { color: c.onGreen, fontWeight: '700', fontSize: 16 },
    btnGhostText: { color: c.ink, fontWeight: '500', fontSize: 16 },
    link: { color: c.green, textAlign: 'center', marginTop: 8, fontSize: 15, fontWeight: '600' },
    error: { color: c.bad },

    // layout
    content: { padding: 16, paddingBottom: 96, gap: 14 },
    header: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    h1: { fontSize: 26, fontWeight: '800', color: c.ink, letterSpacing: -0.3, flexShrink: 1 },
    card: { backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 10, ...lift },
    h2: { fontSize: 18, fontWeight: '700', color: c.ink },
    text: { color: c.ink, fontSize: 16 },
    strong: { color: c.ink, fontSize: 16, fontWeight: '600' },
    muted: { color: c.mute, fontSize: 14, lineHeight: 20 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },

    // hero
    hero: { backgroundColor: c.hero, borderRadius: 24, padding: 20, overflow: 'hidden', gap: 4 },
    heroCircle1: { position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.07)' },
    heroCircle2: { position: 'absolute', right: 40, bottom: -50, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.05)' },
    heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    heroBig: { color: '#fff', fontSize: 40, fontWeight: '800', letterSpacing: -0.5 },
    heroRow: { flexDirection: 'row', gap: 20, marginTop: 2 },
    heroSmall: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
    heroNote: { color: '#fff', fontSize: 14, marginTop: 8, lineHeight: 20 },
    heroBar: { height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: 10, overflow: 'hidden' },

    // bars and charts
    bar: { height: 8, borderRadius: 99, backgroundColor: c.track, overflow: 'hidden' },
    stack: { height: 14, borderRadius: 99, overflow: 'hidden', flexDirection: 'row', backgroundColor: c.track },
    dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },

    // segmented control and chips
    seg: { flexDirection: 'row', backgroundColor: c.bg, borderRadius: 12, padding: 3 },
    segBtn: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 10 },
    segBtnOn: { backgroundColor: c.green },
    segText: { color: c.ink },
    segTextOn: { color: c.onGreen, fontWeight: '700' },
    chip: { borderWidth: 1, borderColor: c.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, marginRight: 8, backgroundColor: c.bg },
    chipOn: { backgroundColor: c.green, borderColor: c.green },
    chipText: { color: c.ink },
    chipTextOn: { color: c.onGreen, fontWeight: '700' },
    limit: { width: 110, textAlign: 'right', backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 10, padding: 8, fontSize: 15, color: c.ink },

    // icons and rows
    iconWrap: { width: 42, height: 42, borderRadius: 14, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' },
    iconText: { fontSize: 20 },
    amtIn: { color: c.green, fontWeight: '700', fontSize: 16 },
    amtOut: { color: c.bad, fontWeight: '700', fontSize: 16 },
    xBtn: { paddingHorizontal: 8, paddingVertical: 4 },
    xText: { color: c.mute, fontSize: 22 },

    // empty states
    emptyBox: { alignItems: 'center', padding: 24, gap: 6 },
    emptyIcon: { fontSize: 40 },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: c.ink },
    emptyText: { fontSize: 14, color: c.mute, textAlign: 'center', lineHeight: 20 },

    // tab bar and fab
    tabs: { flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6, paddingBottom: 8 },
    tab: { flex: 1, alignItems: 'center', gap: 2 },
    tabPill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 99 },
    tabPillOn: { backgroundColor: c.soft },
    tabIcon: { fontSize: 20 },
    tabText: { color: c.mute, fontSize: 12, fontWeight: '500' },
    tabTextOn: { color: c.green, fontSize: 12, fontWeight: '700' },
    fab: { position: 'absolute', right: 20, bottom: 20, width: 58, height: 58, borderRadius: 29, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
    fabText: { color: c.onGreen, fontSize: 30, lineHeight: 34, fontWeight: '500' },
  });
}
