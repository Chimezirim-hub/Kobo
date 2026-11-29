import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Palette, darkP, light, makeStyles } from './styles';

export type Mode = 'auto' | 'light' | 'dark';
type Ctx = {
  c: Palette;
  styles: ReturnType<typeof makeStyles>;
  mode: Mode;
  dark: boolean;
  setMode: (m: Mode) => void;
};

const ThemeCtx = createContext<Ctx | null>(null);
const KEY = 'kobo-theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<Mode>('auto');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'auto' || v === 'light' || v === 'dark') setModeState(v);
      })
      .catch(() => {});
  }, []);

  const dark = mode === 'dark' || (mode === 'auto' && system === 'dark');

  const value = useMemo<Ctx>(() => {
    const c = dark ? darkP : light;
    return {
      c,
      styles: makeStyles(c),
      mode,
      dark,
      setMode: (m: Mode) => {
        setModeState(m);
        AsyncStorage.setItem(KEY, m).catch(() => {});
      },
    };
  }, [dark, mode]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): Ctx {
  const v = useContext(ThemeCtx);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}
