# NEET EDGE 2027 — Ecosystem Architecture

## Purpose

Evolve Biology 360 into a secure, modular, AI-assisted NEET learning ecosystem while preserving the current student experience and existing working features.

This is an incremental migration. The current application remains the compatibility baseline until each replacement module passes regression tests.

## Verified baseline (2027-01-01)

- Default branch: `main`.
- Current baseline commit: `5b4639eda937ac0a83dd0659f5a81665a749c09d`.
- Frontend: a large single-page `index.html` plus ES modules under `frontend/`.
- Backend: FastAPI + SQLAlchemy, with a SQLite development default and PostgreSQL deployment configuration.
- Authentication: Supabase Auth email/password and Google OAuth UI; student profile includes a database-generated Student ID.
- Existing frontend tests: Vitest.
- Existing backend tests: pytest.
- Latest observed GitHub Actions run for the baseline commit: successful.

## Important current limitations

1. The FastAPI `/api/submit`, `/api/attempts`, and `/api/mistakes` routes currently do not authenticate or scope records to a student. The backend README correctly warns against public deployment until authorization and per-student isolation are implemented.
2. Most study state is still browser-local. A signed-in account does not yet mean all progress is safely synced across devices.
3. `index.html` is a large monolith. New features should be added as tested modules and integrated gradually, rather than expanding the inline script further.
4. The Student ID is an identifier, not an authentication secret. Do not use it alone to access a student's account or data.

## Target architecture

### Experience layer
- Keep the current responsive Biology 360 experience and navigation.
- Add accessible, mobile-first components and clear loading, empty, error, and offline states.
- Maintain stable routes and compatibility with existing local data keys during migration.

### Domain modules
- `frontend/core/`: shared API client, runtime configuration, error handling, validation, and event contracts.
- `frontend/features/auth/`: authentication and profile lifecycle.
- `frontend/features/learning/`: NCERT chapter mastery, active recall, diagrams, and revision scheduling.
- `frontend/features/testing/`: question sessions, NTA-style navigation, timing, scoring, and review.
- `frontend/features/analytics/`: student-owned performance summaries and weak-topic insights.
- `frontend/features/planner/`: daily targets and adaptive revision plans.

### Data and services
- Supabase Auth for identity.
- PostgreSQL with Row Level Security for student-owned records.
- FastAPI for trusted domain operations that require server-side validation.
- A versioned question/content model with source, verification status, and answer-key review metadata.
- AI features only behind server-side endpoints with rate limits, privacy controls, and explicit source grounding.

## Non-negotiable security rules

- Never expose service-role or secret keys in browser code.
- Every student-owned row must be scoped to the authenticated user and protected by RLS or equivalent server-side authorization.
- Never trust a Student ID, email address, or user-supplied user ID as proof of identity.
- Do not expose global attempts or mistakes endpoints to real students.
- Keep answer keys and explanations out of live-question responses.
- Validate question IDs, submitted options, attempt ownership, and score calculations on the server.
- Do not claim cross-device sync until cloud persistence and restore paths are implemented and tested.

## Incremental delivery plan

### Phase 0 — Baseline and regression protection
- Record the current architecture and security boundaries.
- Run and preserve frontend/backend regression tests.
- Add tests before changing existing behavior.

### Phase 1 — Secure data foundation
- Design student-owned attempt, answer, progress, and revision records.
- Add authenticated request verification and ownership checks.
- Apply least-privilege RLS policies and test cross-student denial.
- Keep legacy/global API routes unavailable to public student traffic until safe replacements exist.

### Phase 2 — Modular frontend foundation
- Extract shared API, state, validation, and error-handling utilities.
- Move one feature at a time from the monolith.
- Preserve existing IDs, localStorage keys, navigation, and user-visible behavior.

### Phase 3 — Biology mastery engine
- Build chapter/topic content models.
- Add NCERT-grounded active recall, diagram drills, and spaced revision.
- Require content provenance and human verification for question answer keys.

### Phase 4 — Advanced examination engine
- Add robust CBT navigation, autosave, timer recovery, review states, and server-side scoring.
- Test edge cases: timeout, refresh, duplicate submission, unanswered questions, and network loss.

### Phase 5 — Performance intelligence
- Add per-student analytics, mistake patterns, weak-topic detection, and transparent score projections.
- Keep predictions labelled as estimates, not guaranteed ranks.

### Phase 6 — AI learning layer and offline support
- Add source-grounded doubt solving and adaptive practice behind protected server endpoints.
- Add offline PWA caching for approved learning content, with explicit sync conflict handling.

## Definition of done for each change

- Existing features continue to work.
- Relevant frontend and backend tests pass.
- Security and ownership tests pass for data-related changes.
- Mobile layout and keyboard/accessibility behavior are checked.
- No secrets or private student data are committed.
- Deployment status is verified from GitHub Actions and the live service before calling a feature deployed.
