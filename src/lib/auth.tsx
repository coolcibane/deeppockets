/**
 * Who is signed in.
 *
 * A thin layer over `supabase.auth`, existing for one reason: the session has
 * to be read from the keychain before the app can decide whether to show the
 * login screen or the app, and that read is asynchronous. Every consumer needs
 * the same three states — checking, signed out, signed in — so they are
 * resolved once here rather than in each screen.
 *
 * # Three ways in, because one was not enough
 *
 * A signed-in session reaches this file by three routes, and that redundancy
 * is the fix for a real bug rather than belt-and-braces.
 *
 * Signing in used to take two taps. The first one worked — the network call
 * succeeded and the server issued a session — but the *only* path from there
 * to the screen was `onAuthStateChange`, and at exactly that moment Android's
 * password manager puts a biometric "save this password?" dialog over the app.
 * The app is backgrounded while the event fires, the callback's state update
 * does not reach a screen, and the student is left looking at the login form
 * with a valid session sitting in the keychain. Tapping Sign in again signs
 * them in a second time, this time with nothing on top, and it works — which
 * is what made it look like the biometric was gating the button.
 *
 * So:
 *
 * 1. **The reply.** `signInWithPassword` returns the session in `data`. It was
 *    being thrown away and the listener waited on instead. Taking it means the
 *    first tap is sufficient and nothing has to be delivered later.
 * 2. **Coming back to the foreground.** Whatever put a dialog over the app,
 *    returning from it re-reads the session from the keychain. Anything that
 *    completed while we were not on screen is picked up here.
 * 3. **The listener**, as before, for background token refreshes and for a
 *    sign-out that happens anywhere else.
 *
 * # Auto-refresh follows the app
 *
 * `autoRefreshToken` runs a timer, and supabase-js asks non-browser hosts to
 * start and stop it with the app's own lifecycle — otherwise it keeps firing
 * against a backgrounded app and a handset that has been asleep for hours
 * comes back with a token it never managed to renew.
 */

import type { Session } from '@supabase/supabase-js';
import { AppState, type AppStateStatus } from 'react-native';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { lockAgain, markUnlocked } from './appLock';
import { clearWrongPins } from './pinAttempts';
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

    const adopt = (next: Session | null) => {
      if (!active) return;
      setSession(next);
      setIsLoading(false);
    };

    // The session lives in the keychain across restarts, so the first question
    // on every launch is whether there already is one.
    void supabase.auth.getSession().then(({ data }) => adopt(data.session));

    // Thereafter the client is the authority: it fires on sign-in, sign-out,
    // and on every background token refresh. Mirroring its events is what
    // keeps a silently expired session from leaving a dead screen up.
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => adopt(nextSession)
    );

    /**
     * Route 2: whatever was over us has gone, so ask again.
     *
     * A system dialog — the password manager's save prompt is the one that
     * caused this — backgrounds the app without unmounting it, and anything
     * the auth client finished meanwhile was announced to nobody. Re-reading
     * costs one keychain read per foreground and is the difference between
     * coming back signed in and coming back to the login form.
     */
    const onAppState = (status: AppStateStatus) => {
      if (status !== 'active') {
        supabase.auth.stopAutoRefresh();
        return;
      }
      supabase.auth.startAutoRefresh();
      void supabase.auth.getSession().then(({ data }) => adopt(data.session));
    };

    // Mounted while the app is on screen, so the timer starts now.
    supabase.auth.startAutoRefresh();
    const appState = AppState.addEventListener('change', onAppState);

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
      appState.remove();
      supabase.auth.stopAutoRefresh();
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
       *
       * Route 1: the session comes back in the reply, so it is taken here
       * rather than waited for. See the header — waiting is what made signing
       * in take two taps.
       */
      async signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error !== null) return { error: error.message };

        // The password outranks the PIN, so the lock does not ask for one on
        // top of it — and this is the way back for a forgotten PIN, and for
        // the five-wrong-PINs sign-out, whose count it clears (NFR4).
        markUnlocked('password');
        clearWrongPins();
        if (data.session !== null) {
          setSession(data.session);
          setIsLoading(false);
        }
        return { error: null };
      },

      /**
       * Cleared here too, for the same reason sign-in takes its session from
       * the reply: a dialog over the app during the round trip would leave the
       * student looking at their own Home screen with no session behind it.
       */
      async signOut() {
        lockAgain();
        await supabase.auth.signOut();
        setSession(null);
        setIsLoading(false);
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
