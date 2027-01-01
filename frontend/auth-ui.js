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
const emailInput = $("authEmail");
const passwordInput = $("authPassword");
const submitButton = $("authSubmit");
const loginTab = $("authLoginTab");
const signupTab = $("authSignupTab");
const forgotButton = $("authForgot");
const backLoginButton = $("authBackLogin");

let mode = "login";
let busy = false;

function setMessage(text, type = "") {
  message.textContent = text;
  message.className = "auth-message" + (type ? " " + type : "");
}

function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === "signup";
  nameWrap.hidden = !signup;
  nameInput.required = signup;
  phoneWrap.hidden = !signup;
  phoneInput.required = signup;
  confirmPasswordWrap.hidden = !signup;
  confirmPasswordInput.required = signup;
  passwordInput.autocomplete = signup ? "new-password" : "current-password";
  loginTab.classList.toggle("active", mode === "login");
  signupTab.classList.toggle("active", signup);
  $("authHeading").textContent = signup ? "Create your student account" : "Welcome back";
  $("authIntro").textContent = signup
    ? "Use your email to create a secure NEET EDGE account."
    : "Sign in to open your Biology workspace.";
  submitButton.textContent = signup ? "Create account" : "Login";
  forgotButton.hidden = signup;
  backLoginButton.hidden = true;
  setMessage("");
}

function lockWorkspace(user) {
  const locked = !user;
  document.body.classList.toggle("auth-locked", locked);
  screen.hidden = !locked;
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
  submitButton.textContent = value ? "Please wait..." : mode === "signup" ? "Create account" : "Login";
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
    if (mode === "signup") {
      const fullName = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      if (!fullName) throw new Error("Enter your full name.");
      const digits = phone.replace(/\\D/g, "");
      const indianDigits = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
      if (!/^[6-9]\\d{9}$/.test(indianDigits)) throw new Error("Enter a valid 10-digit Indian mobile number.");
      if (password !== confirmPasswordInput.value) throw new Error("Passwords do not match.");
      if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
      const data = await signUpStudent({ email, password, fullName, phone });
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
    setMessage(error.message || "Authentication failed. Please try again.", "error");
  } finally {
    setBusy(false);
  }
});

forgotButton.addEventListener("click", async () => {
  if (!isSupabaseConfigured || !supabase) {
    setMessage("Supabase is not configured.", "error");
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
    setMessage("Password reset link sent. Check your email inbox.", "success");
  } catch (error) {
    setMessage(error.message || "Could not send the reset link.", "error");
  } finally {
    forgotButton.disabled = false;
  }
});

backLoginButton.addEventListener("click", () => setMode("login"));

setMode("login");
initialise();
