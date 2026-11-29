import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Challenge, Goal } from '../lib/api';
import { useTheme } from '../theme';
import Challenges from './Challenges';
import Goals from './Goals';

type Props = { goals: Goal[]; challenges: Challenge[]; reload: () => Promise<void> };

export default function GoalsTab({ goals, challenges, reload }: Props) {
  const { styles } = useTheme();
  const [section, setSection] = useState<'goals' | 'challenges'>('goals');
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={styles.seg}>
          {(['goals', 'challenges'] as const).map((k) => (
            <Pressable key={k} style={[styles.segBtn, section === k && styles.segBtnOn]} onPress={() => setSection(k)}>
              <Text style={section === k ? styles.segTextOn : styles.segText}>{k === 'goals' ? 'Goals' : 'Challenges'}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {section === 'goals' ? <Goals goals={goals} reload={reload} /> : <Challenges challenges={challenges} reload={reload} />}
    </View>
  );
}
