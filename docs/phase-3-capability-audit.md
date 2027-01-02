# Phase 3 capability audit

Audit date: 2027-01-02
Branch inspected: `main`

This audit records what the current source demonstrates. It does not treat a UI label, a static question bank entry, or an external request as proof of an end-to-end feature.

## Offline PWA and sync

- The app shell and same-origin assets are cached by `service-worker.js`.
- Authentication, REST, and storage paths are excluded from service-worker caching.
- Versioned asset requests are revalidated online and may use an unversioned cache entry only as an offline fallback.
- Signed-in Supabase workspace writes are queued locally and retried after the browser's `online` event.
- Guest/local-only workspaces are excluded from cloud retry.
- Browser-level offline/reconnect behaviour still requires a real device/browser test; source-level CI is not a substitute.

## AI Doubt Mentor

- The current client can call a third-party public endpoint at `text.pollinations.ai/openai`.
- The request includes recent conversation turns (up to 10, truncated per turn) and a prompt with optional NCERT context.
- This is not a first-party or controlled model integration. Availability, retention, processing terms, rate limits, and output quality are not established by this repository.
- Do not describe this as a guaranteed or private AI service. Before expanding it, add a clear user-facing disclosure and explicit consent, review the provider's current terms and data handling, and add a controlled backend/proxy if appropriate.
- The existing online/offline fallback is not proof of safe, reliable end-to-end operation.

## Diagram drills

- The source contains eight authored 2D diagram-based question records with inline SVG and answer explanations.
- These records are included in the cleaned question bank.
- The presence of those records alone does not prove a dedicated interactive diagram-drill workflow, accessibility of diagram labels, or coverage across chapters.
- A dedicated drill should be implemented only after validating the SVG labels, answer keys, chapter mapping, and keyboard/screen-reader behaviour against trusted NCERT material.

## OMR scanner

- No OMR scanner implementation was found in the inspected application source or main HTML.
- A reliable scanner needs camera/image acquisition, sheet-template calibration, perspective correction, bubble detection, confidence thresholds, and a manual review path.
- It is intentionally not simulated or represented as available. A minimum implementation is blocked until a validated sheet template and a test image corpus with known answer keys are supplied.

## Rank estimation

- No rank-prediction implementation was found in the inspected application source or main HTML.
- No real comparative cohort dataset or calibration evidence was established.
- Rank estimation must remain unavailable until a sufficiently representative, consented dataset and validation methodology exist. Do not infer rank from a score alone.

## Remaining Phase 3 validation

- Run the current GitHub Actions workflow after the latest reconnect-sync commits.
- Verify offline launch and reconnect sync in supported browsers/devices, including signed-in and guest accounts.
- Validate any proposed diagram drill against source content before release.
- Keep OMR and rank estimation explicitly blocked rather than displaying fabricated results.
