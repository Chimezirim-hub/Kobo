import { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { useTheme } from '../theme';

export type IconName = ComponentProps<typeof MaterialDesignIcons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { c } = useTheme();
  return <MaterialDesignIcons name={name} size={size} color={color ?? c.ink} />;
}

const CAT_ICONS: Record<string, IconName> = {
  Food: 'silverware-fork-knife',
  Transport: 'bus',
  Bills: 'lightning-bolt',
  'Airtime and data': 'cellphone',
  Rent: 'home',
  Health: 'medical-bag',
  Fun: 'party-popper',
  Other: 'dots-horizontal',
  Salary: 'briefcase',
  Business: 'store',
  Gift: 'gift',
  Allowance: 'school',
  'Side hustle': 'arm-flex',
};

// Icon for a category name. Categories you add yourself get a tag icon.
export function CatIcon({ name, size = 22, color }: { name: string; size?: number; color?: string }) {
  return <Icon name={CAT_ICONS[name] ?? 'tag'} size={size} color={color} />;
}

// A card heading with a small icon in front of it.
export function CardTitle({ icon, children }: { icon: IconName; children: string }) {
  const { styles, c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} size={22} color={c.green} />
      <Text style={styles.h2}>{children}</Text>
    </View>
  );
}
