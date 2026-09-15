/**
 * Who is signed in.
 *
 * A thin layer over `supabase.auth`, existing for one reason: the session has
 * to be read from the keychain before the app can decide whether to show the
 * login screen or the app, and that read is asynchronous. Every consumer needs
 * the same three states — checking, signed out, signed in — so they are
 * resolved once here rather than in each screen.
 */

import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from './supabase';

interface AuthState {
  /**
   * Null when signed out. Undefined is not used: the difference between "no
   * session" and "not yet known" is carried by `isLoading`, so a consumer
   * cannot accidentally treat the second as the first.
   */
  session: Session | null;
  /** True until the stored session has been read back from the keychain. */
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // The session lives in the keychain across restarts, so the first question
    // on every launch is whether there already is one.
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setIsLoading(false);
    });

    // Thereafter the client is the authority: it fires on sign-in, sign-out,
    // and on every background token refresh. Mirroring its events is what
    // keeps a silently expired session from leaving a dead screen up.
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setIsLoading(false);
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      isLoading,

      /**
       * Returns the error rather than throwing it. A wrong password is an
       * ordinary outcome of a login form, not an exceptional one, and the
       * screen needs the message to put on screen either way.
       */
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return { error: error?.message ?? null };
      },

      async signOut() {
        await supabase.auth.signOut();
      },
    }),
    [session, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
