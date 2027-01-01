# Supabase setup for NEET EDGE 2027

## 1. Add the public project values

Open the Supabase project's **Connect** dialog and copy:
- Project URL
- Publishable key (starts with `sb_publishable_`)

Add them to `frontend/config.js`:

```js
window.NEET_EDGE_API_BASE = "";
window.NEET_EDGE_SUPABASE_URL = "https://YOUR_PROJECT_REF.supabase.co";
window.NEET_EDGE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_YOUR_PUBLIC_KEY";
```

These are browser/public credentials. Do not use a `sb_secret_` key or service-role key in frontend code.

## 2. Load the configuration before the auth module

The page that uses the Supabase client must load `config.js` as a classic script before importing `supabase-client.js`:

```html
<script src="./config.js"></script>
<script type="module">
  import { supabase, signInStudent, signUpStudent } from "./supabase-client.js";
</script>
```

## 3. Authentication

Email/password authentication is provided by Supabase Auth. If **Confirm email** is enabled in Supabase, a new student must verify their email before signing in.

## 4. Student profile

After successful signup, Supabase creates the auth user. The app can call `saveStudentProfile(user)` after the user is signed in to create/update the matching `public.profiles` row. The profile table must have the RLS policy restricting `id = auth.uid()`.

## 5. Security

- Keep Row Level Security enabled on every student-owned table.
- Never put database passwords, `sb_secret_` keys, or service-role keys in browser code or GitHub.
- The publishable key is not a password. RLS policies are what protect student rows.
- Serve the frontend over HTTP(S), not by opening an HTML file with `file://`.


## 6. Student mobile number

The signup form collects an Indian mobile number and stores it in the Supabase Auth user metadata and the matching `public.profiles.phone` column. Run this once in the Supabase SQL Editor:

```sql
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS phone text;
```

The current signup validates a 10-digit Indian mobile number (it accepts an optional +91 prefix). This stores the number; it does not send or verify an SMS OTP.
