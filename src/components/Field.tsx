import { TextInput, TextInputProps } from 'react-native';
import { useTheme } from '../theme';

// A TextInput that picks up the theme's placeholder and cursor colors.
export default function Field(props: TextInputProps) {
  const { c } = useTheme();
  return <TextInput placeholderTextColor={c.mute} selectionColor={c.green} {...props} />;
}
