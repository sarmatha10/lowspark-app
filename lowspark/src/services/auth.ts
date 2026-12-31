import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export type AuthResult =
  | { ok: true; session: Session | null; message: string }
  | { ok: false; message: string };

export const isSupabaseAuthConfigured =
  Boolean(supabaseUrl) && Boolean(supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseAuthConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storage: {
          getItem: (key: string) => Storage.getItem(key),
          setItem: (key: string, value: string) =>
            Storage.setItem(key, value),
          removeItem: (key: string) => Storage.removeItem(key),
        },
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export async function registerWithEmail(
  email: string,
  password: string,
): Promise<AuthResult> {
  if (!supabase) {
    return {
      ok: false,
      message: 'Supabase auth is not configured. Continue as guest.',
    };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    session: data.session,
    message: data.session
      ? 'Account created and signed in.'
      : 'Check your email to confirm the account.',
  };
}

export async function loginWithEmail(
  email: string,
  password: string,
): Promise<AuthResult> {
  if (!supabase) {
    return {
      ok: false,
      message: 'Supabase auth is not configured. Continue as guest.',
    };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    session: data.session,
    message: 'Signed in successfully.',
  };
}

export async function logoutOfSupabase(): Promise<AuthResult> {
  if (!supabase) {
    return { ok: true, session: null, message: 'Guest mode active.' };
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true, session: null, message: 'Signed out.' };
}

export async function getSupabaseSession(): Promise<Session | null> {
  if (!supabase) {
    return null;
  }
  const { data } = await supabase.auth.getSession();
  return data.session;
}
