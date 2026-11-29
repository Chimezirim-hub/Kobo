import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const KEY = 'kobo-app-lock';
const GRACE_MS = 30_000; // leaving the app for less than this does not relock it

export function useAppLock() {
  const [loaded, setLoaded] = useState(false);
  const [enabled, setEnabledState] = useState(false);
  const [locked, setLocked] = useState(false);
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const on = v === '1';
        setEnabledState(on);
        setLocked(on);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        if (leftAt.current === null) leftAt.current = Date.now();
      } else if (state === 'active') {
        if (leftAt.current !== null && Date.now() - leftAt.current > GRACE_MS) setLocked(true);
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Kobo' });
    if (r.success) setLocked(false);
    return r.success;
  }, []);

  // Returns an error message, or null on success.
  const setEnabled = useCallback(async (on: boolean): Promise<string | null> => {
    if (on) {
      const level = await LocalAuthentication.getEnrolledLevelAsync();
      if (level === LocalAuthentication.SecurityLevel.NONE) {
        return 'Set up a fingerprint, face unlock or screen PIN in your phone’s settings first, then try again.';
      }
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on app lock' });
      if (!r.success) return 'We couldn’t confirm it was you, so app lock stays off.';
    }
    try {
      await AsyncStorage.setItem(KEY, on ? '1' : '0');
    } catch {}
    setEnabledState(on);
    setLocked(false);
    return null;
  }, []);

  return { loaded, enabled, locked, unlock, setEnabled };
}
