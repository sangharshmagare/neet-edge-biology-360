# Phase 4 quality and release audit

Audit date: 2027-01-02
Branch: `main`

## Scope

Phase 4 covers responsive/mobile quality, accessibility, runtime performance, authentication/data-access security, automated regression checks, and release-risk documentation. This audit distinguishes source-level evidence from checks that require a real browser or the connected Supabase project.

## Repository architecture inspected

- `index.html`: 5,826 lines; app shell, navigation, dashboards, NCERT/learning views, test interfaces, auth modal, and embedded UI styles.
- `app.js`: 14,024 lines / about 2.34 MB; application state, local account compatibility, practice/mock workflows, analytics, cloud sync, diagram rendering, and navigation.
- `ncert-data.js`: about 1.14 MB; embedded learning and question content.
- `styles.css`: 3,189 lines; primary Midnight Black/Violet UI and component styles.
- `frontend/`: Supabase auth/client/workspace, local password compatibility, guest isolation, NCERT storage/PDF.js reader, PWA and unit/browser tests.
- `service-worker.js`: same-origin app-shell cache; Supabase Auth, REST, and Storage paths are intentionally network-only.
- `supabase/migrations/`: student-owned row access hardening, six-digit student ID generation, and private student workspace RLS.

## Phase 4 changes in this release

- Weekly activity is now exposed as a semantic list. Each daily test bar has a screen-reader label with completed tests, questions attempted, and study minutes.
- The chart's decorative fill is hidden from assistive technology; the meaningful summary remains available in text.
- Narrow mobile layouts keep seven daily columns at a readable minimum width and allow horizontal scrolling within the chart instead of compressing labels to tiny text.
- Added regression tests for the weekly analytics calculation, accessibility semantics, narrow-screen chart sizing, owner-scoped cloud workspace access, service-worker network-only exclusions, and explicit OMR/rank-estimation limitations.
- Fixed a guest-mode isolation bug: the app previously cleared the guest session marker before the Supabase restore routine ran, allowing a cached cloud session to replace a guest session after refresh. The app now preserves the guest marker, skips automatic cloud-session restoration while guest mode is active, and clears the guest URL/session marker only after an explicit local or cloud login.
- Fixed PDF reader races when switching chapters or leaving the reader during an in-flight download. Stale documents are discarded and the newest selected chapter is opened; cancelled render cleanup can no longer delete a newer page-render task.
- Added regression tests for guest/cloud session isolation and PDF reader race conditions.
- Existing visible keyboard focus and reduced-motion styles were confirmed in the main/responsive CSS.

## Security review findings

### Positive controls found

- Browser configuration contains a Supabase publishable key, not a service-role/secret key.
- Student workspace data is keyed by authenticated user ID and protected by owner-only SELECT/INSERT/UPDATE/DELETE RLS policies.
- Profile, progress, test, and question-attempt migrations use `auth.uid()` ownership checks and matching `WITH CHECK` clauses for writes.
- Guest workspace state is held in page memory and guest-scoped cleanup removes unscoped guest records on refresh.
- The service worker does not cache Supabase Auth, REST, or Storage requests.
- Legacy local password verifiers use PBKDF2-SHA256 with per-password random salts. This protects stored verifiers against cheap offline guessing but is not server-side authentication.

### Risks and deployment dependencies

- The old local username/password compatibility path remains in the large main app alongside Supabase Auth. LocalStorage is user-editable and must not be treated as a security boundary. Cloud accounts should use Supabase Auth.
- Phone number metadata is user-editable and must never be used as proof of phone verification or for authorization. The main app's OTP flow calls `signInWithOtp` and `verifyOtp`; keep that verified flow as the only proof of phone ownership.
- The live Supabase project was inspected directly: `ncert-pdfs` is a private bucket, PDF-only, capped at 70 MiB, with 32 PDF objects and two SELECT policies (authenticated and anon guest readers). The three corresponding Storage migration files have now been restored to Git. The anon SELECT policy intentionally permits guest reads for this public textbook catalogue; the bucket is not student-only at the object-policy layer.
- The live migration history still contains older registration/profile migrations whose original SQL files are not all represented in the repository. Keep the live migration history and repository migration set reconciled before rebuilding the database from scratch.
- Supabase project settings (email confirmation, Google provider credentials, SMS provider/DLT setup, leaked-password protection, redirect allowlist, and Data API exposure) are external dashboard state and cannot be proven from repository files.
- The profile schema's complete baseline migration is not in this repository snapshot. Review all deployed policies and grants, not only the three migrations tracked here.
- Student workspaces are stored as one JSON snapshot per student. This is simple and owner-scoped, but large snapshots and concurrent writes may eventually need versioning, conflict handling, or normalized tables.
- Supabase Auth currently reports two dashboard-level warnings: leaked-password protection is disabled, and email OTP length is below the recommended 8 digits. These settings are outside the checked-in frontend code and were not changed by this repository patch; enable leaked-password protection and raise email OTP length in Supabase Auth settings.

## Performance review

- The primary `app.js` and `index.html` are unusually large, and NCERT data is embedded in a separate large JS payload. This increases initial parse/compile and memory costs on lower-end Android devices.
- Supabase flagged three missing foreign-key indexes on `question_attempts(test_attempt_id)`, `question_attempts(user_id)`, and `test_attempts(user_id)`. These indexes were applied to the live project and added as a tracked migration. The advisor may label them unused until test-attempt rows accumulate.
- Static scan found 80 `innerHTML` assignments in `app.js`, including dynamic templates. Several known question/NCERT paths use `escapeHtml`, and no `eval`/`new Function` usage was found, but there is no single centralized safe-rendering boundary. Keep user-entered text and third-party AI output out of raw HTML interpolation; continue a targeted XSS review of each dynamic template.
- Chart.js and Three.js are loaded from external CDNs. Their availability is not guaranteed offline; the service worker only caches same-origin app-shell resources.
- Three.js diagram animation loops need lifecycle cleanup when views change. Existing navigation calls `cleanup3DDiagrams()`, but long-session GPU/memory behaviour still requires device profiling.
- The NCERT PDF reader lazy-renders nearby pages with `IntersectionObserver`, cancels off-screen render tasks, and caps canvas pixel ratio. This is a useful safeguard, but private-bucket policy, CDN availability, PDF.js worker loading, and actual Android PDF rendering still require end-to-end validation.
- No production bundle-size budget, Lighthouse CI, or automated Core Web Vitals gate is configured yet.

## Accessibility and responsive review

- Main styles provide visible `:focus-visible` outlines and reduced-motion overrides; responsive styles cover tablet/mobile widths and touch targets.
- Phase 4 weekly activity now has semantic list/bar labels and a readable mobile overflow strategy.
- A complete WCAG 2.2 AA audit has not been performed. Remaining checks include contrast measurements, modal focus trapping/restoration, heading hierarchy, form error association, screen-reader testing, and keyboard operation of complex charts/diagram canvases.
- Browser automation currently uses Desktop Chrome by default and has one 390px mobile auth-modal test. Real Android Chrome, tablet, landscape, zoom at 200%, and keyboard/screen-reader checks remain necessary.

## Test and deployment evidence

- The regression workflow runs syntax checks, Vitest, and Playwright E2E tests.
- Existing workflow runs on the previous Phase 4 parent commit succeeded; a run for the current final commit must complete before release is declared.
- GitHub Pages deployment is separate from source-level tests. Confirm the deployment run and then test the live site, including NCERT PDF opening and Learning Hub navigation.
- Automated checks cannot validate Supabase dashboard settings, private bucket policies, real OTP delivery, cross-device sync, or offline Android behaviour.

## Explicitly out of scope / blocked

- OMR scanning remains unavailable until a validated answer-sheet template and labelled image test corpus exist.
- Rank prediction remains unavailable until a representative, consented cohort dataset and calibration study exist.
- AI doubt mentor uses a third-party public endpoint; do not describe it as private or guaranteed. Obtain user consent and review provider data handling before sending personal or sensitive content.

## Phase 4 exit checklist

- [x] Source-level architecture and security review recorded.
- [x] Guest-session refresh isolation bug fixed.
- [x] PDF reader chapter-switch/render race fixes added.
- [x] Three foreign-key indexes applied and migration tracked.
- [x] Weekly activity semantics and screen-reader labels added.
- [x] Seven-day activity chart mobile readability improved.
- [x] Phase 4 regression tests added.
- [x] Baseline main-branch CI passed for commit `392337485b00be6b6816909ffa2d2282a52bcbb3`; the latest guest/PDF follow-up changes are awaiting a fresh CI run.
- [x] Baseline GitHub Pages deployment succeeded for commit `392337485b00be6b6816909ffa2d2282a52bcbb3`; the latest follow-up deployment is awaiting verification.
- [ ] Real Android/tablet keyboard, contrast, PDF and offline/reconnect checks pass.
- [x] Live Supabase `ncert-pdfs` bucket, object count, MIME/size limits, and SELECT policies verified; the three Storage migration files are now tracked.
- [ ] Supabase Auth dashboard warnings (leaked-password protection and email OTP length) corrected.

Phase 4 is not release-complete until the unchecked external verification items are evidenced. Do not infer them from a successful source test.