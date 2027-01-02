import { supabase, isSupabaseConfigured } from "./supabase-client.js";

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase is not configured. Check the project URL and publishable key.");
  }
  return supabase;
}

export async function loadStudentWorkspace(userId) {
  const client = requireClient();
  const { data, error } = await client
    .from("student_workspaces")
    .select("workspace, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function saveStudentWorkspace(userId, workspace) {
  const client = requireClient();
  const { data, error } = await client
    .from("student_workspaces")
    .upsert({
      user_id: userId,
      workspace: workspace || {},
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" })
    .select("updated_at")
    .single();
  if (error) throw error;
  return data;
}

export async function ensureStudentProfile(user, profile = {}) {
  const client = requireClient();
  if (!user?.id) throw new Error("A verified Supabase student session is required.");
  const payload = {
    id: user.id,
    full_name: profile.fullName || user.user_metadata?.full_name || user.user_metadata?.name || "",
    target_year: 2027,
    class_level: "12",
    phone: profile.phone || user.user_metadata?.phone || null
  };
  const { data, error } = await client
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("id, full_name, target_year, class_level, phone, student_id")
    .single();
  if (error) throw error;
  return data;
}

export async function getSignedInStudent() {
  const client = requireClient();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  return data.user || null;
}

export async function signInWithGoogle(redirectTo) {
  const client = requireClient();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, queryParams: { prompt: "select_account" } }
  });
  if (error) throw error;
  return data;
}

export async function signOutCloudStudent() {
  const client = requireClient();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}
