# NEET EDGE 2027 | BIOLOGY 360

A zero-backend, mobile-first **NEET UG 2027 Biology** preparation platform built with embedded official NCERT Class 11 & 12 textbooks, interactive 3D/2D diagrams, a 5,000-MCQ question bank, daily tasks, AI chapter DPPs, and an NCERT AI Mentor.

## Files in This Repository

- `index.html` — Main app shell and semantic page layout
- `styles.css` — Dark glassmorphic UI styles and responsive mobile dock
- `ncert-data.js` — Embedded NCERT Class 11 & 12 chapters, full textbook pages, 76 diagram definitions, chapter analysis, and NEET PYQs
- `app.js` — 5,000-MCQ Question Bank engine, Daily 30-MCQ Task (3 chapters/day), AI Chapter DPP Studio, NTA CBT 90-Q Mock Test, Score Tracker, 3D Three.js Diagram Viewer, and NCERT AI Mentor

## Key Features

- **5,000-MCQ NCERT Question Bank**: NEET PYQs, NTA Statement I & II, Assertion–Reason, NCERT Line Fill-in-the-Blank, and Diagram-based MCQs across all 32 chapters.
- **Daily Task (30 MCQs / Day)**: 3 chapters × 10 MCQs per day across an 11-day full-syllabus revision cycle with `+4 / −1` scoring and streak tracking.
- **NCERT Highlighted Reader & 76 3D/2D Diagrams**: Embedded Class 11 & 12 chapters with interactive Three.js 3D models and labelled 2D SVGs.
- **AI Chapter DPP Decks (32 Chapters)**: 7-slide NCERT revision decks per chapter with inline 16:9 viewer and `.PPTX` download.
- **NCERT AI Mentor**: Shorthand-aware (`HHD`, `MBI`, `PIV`, `SRFP`, etc.), 4-option PYQ/MCQ sets for all 32 chapters, document/image upload (`+` menu with PDF/DOCX/TXT/OCR), and visual flowcharts.

## Deploy Free on GitHub Pages

1. Create a new public GitHub repository (for example, `neet-edge-2027`).
2. Upload all 5 files (`index.html`, `styles.css`, `ncert-data.js`, `app.js`, `README.md`) to the repository root.
3. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
4. Your live site will be available at `https://<your-username>.github.io/<repo-name>/`.


## Supabase Auth and cloud workspace setup

The browser app now uses Supabase Auth for email/password accounts, Google OAuth, and phone OTP. Student study data is stored in the private `public.student_workspaces` table and is protected by owner-only RLS. Guest data remains memory-only. The old username/password accounts remain available as a compatibility path; their data is copied to a cloud account only after the student confirms the import. The old local records are not deleted.

Project configuration:
- Supabase project: `anvqjeosykvkthrsafnz`
- App URL: `https://sangharshmagare.github.io/neet-edge-biology-360/`
- Supabase OAuth callback: `https://anvqjeosykvkthrsafnz.supabase.co/auth/v1/callback`

Required one-time Dashboard configuration:
1. In Authentication → URL Configuration, set the Site URL to the app URL above and add that exact app URL to the Redirect URLs allowlist.
2. In Authentication → Sign In / Providers → Google, enable Google and enter the OAuth Client ID and Client Secret from the Google Cloud OAuth web application. Add the Supabase OAuth callback above to the Google Cloud authorized redirect URIs.
3. For phone OTP, enable Phone auth and configure an SMS provider (Twilio, Vonage, MessageBird, or supported provider). India SMS delivery may require TRAI DLT registration and approved templates. The app displays provider errors rather than pretending an OTP was sent.
4. In Authentication → Security and Protection, enable leaked-password protection.
5. Set email OTP length to at least 8 digits in Auth security settings. This affects the project's email OTP configuration.

Do not put Google OAuth client secrets, SMS provider credentials, or Supabase service-role keys in this repository or browser code. The app only uses the public Supabase publishable key.
