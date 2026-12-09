/**
 * Signed-in driver, kept across app restarts.
 *
 * Sprint 2 stopgap: Olawale's AuthService (#52 / #53, PBI #22) isn't merged yet,
 * and until it is the backend treats the X-Auth-Token value as the driver id.
 * So "sign in" here just stores a driver id. When /api/auth/login lands,
 * replace signIn() with a call to it and store the returned token instead.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'driverpulse.token';

interface AuthState {
  token: string | null;
  ready: boolean;
  signIn: (driverId: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => setToken(saved))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      token,
      ready,
      signIn: async (driverId) => {
        const clean = driverId.trim();
        setToken(clean);
        await AsyncStorage.setItem(KEY, clean).catch(() => undefined);
      },
      signOut: async () => {
        setToken(null);
        await AsyncStorage.removeItem(KEY).catch(() => undefined);
      },
    }),
    [token, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

/** For screens inside the signed-in area, where a token is guaranteed. */
export function useToken(): string {
  const { token } = useAuth();
  return token ?? '';
}
