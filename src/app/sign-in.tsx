import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { Button, Card, ErrorText, Field, styles } from '../components/ui';
import { API_URL } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <Text style={[styles.title, { fontSize: 26, marginTop: 24 }]}>DriverPulse</Text>
        <Text style={styles.muted}>Sign in to manage your vehicles and record trips.</Text>
        <Card>
          <Field
            label="Email"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="employee@conestoga.ca"
            returnKeyType="next"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            placeholder="••••••••"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <ErrorText message={error} />
          <Button title="Sign in" onPress={submit} busy={busy} />
        </Card>
        <Text style={styles.muted}>Server: {API_URL}</Text>
      </View>
    </KeyboardAvoidingView>
  );
}
