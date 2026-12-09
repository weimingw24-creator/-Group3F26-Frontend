/**
 * Signed-in account, kept across app restarts.
 *
 * Talks to the backend `/api/auth/login` endpoint: stores the returned session
 * token and the `user` profile (`driverId`, `fullName`, `email`, `role`).
 * Sign-out calls `/api/auth/logout` before clearing local state.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, type AuthUser } from './api';

const TOKEN_KEY = 'driverpulse.token';
const USER_KEY = 'driverpulse.user';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet([TOKEN_KEY, USER_KEY])
      .then(([tokenEntry, userEntry]) => {
        setToken(tokenEntry[1]);
        setUser(userEntry[1] ? (JSON.parse(userEntry[1]) as AuthUser) : null);
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      token,
      user,
      ready,
      signIn: async (email, password) => {
        const res = await api.login(email.trim(), password);
        setToken(res.token);
        setUser(res.user);
        await AsyncStorage.multiSet([
          [TOKEN_KEY, res.token],
          [USER_KEY, JSON.stringify(res.user)],
        ]).catch(() => undefined);
      },
      signOut: async () => {
        if (token) {
          try {
            await api.logout(token);
          } catch {
            // session may already be expired; clear local state anyway
          }
        }
        setToken(null);
        setUser(null);
        await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]).catch(() => undefined);
      },
    }),
    [token, user, ready],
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
