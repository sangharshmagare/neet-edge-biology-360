import {
  isSupabaseConfigured,
  supabase,
  signUpStudent,
  signInStudent,
  signOutStudent,
  getCurrentStudent,
  saveStudentProfile,
  watchAuthState
} from "./supabase-client.js";

const $ = (id) => document.getElementById(id);
const screen = $("authScreen");
const form = $("authForm");
const message = $("authMessage");
const nameWrap = $("authNameWrap");
const nameInput = $("authName");
const phoneWrap = $("authPhoneWrap");
const phoneInput = $("authPhone");
const confirmPasswordWrap = $("authConfirmPasswordWrap");
const confirmPasswordInput = $("authConfirmPassword");
const emailWrap = $("authEmailWrap");
const emailInput = $("authEmail");
const passwordWrap = $("authPasswordWrap");
const passwordInput = $("authPassword");
const submitButton = $("authSubmit");
const loginTab = $("authLoginTab");
const signupTab = $("authSignupTab");
const forgotButton = $("authForgot");
const backLoginButton = $("authBackLogin");
const googleButton = $("authGoogle");

let mode = "login";
let busy = false;
let resetCooldownUntil = 0;
let pendingGoogleUser = null;

function setMessage(text, type = "") {
  message.textContent = text;
  message.className = "auth-message" + (type ? " " + type : "");
}

function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === "signup";
  const recovery = mode === "recovery";
  const phoneOnly = mode === "phone";
  nameWrap.hidden = !signup;
  emailWrap.hidden = recovery || phoneOnly;
  emailInput.required = !(recovery || phoneOnly);
  nameInput.required = signup;
  phoneWrap.hidden = !(signup || phoneOnly);
  phoneInput.required = signup || phoneOnly;
  passwordWrap.hidden = phoneOnly;
  passwordInput.required = !phoneOnly;
  confirmPasswordWrap.hidden = !(signup || recovery);
  confirmPasswordInput.required = signup || recovery;
  confirmPasswordWrap.firstChild.textContent = recovery ? "Confirm new password" : "Confirm password";
  passwordInput.autocomplete = signup || recovery ? "new-password" : "current-password";
  passwordInput.placeholder = recovery ? "New password (at least 8 characters)" : "At least 8 characters";
  loginTab.hidden = recovery || phoneOnly;
  signupTab.hidden = recovery || phoneOnly;
  loginTab.classList.toggle("active", mode === "login");
  signupTab.classList.toggle("active", signup);
  $("authHeading").textContent = phoneOnly ? "Add your mobile number" : recovery ? "Set a new password" : signup ? "Create your student account" : "Welcome back";
  $("authIntro").textContent = phoneOnly ? "Add a mobile number to complete your student profile." : recovery ? "Choose a new password for your NEET EDGE account." : signup
    ? "Use your email and mobile number to create a secure NEET EDGE account."
    : "Sign in to open your Biology workspace.";
  submitButton.textContent = phoneOnly ? "Save mobile number" : recovery ? "Update password" : signup ? "Create account" : "Login";
  forgotButton.hidden = signup || recovery || phoneOnly;
  backLoginButton.hidden = !(recovery || phoneOnly);
  googleButton.hidden = recovery || phoneOnly;
  setMessage("");
}

function lockWorkspace(user) {
  const needsPhone = Boolean(user && !user.user_metadata?.phone);
  const locked = !user || needsPhone;
  document.body.classList.toggle("auth-locked", locked);
  screen.hidden = !locked;
  if (needsPhone) {
    pendingGoogleUser = user;
    setMode("phone");
    return;
  }
  if (user) {
    const profile = document.querySelector(".profile");
    if (profile) {
      const label = profile.querySelector("span");
      if (label) label.textContent = user.user_metadata?.full_name || user.email || "Student";
      let signout = $("studentSignOut");
      if (!signout) {
        signout = document.createElement("button");
        signout.id = "studentSignOut";
        signout.type = "button";
        signout.className = "auth-signout";
        signout.textContent = "Logout";
        profile.append(signout);
        signout.addEventListener("click", async () => {
          signout.disabled = true;
          try { await signOutStudent(); }
          catch (error) { alert("Logout failed: " + error.message); }
          finally { signout.disabled = false; }
        });
      }
    }
  }
}

function setBusy(value) {
  busy = value;
  submitButton.disabled = value;
  submitButton.textContent = value ? "Please wait..." : mode === "phone" ? "Save mobile number" : mode === "recovery" ? "Update password" : mode === "signup" ? "Create account" : "Login";
}

async function initialise() {
  if (!isSupabaseConfigured || !supabase) {
    setMessage("Supabase is not configured. Check frontend/config.js.", "error");
    return;
  }

  try {
    const user = await getCurrentStudent();
    lockWorkspace(user);
  } catch (error) {
    lockWorkspace(null);
    setMessage("Could not verify your session. Please log in again.", "error");
  }

  watchAuthState((_event, user) => {
    lockWorkspace(user);
  });
}

loginTab.addEventListener("click", () => setMode("login"));

googleButton.addEventListener("click", async () => {
  if (!isSupabaseConfigured || !supabase) {
    setMessage("Supabase setup is incomplete. Check the project URL and publishable key.", "error");
    return;
  }
  googleButton.disabled = true;
  googleButton.textContent = "Connecting to Google...";
  try {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { access_type: "offline", prompt: "select_account" } }
    });
    if (error) throw error;
  } catch (error) {
    setMessage(error.message || "Google sign-in could not start.", "error");
    googleButton.disabled = false;
    googleButton.textContent = "Continue with Google";
  }
});
signupTab.addEventListener("click", () => setMode("signup"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  if (!isSupabaseConfigured || !supabase) {
    setMessage("Supabase setup is incomplete. Check the project URL and publishable key.", "error");
    return;
  }

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  setBusy(true);
  setMessage("");

  try {
    if (mode === "phone") {
      const digits = phoneInput.value.replace(/\\D/g, "");
      const indianDigits = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
      if (!/^[6-9]\\d{9}$/.test(indianDigits)) throw new Error("Enter a valid 10-digit Indian mobile number.");
      const phone = "+91" + indianDigits;
      const { data, error } = await supabase.auth.updateUser({ data: { phone } });
      if (error) throw error;
      await saveStudentProfile(data.user, { fullName: data.user.user_metadata?.full_name || data.user.user_metadata?.name || "", phone, classLevel: "12" });
      pendingGoogleUser = null;
      lockWorkspace(data.user);
      setMessage("Mobile number saved. Welcome to NEET EDGE!", "success");
    } else if (mode === "recovery") {
      if (password.length < 8) throw new Error("Use at least 8 characters for the new password.");
      if (password !== confirmPasswordInput.value) throw new Error("Passwords do not match.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      passwordInput.value = "";
      confirmPasswordInput.value = "";
      setMode("login");
      setMessage("Password updated successfully. Log in with your new password.", "success");
    } else if (mode === "signup") {
      const fullName = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      if (!fullName) throw new Error("Enter your full name.");
      const digits = phone.replace(/\D/g, "");
      const indianDigits = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
      if (!/^[6-9]\d{9}$/.test(indianDigits)) throw new Error("Enter a valid 10-digit Indian mobile number.");
      if (password !== confirmPasswordInput.value) throw new Error("Passwords do not match.");
      if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
      const data = await signUpStudent({ email, password, fullName, phone });
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error("An account with this email already exists. Switch to Login and use Forgot password if needed.");
      }
      if (data.user && data.session) {
        try { await saveStudentProfile(data.user, { fullName, phone, classLevel: "12" }); }
        catch (profileError) { console.error("Profile save failed:", profileError); }
        lockWorkspace(data.user);
        setMessage("Account created successfully.", "success");
      } else {
        setMessage("Account created. Check your inbox and verify your email, then log in.", "success");
        setMode("login");
        emailInput.value = email;
      }
    } else {
      const data = await signInStudent({ email, password });
      if (data.user) {
        try {
          await saveStudentProfile(data.user, {
            fullName: data.user.user_metadata?.full_name || "",
            phone: data.user.user_metadata?.phone || "",
            classLevel: "12"
          });
        } catch (profileError) {
          console.error("Profile sync failed:", profileError);
        }
        lockWorkspace(data.user);
        setMessage("Login successful.", "success");
      }
    }
  } catch (error) {
    const raw = error.message || "Authentication failed. Please try again.";
    const lower = raw.toLowerCase();
    if (lower.includes("invalid login credentials")) setMessage("Email or password is incorrect. If you have forgotten the password, use Forgot password once.", "error");
    else if (lower.includes("email rate limit") || lower.includes("over_email_send_rate_limit")) setMessage("Supabase has temporarily limited password-reset emails. Stop retrying and wait before requesting one again.", "error");
    else setMessage(raw, "error");
  } finally {
    setBusy(false);
  }
});

forgotButton.addEventListener("click", async () => {
  if (!isSupabaseConfigured || !supabase) {
    setMessage("Supabase is not configured.", "error");
    return;
  }
  const now = Date.now();
  if (now < resetCooldownUntil) {
    setMessage("Please wait before requesting another reset email. Repeated requests trigger Supabase email limits.", "error");
    return;
  }
  const email = emailInput.value.trim();
  if (!email) {
    setMessage("Enter your email address first, then tap Forgot password.", "error");
    emailInput.focus();
    return;
  }
  forgotButton.disabled = true;
  try {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    resetCooldownUntil = Date.now() + 60000;
    setMessage("Password reset link requested. Check Inbox and Spam. Do not request another link immediately.", "success");
  } catch (error) {
    setMessage(error.message || "Could not send the reset link.", "error");
  } finally {
    forgotButton.disabled = false;
  }
});

backLoginButton.addEventListener("click", () => setMode("login"));

// Supabase redirects password-recovery links back with type=recovery in the URL hash.
if (window.location.hash.includes("type=recovery")) {
  setMode("recovery");
  setMessage("Recovery link detected. Enter and confirm your new password.", "success");
}

if (!window.location.hash.includes("type=recovery")) setMode("login");
initialise();
