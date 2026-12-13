# Voca — Career Platform Roadmap

Updated: 2026-12-11. The career workspace foundation and first section-review slice are implemented; broader layout recognition remains incremental work. Milestone IDs remain stable; the priority order below governs new work.

> Build your profile. Understand the role. Tailor your resume. Track the application. Prepare your stories.

## Product goal

Voca helps a job seeker turn their existing experience into a resume tailored to a specific job, without inventing qualifications or overwriting their original.
The product is one career workspace spanning professional profiles, resumes, job analysis, application tracking and interview preparation. Resume tailoring remains the core document workflow; supporting tools must stay useful without AI or an account.

## Career workspace foundation

Implemented in the platform restructure:
- Overview with real saved-data counts, next steps and recent application activity.
- Career profile and work experience, resume builder and tailoring, job analysis, applications, interview prep, and settings in one responsive navigation system.
- Shared teal/slate palette, consistent page headings, spacing, forms and buttons; system-driven light/dark appearance updates live.
- Local application CRUD, search/status filters, dates, next-step notes and optional saved-resume associations. Dates are organizational fields, not notification scheduling.
- Local STAR story CRUD, optional application associations and general interview practice prompts. No recording, AI scoring or mock-interview claims.
- Full backups, validation and deletion include applications and stories. Resume-source snapshots exclude these unrelated records. Replacing a master resume preserves workspace records.
- Route-level loading, keyboard skip/focus support, mobile disclosure navigation, reduced-motion support and responsive desktop/tablet/mobile layouts.
- Job analysis can carry the current JD into tailoring without retyping.

The overview is now the landing page. Existing hash routes and saved records remain supported. The master profile, job-specific resumes and application records have distinct purposes.

Next platform increments: link individual saved drafts directly from application details; richer interview plans with role-specific questions and evidence; optional reminders with explicit permission; reviewed cover letters. Keep all new records covered by backup, restore, deletion, failure recovery and accessibility checks.

## Core resume workflow

1. Upload PDF, DOCX or TXT, or paste resume text.
2. Review extraction and confirm a source resume.
3. Paste the job description; optionally enter company and role.
4. Choose an AI mode and, for automatic mode, a supported provider/model.
5. Review the data being sent and generate suggested changes.
6. Compare original and proposed content; accept, reject or edit changes.
7. Save a separate job-specific version and download PDF or DOCX.
8. Return later to the original or another version; back up or delete local data.

Manual editing and existing exports remain usable without AI or a Voca account.

## Two AI modes — subscriptions are not API keys

### Automatic tailoring: bring your own API key
- Users supply access to their own provider API account; provider usage/credits are billed under that account.
- OpenAI, Anthropic and Google Gemini are target integrations, delivered one at a time.
- Verify the combined OpenAI summary and experience-bullet flow on the hosted relay, then add Anthropic, then Gemini.
- Add an advanced OpenAI-compatible endpoint option only after endpoint, authentication, model and structured-output compatibility tests. Do not advertise support for every AI service.
- Provider/model selection must reflect actual supported capabilities and access, not a frozen list of model names.
- Voca does not charge for creating, reviewing or downloading a resume; AI providers may charge for requests.
- ChatGPT or Claude chat subscriptions are not credentials Voca can consume. API setup and billing are separate; any eligible plan credits must be checked with the provider.

### Manual handoff: use an existing chat account
- Prepare a bounded prompt containing only user-approved source details, the JD and a structured output contract.
- User explicitly copies it into ChatGPT, Claude or another chat tool, then pastes the response back into Voca.
- Validate the response and use the same change-review flow as API output.
- This is a manual workflow subject to the chat service's limits, not an automatic subscription integration.
- Never collect chat passwords, session cookies or subscription tokens; do not automate authenticated chat UIs.

Official billing references (checked 2026-11-01):
- https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
- https://support.claude.com/en/articles/9876003-why-is-claude-api-usage-billed-separately-from-my-paid-claude-plan

## Where we are now

Voca is live at https://voca.heyaniket.com with HTTPS enforced (#48). Source/JD drafts and local TXT/DOCX/text-PDF import are shipped. Manual AI review supports summaries, experience bullets, skills and JD requirements. Skill ordering and numeric-claim checks are shipped. The OpenAI flow supports a summary and selected experience bullets in one request when the relay advertises support. The Cloudflare relay requires a beta token. Real hosted provider generation through review/export, production CPU review and an explicitly authorized billable smoke remain tracked in #38.

| Area | Existing capability | Work still needed |
| --- | --- | --- |
| Career data | Canonical profile, migration, immutable source snapshots and saved job-specific drafts | Broader section tailoring |
| Import | Local TXT/DOCX/text-PDF import and pasted text, with editable review | Priority 1: structured section mapping and correction; OCR remains deferred |
| Resume builder | Manual editors, visual templates and source/JD/tailor/review/download workspace | Broader supported changes |
| Export | Visual PDF; selectable-text PDF and editable DOCX with A4/Letter; draft-specific downloads | Broader text-PDF script/font support and cross-editor DOCX verification |
| Matching | Basic deterministic job matching; local JD quote checklist plus reviewed AI requirement extraction via manual handoff | Automatic provider transport and richer semantic analysis |
| AI | Manual summary/experience-bullet/skills handoff; OpenAI relay/browser flow; restricted Cloudflare Workers beta deployed and wired into the frontend | Hosted provider generation, production CPU review and explicitly authorized provider smoke pending in #38; additional providers pending |
| Data controls | JSON backup/restore and deletion include drafts, JDs, review decisions, applications and STAR stories; credentials excluded | Preserve compatibility as review expands |
| Quality | Unit/build/desktop/mobile CI; Pages deployment smoke check | Import, AI failures, factual constraints and end-to-end tailored-output tests |

Text PDF currently supports Western European text and explicitly rejects unsupported characters; visual PDF remains available.
Existing audit reporting is not a clean security bill: dependency remediation remains tracked in #23.

## Next delivery priorities

These are planned deliverables, not shipped capabilities. M1 and the original M2 extraction scope remain complete; richer section mapping is the next increment. M3–M5 remain incomplete.

| Priority | Deliverable | Completion criteria |
| --- | --- | --- |
| 1 — Next | Reliable resume import and section review | Map common PDF/DOCX/TXT layouts into editable profile, experience, education, skills, projects and certifications. Preserve uncertain text visibly and require source confirmation before tailoring. |
| 2 | Complete OpenAI tailoring | Generate summary and selected experience-bullet proposals in one guided flow, with source references, individual accept/edit/reject and a separate saved version. |
| 3 | Unified comparison and quality report | Present original/proposed text, reasons, source evidence and unresolved requirements together. Keep job-requirement coverage separate from document-quality checks. |
| 4 | Provider choice and accessible onboarding | Add Anthropic, then Gemini, using the same contract and failure tests. Resolve restricted relay access before advertising public automatic generation. Keep manual chat handoff available. |
| 5 | Export confidence | Verify approved content, reading order, links, long sections and pagination in PDF/DOCX, including Word/Google Docs checks; broaden text-PDF fonts/scripts. |
| 6 | Deeper career workflows | Extend the shipped application tracker and STAR story bank with direct resume reopening, role-specific preparation, and reviewed cover letters. Reminder delivery requires explicit permission and separate acceptance criteria. |

Export correctness, accessibility, factual safeguards and failure recovery apply to every earlier priority; priority 5 is broader compatibility work, not permission to ship broken downloads.

### First implementation slice — Review your imported resume by section

Implemented: a required local section review for Tailor imports, editable fields and entry ordering, explicit unassigned text, original extraction retained in saved sources/backups, and PDF/DOCX notes/Additional information output. Explicit headings and pipe-separated boundaries are recognized; ambiguous layouts and dates still require user correction. Broader automatic layout mapping remains open.

- [x] Make **Tailor my resume** a primary action from the career overview while retaining access to existing tools and saved data.
- [x] After extraction, show editable sections and the original extracted text before confirming a source snapshot.
- [x] Support correcting section assignment, role/company boundaries and ordering without replacing the master profile.
- [x] Keep unrecognized content in an explicit unassigned area; never silently discard it or bury it in the professional summary.
- [x] Flag uncertain dates, columns, tables and missing sections for user correction; do not invent values.
- [x] Separate consecutive explicit role/company, degree/institution and certification/issuer headers without requiring blank paragraphs; preserve bullet text and verify multi-role TXT/PDF/DOCX review, save and export.
- [x] Preserve DOCX table-cell block boundaries and verify a two-column table through local review, save/reload and PDF/DOCX export on desktop/mobile. Cell contents retain document order; semantic column mapping remains manual.
- [x] Read clear two-column text PDFs left to right when both columns start with recognized sections. Keep ambiguous layouts in extraction order for manual correction. Verify two-column review, save/reload and export, plus ambiguous-layout correction and import recovery on desktop/mobile.
- [x] Import PDF pages with a full-width introduction above two labeled columns and DOCX layout tables with labeled columns across multiple rows. Keep ambiguous layouts in extraction order for manual correction.
- [ ] Use representative synthetic PDF/DOCX/TXT fixtures, including multi-column and ambiguous layouts, to verify text preservation, correction, cancellation and recovery.
- [x] Verify the confirmed source survives draft save/reload, backup/restore and PDF/DOCX export; preserve existing backup compatibility.

**Acceptance:** a user imports a typical resume, corrects its sections, confirms the source, adds a JD and creates a separate draft without retyping the whole document or losing source content. Extraction and review remain local. OCR remains deferred.

### Release gates alongside priorities 1–2

- [ ] Complete the hosted generation → review → save → export flow and production CPU/free-tier usage review tracked in #38. A billable provider smoke requires explicit authorization; CI remains mocked.
- [ ] Expand fact checks beyond numeric claims: preserve employers, historical job titles, dates and credentials; reject unknown source references and flag unsupported requirements.
- [ ] Require explicit confirmation for preferences such as relocation/remote work. Never infer them from a JD.
- [ ] Test invalid keys, quota/rate limits, timeout, cancellation, stale responses and malformed output without overwriting drafts or silently retrying paid requests.
- [ ] Align README and setup guidance with shipped import/export and AI capabilities; clearly distinguish manual mode, restricted API beta and future provider support.

## Preserve throughout delivery

- Free editing/review/export, no mandatory Voca account, local drafts, backup and deletion.
- Immutable source snapshots, separate job-specific versions and explicit approval before applying AI changes.
- In-memory credentials, disclosed external processing and no hidden provider fallback.
- Existing editors, visual templates, exports, migration/recovery paths and small reviewable PRs.
- No authoritative ATS score, factual-accuracy guarantee or hiring-outcome promise.

## Delivery order and acceptance criteria

### M1 — Source + JD workspace and safe versioning (complete)
- [x] Create a Tailor route with existing profile, TXT import and paste-text entry points.
- [x] Capture JD and optional company/role; validate empty and oversized input.
- [x] Create immutable source snapshots and separate job-specific drafts.
- [x] Define the structured proposal contract and change decisions using mocked fixtures before adding paid API calls.
- [x] Preview/export a selected version through existing PDF utilities.
- [x] Migrate backup/restore/deletion to include drafts, JDs and versions without losing existing profiles.
**Acceptance:** user can prepare a source + JD draft, edit it, reload and export it without changing the master. Cancelled/failed writes preserve existing data. Old backups still restore. No provider request occurs.


### M2 — Practical resume inputs (complete)
- [x] Add local DOCX extraction to the editable Tailor source-review flow.
- [x] Add local text-based PDF extraction to the same flow.
- [x] Establish byte/page/uncompressed-size limits, timeouts, cancellation and worker processing where necessary.
- [x] Review parser dependencies, licenses and advisories before adoption.
- [x] Reject corrupt, encrypted and unsupported files with useful recovery guidance.
- [x] Preserve uncertain text, warn about tables/multiple columns and require user review.
- [x] Detect scanned/image-only PDFs and explain that OCR is not included in the first release.
**Acceptance:** normal DOCX/PDF resumes produce editable source drafts; malformed files, cancelled parsing and storage failures do not overwrite data. Import alone makes no external request.

### M3 — Provider connection and first complete tailoring flow

Hosting activation resumed on 2026-12-02. Target: **Cloudflare Workers Free**. [Deployment setup](docs/CLOUDFLARE_DEPLOYMENT.md) implements a token-protected beta and rate limiting. Worker `voca-relay` is deployed at `https://voca-relay.heyaniket.workers.dev` from main commit `a17c335`; GitHub Actions run [#1](https://github.com/aniket-r2Dev2/voca/actions/runs/46838484891) passed. Production verification confirmed HTTPS, authenticated capabilities, CORS and unauthenticated rejection without a provider request. The repository `VOCA_RELAY_URL` variable is set, and frontend run [#155](https://github.com/aniket-r2Dev2/voca/actions/runs/46840524008) passed unit/browser regression tests, build and live GitHub Pages verification; the published JavaScript includes the relay URL. Production CPU/free-tier usage review, hosted provider generation and end-to-end review/export checks, plus an explicitly authorized billable provider smoke, remain release gates. Keep the beta token-protected and do not advertise anonymous access.

First backend slice: [local OpenAI relay and setup](docs/PROVIDER_RELAY.md). Fixed endpoint, request-scoped keys, bounded requests, validated summary output, mocked tests and an explicit opt-in live smoke procedure are implemented. The browser connection flow is implemented for configured relays, including in-memory credentials, model selection, exact payload consent, cancellation and mandatory review. The restricted Cloudflare Worker is hosted and included in the deployed frontend build; real provider-account verification and the end-to-end user flow remain pending, so M3 is not complete.

- [ ] Complete a transport/security decision before implementing browser credential entry.
- [x] Implement the first provider adapter (OpenAI) against the summary proposal contract, with mocked CI and an explicit opt-in live smoke procedure. Live credentials have not been tested.
- [x] Add OpenAI model selection, authenticated relay connection testing and API-account/billing guidance. Provider-account access is checked by generation; public activation remains pending.
- [x] Show the relay/provider destination and exact approved payload before generation, including any selected bullet text. Exclude separate contact fields.
- [x] Generate a summary and selected experience-bullet proposals in one OpenAI request with a supported relay. Validate quoted evidence, require individual decisions and preserve the original in a separate saved draft. Mocked tests cover both changes through export and recovery. Hosted provider validation remains tracked in #38.
- [x] Add keyless IBM Granite tailoring through Cloudflare Workers AI. Keep an explicit payload review, source evidence checks and individual decisions. Bound anonymous usage with per-visitor limits and a global free allowance.
- [ ] Show request limits and estimated usage/cost when reliable; label estimates and provide token/output caps.
- [ ] Handle invalid keys, unavailable models, rate limits, quota, cancellation, timeout, malformed output and network failure.
- [ ] No automatic paid retry loops; require an explicit retry and disclose possible additional charges.
**Acceptance:** a user can generate a draft proposal with their own API access, see where their data goes, cancel, and recover from errors without losing the source. Keys never enter logs, analytics, backups or browser persistence.

### M4 — Trustworthy review, manual handoff and additional providers
- [x] Add AI-assisted JD requirement extraction through manual handoff, with exact quotes, individual accept/edit/reject and unreviewed checklist insertion. See [usage and limits](docs/REQUIREMENTS_HANDOFF.md).
- [x] Add a local requirement/evidence checklist with exact JD quotes, supported/partial/gap assessments, source references and saved review notes. See [usage and limits](docs/REQUIREMENT_MAP.md).
- [x] Add manual job-specific skill prioritization with keyboard-accessible move/reset controls, saved ordering and PDF/DOCX output. Source skills and reviewed additions retain their content and evidence.
- [ ] Complete broader AI-assisted prioritization of supported skills/experience using the source and JD; summary/bullet rewriting is available through manual handoff.
- [ ] Include source entry IDs and an explanation for each suggested change.
- [ ] Lock employer names, titles, dates, credentials and numerical claims unless the user explicitly edits the underlying source.
- [x] Add numeric-claim checks at browser summary/bullet import and approval, including edited wording: cited summary numbers and unchanged bullet numbers with recognized units/currency/scale. Legacy drafts remain readable; semantic verification is still pending. See [limits](docs/NUMERIC_CLAIMS.md).
- [ ] Reject unknown source references and prohibited fact changes; flag unsupported JD requirements instead of inserting them.
- [ ] Treat resume/JD text and returned output as untrusted data; never execute instructions, HTML or tool calls from them.
- [ ] Validate schema/size and show accept/reject/edit controls before any proposal becomes an approved version.
- [x] Add manual summary prompt export + response paste with selected evidence, revision binding and mandatory review. Delivered ahead of completion of M3; hosted end-to-end provider verification remains pending.
- [x] Extend manual handoff to experience bullets with per-bullet evidence and accept/edit/reject decisions, saved description deltas and PDF export. See [usage and limits](docs/EXPERIENCE_TAILORING.md).
- [x] Extend manual handoff to explicit source-supported skill additions, with accept/edit/reject, saved evidence and decisions, and PDF/DOCX export. See [usage and limits](docs/SKILLS_HANDOFF.md).
- [ ] Add Anthropic and Gemini adapters after each passes the same contract and failure tests.
- [ ] Add compatible endpoints only with explicit endpoint-specific credential selection; never forward one provider's key to another destination.
**Acceptance:** upload/source + JD -> API or manual handoff -> review -> save separate version -> PDF works on desktop/mobile. Unsupported facts cannot be silently applied. Automated checks reduce risk but do not guarantee truth; user review is mandatory.

### M5 — Application-ready downloads and release quality
- [x] Add local editable DOCX export from career profiles and current approved draft wording, with A4/Letter and standard single-column layout.
- [ ] Broaden text-PDF font/script support; test non-Latin names and multilingual content.
- [ ] Verify reading order, links, long text, pagination and A4/Letter.
- [ ] Finish accessible keyboard/mobile states, progress, error recovery and empty-state guidance.
- [ ] Add deterministic provider fixtures, adversarial JD/resume fixtures and end-to-end extraction-to-download tests.
- [ ] Add linting, dependency-license checks and continue security remediation.
**Acceptance:** approved versions export without silent text loss, original data stays intact, unsupported cases are explained, and latest-head required checks plus post-merge deployment checks pass.

M3 must include a minimal M4 review gate in its first user-visible slice. Never ship a generate-and-overwrite shortcut while waiting for the full review UI.

## AI architecture and privacy boundary

The current hosted product is a static GitHub Pages app. It cannot itself hold server secrets or run a backend.
Do not assume every provider permits secure browser-origin API calls or shares the same authentication/CORS behavior.

Current restricted beta and remaining automatic BYOK requirements:
- A small server-side relay for the hosted product so users can select a provider, enter an API key and generate without installing software. The OpenAI relay is deployed separately on Cloudflare; additional providers and public onboarding remain planned.
- User-entered keys remain in frontend memory only until cleared/navigation; send only over HTTPS to the explicitly disclosed relay. The relay uses them only for the request, never stores them, and redacts authorization headers, request bodies and errors from logs/APM. Never embed a shared provider key in the frontend.
- Offer a user-controlled local/self-hosted gateway as an alternative; its keys may come from user-managed environment/secret configuration.
- Verify provider SDK guidance and transport support during M3; record the decision and setup requirements.
- Preserve no mandatory Voca account where feasible using short-lived request/session authorization, strict origin controls, rate limits and abuse controls. CORS alone is not authentication. Self-hosted/local listeners also need authentication and safe binding.
- Keep arbitrary endpoint access out of the public gateway: use destination validation/allowlists and private-network protections where applicable.
- Keep keys out of LocalStorage, sessionStorage, IndexedDB, URLs, exported files, service-worker caches and telemetry; memory-only input is still sensitive to frontend XSS, so review dependencies, CSP and third-party scripts.
- Before expanding the restricted relay to public access, verify hosting cost, provider terms, request authentication, abuse/rate controls, secret redaction, request-size limits and retention behavior. Resume/JD content and credentials pass through it transiently; disclose this explicitly and do not claim the data stays on-device. No persistent resume/key database is planned. If those release gates cannot be met, keep automatic mode unavailable and offer manual handoff/self-hosting instead.
- The static hosted app retains manual handoff and local editing/export when the relay is unavailable. Any hosting expenses are Voca operating costs, separate from the user's provider charges.

Only approved source fields and the JD go to the selected AI endpoint. Voca must disclose that provider retention/training policies apply and must not promise zero retention without evidence.
Changing provider/endpoint clears connection state. No hidden fallback to another provider.

## Deferred until the core tailoring workflow is reliable

- Application reminders, analytics and automatic job saving.
- Reviewed cover letters and richer application workflows extend the shipped local tracker.
- Role-specific question banks, AI feedback and mock interviews extend the shipped general prompts and local STAR story bank.
- LinkedIn import/optimization, networking contacts and messaging, browser extension and application autofill. Autonomous submission is outside the current scope.
- Major visual-template redesign and advanced section customisation.
- Accounts, hosted document/profile storage, cross-device sync, organization/coaching portals and enterprise integrations.
- OCR for scanned resumes and broad internationalisation.

Accessibility, security fixes and preventing data loss are ongoing requirements, not deferred polish.

## Delivery rules

- Small reviewable PRs, each with one useful vertical slice and explicit acceptance criteria.
- Preserve working functionality and migration compatibility; do not replace the app wholesale.
- Unit and desktop/mobile browser coverage for critical journeys; provider CI uses mocks, never real user keys.
- Validate latest-head checks before merge and the deployed default branch after merge.
- Update this roadmap and tracking issue #12 together as milestones land.
- No unsupported ATS-score or hiring-outcome guarantees.
- No Voca paywall on editing/export; external provider charges remain the user's responsibility.
