# NEET EDGE 2027 — Advanced Upgrade Research & Implementation Plan

Date: 2027-01-02
Target branch: `main`
Status: research-backed implementation plan; not a claim that the proposed features are already live.

## Product rule

Correctness and student data safety take priority over feature count. Do not generate or label synthetic questions as official PYQs. Do not enable an AI answer, OMR score, or rank estimate as authoritative until it passes a documented validation gate.

## Baseline observations from the current repository

- The primary app is still a large static application: `app.js` is about 2.34 MB and `index.html` about 1.4 MB.
- Mistake scheduling currently uses fixed intervals (2, 4, 7, 14, 30 days) rather than a memory model.
- A large question array is present in `app.js`; records have IDs, year, chapter, question, options, correct option and explanation. Some labels need careful interpretation: the 2026 cancelled NEET paper is explicitly labelled cancelled and must not be mixed into ordinary live-exam PYQ practice.
- The existing data includes a separate 8-item diagram set. It is not evidence of full diagram-drill coverage.
- The NCERT PDF reader already has lazy rendering and cancellation safeguards, but offline PDF persistence is not established by the app-shell cache.
- The current AI doubt path is a third-party endpoint and does not establish NCERT-grounded answers or a privacy guarantee.
- OMR and rank prediction are not implemented and should remain clearly marked unavailable until validated.

## Upgrade 0 — Question-bank integrity gate (do this first)

### Why
An advanced test engine built on unverified question content only makes incorrect answers look more professional.

### Implementation
1. Add a machine-readable question schema: stable ID, subject, class, chapter, question type, options, answer, explanation, exam, year, paper/shift, source reference, verification status, and reviewer status.
2. Distinguish `official_source_verified`, `answer_key_verified`, `needs_review`, and `unverified`. Never infer source verification from an exam label alone.
3. Add automated checks for duplicate normalized stems, missing options, invalid answer keys, invalid years, empty explanations, chapter mismatch, and duplicate IDs.
4. Keep cancelled / re-exam / regional-paper variants explicitly labelled. Exclude cancelled papers from default exam-mode sets unless the user deliberately selects them.
5. Add a human review workflow for answer-key disputes. Preserve original text and record every correction with reviewer and timestamp.
6. Only show a question as an official PYQ when its source metadata is verified. Otherwise label it as practice content, or exclude it.

### Acceptance criteria
- Every visible official PYQ has a traceable source reference and answer-key status.
- The CI data-quality report has zero schema errors and no unexplained duplicate IDs.
- No AI-generated question enters the official PYQ pool.

## Upgrade 1 — Adaptive revision with FSRS

### Why
Fixed intervals do not adapt to how difficult a particular question is for a particular student.

### Implementation
- Introduce a separate revision module using the maintained `ts-fsrs` package; do not replace the existing scheduler until migration tests pass.
- Map student grades to Again / Hard / Good / Easy only after the student has attempted the question and reviewed the explanation.
- Persist card state and review log per authenticated student. Guest mode must remain memory-only and reset on refresh.
- Store scheduler version, due date, last review, stability, difficulty and review history. Keep the existing `nextReviewAt` field as a backward-compatible fallback during migration.
- Add a NEET deadline policy: surface overdue/high-priority cards before the exam; do not silently discard reviews scheduled beyond the target date.
- Add an export/rollback path so a scheduler migration cannot erase existing mistake history.

### Acceptance criteria
- Deterministic unit tests cover all four grades, timezone boundaries, due-card filtering, duplicate review prevention and old-record migration.
- Cloud persistence is owner-scoped; guest data is not uploaded.
- A/B comparison shows the new scheduler does not reduce review completion or create unreasonable daily loads.

## Upgrade 2 — NCERT-grounded AI tutor (RAG)

### Why
A generic chatbot can confidently answer outside the current NCERT text or invent citations.

### Implementation
1. Extract text from the exact NCERT PDFs already approved for the app. Preserve chapter, section, page and source edition metadata.
2. Chunk by paragraph/section boundaries with modest overlap; avoid arbitrary character slicing where possible.
3. Store chunk text and embeddings in Supabase Postgres with `pgvector`. Choose embedding model and vector dimension together; do not hard-code 768 dimensions until the selected model confirms it.
4. Build a Supabase Edge Function that authenticates the student, rate-limits requests, retrieves relevant chunks, and sends only those chunks to the selected model.
5. Return answer plus citations (chapter, page/section, short supporting excerpt, source edition). If retrieval confidence is weak, say the answer cannot be confirmed from the indexed NCERT corpus.
6. Keep provider keys in Edge Function secrets only. Never ship secret keys to browser code.
7. Add prompt-injection handling: retrieved PDF text is evidence, not instructions. Do not let it override system policy.
8. Obtain clear consent and publish a data-handling notice before sending student prompts to an external model.

### Acceptance criteria
- Citation must resolve to an actual stored NCERT page/section.
- A curated evaluation set measures factual accuracy, citation precision, refusal on unsupported questions and latency.
- No answer is described as NCERT-verified unless a supporting retrieved source is returned.

## Upgrade 3 — Offline-first NCERT PDFs and sync

### Why
Service-worker shell caching does not mean PDFs are available offline.

### Implementation
- Keep small metadata in IndexedDB and PDF bytes in OPFS where supported; use Cache Storage or IndexedDB Blob fallback where OPFS is unavailable.
- Check `navigator.storage.estimate()`; request persistent storage only with a clear user-facing explanation.
- Add explicit per-chapter download controls, progress, checksum/size validation, retry, cancel, and offline availability indicators.
- Implement LRU eviction only for user-downloaded files, never delete an actively opened document, and never evict silently.
- Reconstruct PDF Blob with `application/pdf` MIME metadata when reading OPFS.
- Version cached PDFs by edition/content hash. Keep auth, Supabase REST and Storage requests out of the service-worker cache.
- Make cloud workspace writes idempotent and show pending/synced/failed state; never imply a save succeeded before the server confirms it.

### Acceptance criteria
- Android Chrome tests cover download, offline reopen, low-storage, interrupted download, app restart and reconnect.
- Offline state is visibly distinct from cloud-synced state.
- A PDF is never marked available offline until its bytes are complete and validated.

## Upgrade 4 — Modular performance architecture

### Why
The current monolith increases startup parse/compile and memory pressure, especially on lower-end phones.

### Implementation
- Migrate incrementally to Vite; do not rewrite the full app in one step.
- First extract stable modules: question bank, practice engine, mock engine, PDF reader, analytics and diagram tools.
- Lazy-load Learning Hub, Mock Test, Simulator and heavy diagram dependencies when the relevant tab opens.
- Add bundle budgets and a build report. Set initial JS budget only after measuring real compressed output and Android performance.
- Replace risky dynamic HTML interpolation with DOM construction or centralized escaping helpers; audit third-party and user-generated strings first.
- Pin external dependency versions and self-host/cache critical assets where licensing permits. Provide graceful fallback if charts/3D libraries fail to load.

### Acceptance criteria
- Existing tab, auth, guest reset, PDF and cloud-sync regression suites remain green.
- Mobile Lighthouse / Web Vitals baseline is recorded on representative Android hardware.
- Lazy-loaded tabs do not create uncaught errors or duplicate event listeners.

## Upgrade 5 — OMR scanner (blocked until validation corpus exists)

### Implementation
- Use OpenCV.js for perspective correction, page boundary detection, template alignment and bubble fill classification.
- Start with one fixed, clearly documented answer-sheet template. Do not claim support for arbitrary OMR layouts.
- Process images locally by default. Upload only with explicit consent and a clear retention policy.
- Build a labelled corpus across lighting, camera angle, blur, shadows, paper quality, erased/changed answers and partially filled bubbles.
- Provide manual correction UI and confidence per detected answer.

### Acceptance criteria
- Publish precision/recall and false-mark/false-blank rates on a held-out test set.
- Low-confidence bubbles must request human confirmation.
- Never use the scanner to assign an official exam result.

## Upgrade 6 — PDF reader polish

- Debounce zoom input and use a temporary CSS transform preview while a new render is prepared.
- Cancel prior PDF.js render tasks safely and ignore expected cancellation errors.
- Cap canvas pixel area and device pixel ratio; test long documents on Android.
- Add page navigation, retry/error states and accessibility labels without changing the current PDF page aspect ratio.

## Delivery sequence

| Stage | Deliverable | Gate |
|---|---|---|
| A | PYQ schema, provenance and content QA | No unverified record labelled official |
| B | FSRS module and migration | Unit tests + cloud/guest isolation |
| C | NCERT RAG tutor | Citation evaluation + privacy review |
| D | Offline PDF store | Real Android offline/reconnect tests |
| E | Vite modularization | Regression suite + performance baseline |
| F | OMR prototype | Validated labelled corpus + accuracy report |

## Explicit non-goals until evidence exists

- No AI-generated MCQs in the official PYQ bank.
- No fabricated source links, paper labels or answer keys.
- No public redistribution of copyrighted question collections.
- No uncalibrated rank prediction.
- No OMR score without confidence and manual correction.
- No claim that app-shell caching equals full offline support.

## First implementation slice

Start with Stage A. Add a validator that reads the current question arrays, reports duplicate IDs/stems, missing metadata and invalid answer options, and exports a review report. Do not rewrite question content automatically. After that gate passes, integrate FSRS behind a feature flag and preserve the current scheduler as fallback.
