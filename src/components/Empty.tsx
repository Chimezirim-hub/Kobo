import { Image, ImageSourcePropType, Text, View } from 'react-native';
import { useTheme } from '../theme';

export default function Empty({ art, title, text }: { art: ImageSourcePropType; title: string; text: string }) {
  const { styles } = useTheme();
  return (
    <View style={styles.emptyBox}>
      <Image source={art} style={{ width: 150, height: 150 }} resizeMode="contain" />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}
