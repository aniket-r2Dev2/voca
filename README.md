# Voca

> Your career, clearly organised. Your next move, better prepared.

A free, privacy-conscious career workspace for organising experience, building application documents, understanding role fit, and managing a job search.

The project is intentionally **free, open-source, account-free and local-first**. The new Job Match feature uses a transparent rule-based engine that runs entirely in the browser — no OpenAI API, paid AI provider, backend, account, API key, or usage quota is required.

## Career workspace

- **Overview:** your saved resumes, application activity, and practical next steps.
- **Career profile:** personal details, work experience, education, certifications and projects.
- **Resumes:** build and export a master resume, or review a separate version tailored to a job.
- **Job analysis:** local keyword comparison, with a direct handoff of the JD into tailoring. Coverage is not an ATS score or hiring prediction.
- **Applications:** add/edit/delete opportunities, filter by status, record dates and next steps, and associate saved resumes. No automatic applications or reminder delivery.
- **Interview prep:** save STAR stories, associate them with an application, and practice with general prompts. No recording or automated scoring.
- **Settings & data:** full JSON backup, previewed restore and local deletion. Applications and interview stories are included; older backups remain supported.

The layout uses shared teal/slate design tokens, a desktop sidebar and a labeled mobile menu. Appearance follows system light/dark preferences, including live changes. Keyboard skip navigation, visible focus, reduced-motion support and route-level loading are included. Existing saved profiles and draft records remain compatible. New application and interview data is excluded from resume source snapshots and AI handoff payloads.

The workspace is stored on this device. Save a backup before clearing browser data. Review the exact payload before using optional AI features. Automatic OpenAI tailoring is a restricted beta, and manual chat handoff is available.

## ✨ Features

### 📊 Experience Management
- Real-time experience duration calculations
- Company, role, location and employment details
- Skills and technologies per role
- Achievement bullets
- Current-position support
- LocalStorage persistence
- JSON import/export

### 📄 Resume Builder
- Classic, Modern and Minimal templates
- Profile and professional summary
- Work experience
- Technical skills aggregation
- Education
- Certifications
- Projects
- PDF export
- Print support
- Template switching
- Dark mode and responsive layouts

### 🎯 Job analysis
Paste a complete job description and compare it with the career information stored in the app.

The matcher reports:
- Overall match score
- Required-skill coverage
- Preferred-skill coverage
- Keyword coverage
- Matched keywords
- Missing keywords
- Skill-category coverage
- Detected seniority
- Education requirement coverage

**Privacy/free guarantee:** Job Match runs locally in the browser using deterministic JavaScript. The job description and analysis are stored only in browser LocalStorage. Nothing is sent to an AI provider or paid service.

### 🧪 Automated Quality Checks
Every pull request and push runs:
- React unit tests
- Production build
- Playwright desktop browser tests
- Playwright mobile browser tests
- Dark-mode/responsive regression checks
- Resume template switching checks
- LocalStorage persistence checks
- PDF download checks
- Job Match analysis and persistence checks
- GitHub Pages deployment only after all checks pass
- Separate dependency security-audit report on PRs and main (advisory report, not an automatic dependency upgrade)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ recommended
- npm

### Installation

```bash
git clone https://github.com/aniket-r2Dev2/voca.git
cd voca
npm install
npm start
```

Open `http://localhost:3000`.

### Production build

```bash
npm run build
```

### Unit tests

```bash
npm test
```

### Browser tests

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

The browser suite serves the built application at the domain root and tests the same refresh-safe hash routes used by GitHub Pages.

## 🎯 How to Use

### Track your experience

1. Open **Experiences**.
2. Add your companies, roles, dates, skills and achievements.
3. Your data is automatically persisted locally.
4. Use JSON export for backups.

### Build a resume

1. Open **Resume**.
2. Add your profile information.
3. Add education, certifications and projects under **Resume Sections**.
4. Choose Classic, Modern or Minimal.
5. Download PDF or print.

### Match a job description

1. Open **Job Match**.
2. Paste the complete job description.
3. Select **Analyze Match**.
4. Review the overall score, matched skills and gaps.
5. Use the gaps as a checklist for improving your resume **only where they reflect real experience**.

The current matcher is intentionally deterministic. It does not invent skills, achievements, metrics or experience.

## 🧠 How Job Match Works

The first version does not depend on a server or AI API.

1. The JD is normalized locally.
2. Known skills, seniority terms and education terms are detected.
3. The engine searches the saved profile, experiences, education, certifications and projects.
4. Required, preferred and overall keyword coverage are calculated.
5. Results are grouped by skill category.

The score is designed to be transparent rather than pretending to be an authoritative ATS score. It is a useful comparison signal, not a hiring prediction.

### Scoring

- Required skills: 60%
- Overall detected keyword coverage: 25%
- Preferred skills: 10%
- Education requirement: 5%

When a JD contains no recognized keywords, the analyzer does not penalize the user for something it cannot understand.

## 🔒 Privacy, Login & Storage (Paperkit-aligned)

- **No login, registration, OAuth, user accounts or paywall** for the core experience, just like [Paperkit](https://github.com/aniket-r2Dev2/paperkit).
- **Career data stays local and persists intentionally:** Voca saves a versioned career profile in the current browser's LocalStorage so you can return to an unfinished resume. This differs from Paperkit's throwaway PDF-processing session by design.
- **Resume files are not uploaded to a Voca server.** Downloads are generated locally, and no Voca-hosted database is required. Do not log real resume contents or personal data.
- **Backup and restore:** Open Resume and select **Download Full Backup** or **Restore a Voca JSON backup**. Restores require an explicit preview and confirmation.
- **Job Match runs locally:** Job descriptions and analysis remain in LocalStorage; no remote AI provider or paid API is required.
- **Shared browser caution:** LocalStorage is not encrypted and does not automatically sync across browsers or devices. Clearing browser storage can erase your data. Download a backup before switching devices or clearing your browser.
- **Optional AI:** No API key stored by default; sending profile data to external providers must be opt-in and disclosed before every request.

Read [Security and Privacy](docs/SECURITY_AND_PRIVACY.md) for the storage map and lifecycle policy. For vulnerability reports, follow [SECURITY.md](SECURITY.md).


## 🧱 Technology Stack

### Core
- React 19
- React Router
- Tailwind CSS
- Lucide React

### Resume
- react-to-print
- html2canvas
- jsPDF

### Testing
- React Testing Library
- Jest via Create React App
- Playwright

### Storage
- Browser LocalStorage

### Deployment
- GitHub Actions
- GitHub Pages

No new paid service, hosted database, AI API, or proprietary SDK is required by the Job Match feature.

## 📁 Project Structure

```text
career-workbench/
├── e2e/
│   ├── server.js
│   ├── resume-builder.spec.js
│   └── job-match.spec.js
├── src/
│   ├── components/
│   │   ├── common/
│   │   ├── forms/
│   │   ├── layout/
│   │   └── resume/
│   ├── config/
│   ├── hooks/
│   │   ├── useExperience.js
│   │   ├── useProfile.js
│   │   ├── useResumeSections.js
│   │   └── useJobMatch.js
│   ├── pages/
│   │   ├── Dashboard.js
│   │   ├── Resume.js
│   │   └── JobMatch.js
│   ├── utils/
│   │   ├── dateUtils.js
│   │   └── jobMatchUtils.js
│   └── __tests__/
├── playwright.config.js
└── .github/workflows/deploy.yml
```

## 🗺️ Product roadmap

See the [Voca product vision and delivery roadmap](ROADMAP.md), including product principles, phase exit criteria, and the long-term plan.

## 🚀 Deployment

The production site is deployed through GitHub Pages after the CI pipeline passes.

Live app:

https://voca.heyaniket.com/

GitHub Actions workflow:

`.github/workflows/deploy.yml`

The deployment job is deliberately last in the pipeline, so a failing unit test, build, or browser regression blocks deployment.

## 🤝 Contributing

Voca is an **MIT-licensed public open-source project**. Contributions are welcome.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for the feature-branch, review, accessibility, privacy and test checklist.
- Use the GitHub **bug report** or **feature request** issue templates.
- All contributor changes go through PRs and require approval. The owner can merge their own PRs under the same active branch rules.
- Never merge while checks are pending or failing: confirm the **latest commit's** unit/build and browser CI is green, then verify the main deployment after merge.
- Review dependency vulnerabilities in the separate **Dependency Security Audit** workflow and its uploaded report; actionable fixes should be tracked in scoped issues.

## 📄 License

MIT License — see `LICENSE`.

---

Built with React and open-source tooling. ❤️

## Local TXT resume import

On Resume, choose a UTF-8 `.txt` file up to 1 MiB. Voca processes it locally without login, AI, new dependencies or transmitting the resume. Empty, binary, invalid UTF-8 and unsupported files are rejected. The Resume page accepts TXT; the Tailor workspace also accepts DOCX.

The conservative parser recognizes labelled contact fields (`Name:`, `Email:`, `Phone:`, `Headline:`, `Location:`), summary headings, and blank-line-separated experience/education entries headed `Role | Company` / `Degree | Institution`. Dates are not inferred. Unknown text stays editable and is included in the summary by default; the original text is visible for reference during review. Correct the draft before confirming.

Selecting or cancelling never saves the draft. Confirmation replaces the entire career profile, including collections absent from the import; download a full backup first. Storage failure preserves the previous profile and keeps the draft open for retry. Temporary source text is discarded on cancel, successful save or navigation; only reviewed career fields are persisted. Imported resumes use the existing editor, templates and PDF download (currently image-based).

## Word resumes in Tailor

Choose a DOCX up to 5 MiB in Tailor, check the extracted text, and paste the job description. Body paragraphs and table contents appear in document order. Review columns and add details from headers, footers, images or text boxes before creating the draft. Password-protected files require an unprotected copy. Tailor also accepts text-based PDF resumes.

Voca uses zip.js 2.24.0 (BSD-3-Clause) in a cancellable local worker. Import reads only the content-type manifest and the Word body. Limits are 512 archive entries, 32 MiB declared total expansion, 128 KiB for the manifest, 2 MiB for body XML, 1 MiB of reviewed text, and 10 seconds for archive processing.

## PDF resumes in Tailor

Open a PDF up to 5 MiB and 30 pages, review the extracted text, then enter the job description. Voca uses a local PDF.js worker with a 15-second timeout and a 1 MiB extracted-text limit. Check the order of columns and tables. Pages without selectable text are identified so you can add missing details. For image-only scans, run OCR first or paste the resume text. Password-protected documents require an unlocked copy.

PDF.js 6.5.438 (Apache-2.0) is pinned and built with Node 24. The build ships its reader, worker, fonts, character maps and license on the same origin. Import reads the supplied file locally and extracts text without rendering pages.

## Selectable-text PDF export

Resume offers **Download Text PDF** with A4 or Letter paper. It builds searchable/copyable text directly from the career profile in a simple single-column layout, with wrapping, page breaks and page numbers. This layout is independent of the selected visual template. Processing is local, with no font download, server, login or new npm dependency.

The initial text exporter supports Western European text using standard PDF fonts. Unsupported scripts/emoji produce an actionable error before download; saved data is unchanged. Use the existing **Download PDF** for visual templates and other scripts. Editable DOCX is available; broader text-PDF script support remains future work. The exporter rejects content over 200,000 characters instead of truncating it. Dates are shown as provided, and unknown dates are not invented.

Browser tests validate actual extracted PDF text and paper dimensions with Poppler (`pdftotext`, `pdfinfo`); install `poppler-utils` before running the browser suite locally. CI installs it automatically.

## Use an AI chat with a Tailor draft

In a draft, select source passages under **Generate tailored suggestions**, prepare and review the prompt, then copy it into your chosen chat service. Paste its JSON response back into Voca and inspect the suggested summary, reason and source evidence before accepting, editing or rejecting it. Save the draft to keep an accepted change.

The prompt includes only selected summary/experience passages and the job description. Check those free-text fields for personal information before copying. The receiving chat service's policies and limits apply. Prompts and pasted responses are temporary. Prepare a fresh prompt after leaving the page or changing the draft.

With the token-protected OpenAI relay, connect, choose a model and optionally select up to five experience bullets. Inspect the exact payload and authorize one potentially billable request. The summary and each bullet have separate accept, edit and reject controls. Saving keeps the reviewed wording in the job draft and preserves the original resume.

**Free AI tailoring** uses IBM Granite through Cloudflare Workers AI. Choose summary evidence and up to three bullets, then approve the displayed payload. Visitors can use it without a key or account. Requests share a limit of 100 generations per UTC day. Manual tailoring remains available when the quota is used up.

The custom domain is `voca.heyaniket.com`, with a DNS-only CNAME to `aniket-r2dev2.github.io`. `public/CNAME` preserves it during deployments. Browser drafts belong to their original origin: export a backup on the old site before moving, then import it on the new domain.

## Review imported resume sections

Voca opens on **Tailor my resume**; the experience tracker remains available under **Experiences**. For pasted text or TXT/DOCX/PDF imports, enter a JD and select **Review draft** to inspect profile, experience, education, projects, certifications and skills before confirming the source. Edit fields, add entries, change entry order, or move incorrectly assigned entries to the unassigned area and assign them to another section.

Explicit headings and pipe-separated role/company or degree/institution lines are mapped conservatively. Ambiguous entries and dates need manual correction; this is not automatic layout understanding or OCR. Unassigned text is included under **Additional information** in draft PDF/DOCX exports, never silently appended to the summary. Education and certification notes are included in these exports.

The original extracted text remains visible during review and is retained in the confirmed source when you save a draft, including backups. It is not included in PDF/DOCX output or automatically sent to AI. Leaving section review returns to the input text and discards unsaved section corrections. The master profile is unchanged.
