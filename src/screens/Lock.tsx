import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { ART } from '../art';
import { useTheme } from '../theme';

export default function Lock({ onUnlock }: { onUnlock: () => Promise<boolean> }) {
  const { styles } = useTheme();
  const [failed, setFailed] = useState(false);

  const run = async () => {
    setFailed(!(await onUnlock()));
  };

  useEffect(() => {
    run();
  }, []);

  return (
    <View style={styles.center}>
      <Image source={ART.lock} style={{ width: 170, height: 170 }} resizeMode="contain" />
      <Text style={styles.h1}>Kobo is locked</Text>
      <Text style={styles.muted}>{failed ? 'That didn’t work. Try again.' : 'Confirm it’s you to continue.'}</Text>
      <Pressable style={[styles.btn, { paddingHorizontal: 28 }]} onPress={run}>
        <Text style={styles.btnText}>Unlock</Text>
      </Pressable>
    </View>
  );
}
