import { Text, View } from 'react-native';
import { Icon, IconName } from './Icon';

export const AVATAR_ICONS: { key: string; icon: IconName }[] = [
  { key: 'sprout', icon: 'sprout' },
  { key: 'rocket', icon: 'rocket-launch' },
  { key: 'star', icon: 'star' },
  { key: 'heart', icon: 'heart' },
  { key: 'fire', icon: 'fire' },
  { key: 'trophy', icon: 'trophy' },
  { key: 'paw', icon: 'paw' },
  { key: 'coffee', icon: 'coffee' },
];
export const AVATAR_COLORS = ['#0E7C66', '#C9821A', '#4A6FA5', '#C0453A', '#7A5C99', '#2E9CA6'];

// Stored in the user's profile as "iconKey:colorIndex", for example "rocket:2".
// "initial:0" (or nothing) shows the first letter of the name.
export function parseAvatar(v?: string) {
  const [key, ci] = (v ?? '').split(':');
  return { key: key || 'initial', colorIndex: Number(ci) >= 0 && Number(ci) < AVATAR_COLORS.length ? Number(ci) : 0 };
}

export default function Avatar({ name, avatar, size = 40 }: { name: string; avatar?: string; size?: number }) {
  const { key, colorIndex } = parseAvatar(avatar);
  const found = AVATAR_ICONS.find((a) => a.key === key);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: AVATAR_COLORS[colorIndex],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {found ? (
        <Icon name={found.icon} size={size * 0.55} color="#FFFFFF" />
      ) : (
        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: size * 0.45 }}>
          {(name || '?').charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}
