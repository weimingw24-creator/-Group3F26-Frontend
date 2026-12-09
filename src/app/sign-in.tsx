import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { Button, Card, ErrorText, Field, styles } from '../components/ui';
import { API_URL } from '../lib/api';
import { useAuth } from '../lib/auth';

/**
 * Temporary sign-in (see src/lib/auth.tsx). Swap for the real
 * /api/auth/login form once PBI #22 (AuthApiController #53) is merged.
 */
export default function SignInScreen() {
  const { signIn } = useAuth();
  const [driverId, setDriverId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!driverId.trim()) {
      setError('Enter your driver ID.');
      return;
    }
    signIn(driverId);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <Text style={[styles.title, { fontSize: 26, marginTop: 24 }]}>DriverPulse</Text>
        <Text style={styles.muted}>Sign in to manage your vehicles and record trips.</Text>
        <Card>
          <Field
            label="Driver ID"
            value={driverId}
            onChangeText={(t) => {
              setDriverId(t);
              setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="e.g. bashiru"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <ErrorText message={error} />
          <Button title="Sign in" onPress={submit} />
        </Card>
        <Text style={styles.muted}>Server: {API_URL}</Text>
      </View>
    </KeyboardAvoidingView>
  );
}
