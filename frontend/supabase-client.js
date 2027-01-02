/**
 * NEET EDGE 2027 — Supabase client
 *
 * Configure the two public values in frontend/config.js:
 *   window.NEET_EDGE_SUPABASE_URL
 *   window.NEET_EDGE_SUPABASE_PUBLISHABLE_KEY
 *
 * Never put a Supabase secret/service-role key in browser code.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const url = window.NEET_EDGE_SUPABASE_URL || "";
const publishableKey = window.NEET_EDGE_SUPABASE_PUBLISHABLE_KEY || "";

export const isSupabaseConfigured = Boolean(url && publishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export async function signUpStudent({ email, password, fullName, phone }) {
  if (!supabase) throw new Error("Supabase is not configured. Add the Project URL and Publishable Key in frontend/config.js.");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
  if (error) throw error;
  return data;
}

export async function signInStudent({ email, password }) {
  if (!supabase) throw new Error("Supabase is not configured. Add the Project URL and Publishable Key in frontend/config.js.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOutStudent() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentStudent() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function saveStudentProfile(user, profile = {}) {
  if (!supabase || !user) throw new Error("A signed-in student is required.");
  const { data, error } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: profile.fullName || user.user_metadata?.full_name || "",
    target_year: 2027,
    class_level: profile.classLevel || "12",
    phone: profile.phone || user.user_metadata?.phone || null
  }).select().single();
  if (error) throw error;
  return data;
}

export function watchAuthState(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => callback(event, session?.user || null));
  return () => data.subscription.unsubscribe();
}
