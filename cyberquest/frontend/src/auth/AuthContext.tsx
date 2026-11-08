import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, type AccountType, type Session, type User } from './api';

interface Auth {
  user: User | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, accountType: AccountType) => Promise<void>;
  logout: () => Promise<void>;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    authApi.session().then(value => { if (active) setSession(value); })
      .catch(() => { /* Form submission retries discovery and shows actionable errors. */ })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  // Refresh CSRF/session immediately before each mutation; handle expired sessions.
  async function fresh() { const value = await authApi.session(); setSession(value); return value.csrf_token; }
  return <Context.Provider value={{
    user: session?.user ?? null, loading,
    login: async (email, password) => setSession(await authApi.login(email, password, await fresh())),
    register: async (username, email, password, accountType) => setSession(await authApi.register(username, email, password, accountType, await fresh())),
    logout: async () => { await authApi.logout(await fresh()); setSession(null); },
  }}>{children}</Context.Provider>;
}
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw new Error('AuthProvider is required');
  return auth;
}
