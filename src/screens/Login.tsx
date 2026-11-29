import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Field from '../components/Field';
import { signIn, signUp } from '../lib/api';
import { ART } from '../art';
import { useTheme } from '../theme';

export default function Login() {
  const { styles, c } = useTheme();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function submit() {
    setMsg('');
    if (mode === 'up' && !name.trim()) {
      setMsg('Tell us your first name so we can greet you properly.');
      return;
    }
    if (!email.trim() || password.length < 6) {
      setMsg('Enter your email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'up') await signUp(email.trim(), password, name.trim());
      else await signIn(email.trim(), password);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.loginWrap} keyboardShouldPersistTaps="handled">
      <Image source={ART.logo} style={{ width: 70, height: 88 }} resizeMode="contain" />
      <Text style={styles.brand}>Kobo</Text>
      <Text style={styles.tagline}>
        {mode === 'in' ? 'Welcome back. Let’s see how you’re doing.' : 'Know where your money goes, and save for what matters.'}
      </Text>

      {mode === 'up' && (
        <Field style={[styles.input, { backgroundColor: c.card }]} placeholder="First name" value={name} onChangeText={setName} />
      )}
      <Field
        style={[styles.input, { backgroundColor: c.card }]}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <View style={styles.row}>
        <Field
          style={[styles.input, { flex: 1, backgroundColor: c.card }]}
          placeholder="Password"
          secureTextEntry={!show}
          value={password}
          onChangeText={setPassword}
        />
        <Pressable onPress={() => setShow(!show)} accessibilityLabel="Show or hide password">
          <Text style={{ color: c.green, fontWeight: '600' }}>{show ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>

      {msg ? <Text style={styles.error}>{msg}</Text> : null}

      <Pressable style={styles.btn} onPress={submit} disabled={busy}>
        <Text style={styles.btnText}>{busy ? 'Please wait...' : mode === 'in' ? 'Log in' : 'Create my account'}</Text>
      </Pressable>
      <Pressable onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>
        <Text style={styles.link}>{mode === 'in' ? 'New here? Create an account' : 'Have an account? Log in'}</Text>
      </Pressable>
    </ScrollView>
  );
}
