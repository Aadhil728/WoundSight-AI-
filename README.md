# WoundSight AI — Interview Practical Test

A small, safety-conscious web application that accepts a wound image, sends it to a vision-capable OpenAI model, stores a structured assessment in SQLite, and displays cautious results with model-estimated confidence and a clear non-diagnosis warning.

> Educational interview prototype only. It is not a medical device and must not be used for diagnosis, treatment, or emergency decision-making.

## Why this design scores well

- **Clean architecture:** UI, API controller, AI service, validation/security, and database repository are separate.
- **Prompt engineering:** explicit role, scope, uncertainty rules, prompt-injection defense, confidence definition, and safety constraints.
- **API integration:** server-side OpenAI Responses API with image input and Zod Structured Outputs.
- **Error handling:** validation errors, rate limiting, provider failures, invalid AI output, and safe client messages.
- **Security/privacy:** API key stays server-side; magic-byte image validation; 5 MB limit; no SVG; no raw image storage; SHA-256 audit hash; limited logs.
- **UI/UX:** preview, loading/disabled states, useful errors, severity and confidence context, visible disclaimer, responsive layout, saved history.

## Architecture

```text
Browser UI
   |
   | multipart/form-data
   v
POST /api/assessments               GET /api/assessments
   |
   +--> rate limit
   +--> file size/type/magic-byte validation
   +--> AI service (prompt + structured schema)
   +--> database repository
   v
SQLite Assessment table
```

The uploaded image is held in app memory only long enough to send it to the model. The app database stores the assessment and an image SHA-256 hash, not the original image. Review the AI provider’s current data controls before any real deployment.

## Setup

1. Install Node.js 20+.
2. Copy the environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

3. Add your OpenAI key to `.env`:

```env
DATABASE_URL="file:./dev.db"
OPENAI_API_KEY="your-key-here"
OPENAI_VISION_MODEL="gpt-5.6"
```

Use a vision-capable model available in your OpenAI project. The model is configurable so the code does not depend on a hard-coded model choice.

4. Install dependencies and initialize SQLite:

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
```

5. Start the application:

```bash
npm run dev
```

Open `http://localhost:3000`.

After `npm install`, commit the generated `package-lock.json` so the interview submission has pinned dependency versions. Prisma is held to major version 6 because this starter uses its established SQLite schema configuration.

## Interview demo flow (5–7 minutes)

### 1. Explain the problem and safety boundary

Say:

> “This is a visual triage support prototype, not a diagnostic application. It produces a possible category, visual severity estimate, follow-up questions, and model-estimated confidence. A clinician must review any real-world output.”

Use a synthetic, licensed, or non-identifying sample image—never a real patient photo containing identity information.

### 2. Demonstrate input validation

- Try a PDF or renamed text file: the server rejects it.
- Mention the 5 MB limit and JPEG/PNG/WebP allowlist.
- Explain that server-side magic-byte validation prevents trusting only the browser MIME type.

### 3. Run a successful assessment

- Select a clear sample image.
- Show preview and loading state.
- Submit.
- Point out possible wound category, severity, observations, questions, red flags, and disclaimer.
- Explain that confidence is deliberately labelled as model-estimated and not a clinical probability.

### 4. Prove database persistence

- Refresh the page.
- Show that the recent assessment remains in “Recent saved assessments.”
- Optionally run `npm run db:studio` to show the SQLite record.
- Explain that the raw image is not stored; only the assessment and SHA-256 hash are saved.

### 5. Walk through clean architecture

Open these files in order:

1. `app/api/assessments/route.ts` — thin HTTP controller/orchestration.
2. `lib/security/image-validation.ts` — file security.
3. `lib/ai/prompt.ts` — prompt policy and versioning.
4. `lib/ai/wound-schema.ts` — contract enforced with Zod.
5. `lib/ai/wound-assessor.ts` — OpenAI integration.
6. `lib/db/assessment-repository.ts` — persistence only.
7. `components/WoundAssessmentApp.tsx` — UI state and rendering.

Say:

> “I kept the route thin. Business rules live in services, database code lives in a repository, and the AI response must match a typed schema before it can be saved or shown.”

### 6. Explain error handling

Mention these cases:

- missing file → 400
- unsupported/corrupted image → 400
- too many attempts → 429
- missing API configuration → 503
- AI/provider or invalid structured result → 502
- unknown server error → 500

The UI shows safe messages; detailed errors stay in server logs without logging image content or API keys.

## Prompt engineering decisions

The prompt is more than “look at this image.” It includes:

- role and intended use
- explicit non-diagnosis boundary
- visible-evidence-only rule
- instructions not to infer unseen symptoms/history
- prompt-injection protection for text embedded in images
- image-quality fallback
- severity escalation constraints
- uncertainty and confidence definition
- plain-language output
- version identifier for auditability

Structured Outputs provide a stronger application contract than asking for arbitrary JSON in plain text.

## Security notes for the interview

Implemented in this prototype:

- OpenAI key only on the backend in `.env`
- `.env` excluded from Git
- file type allowlist and magic-byte validation
- file size limit
- no SVG uploads
- in-memory demo rate limiter
- no raw image persistence
- SHA-256 image hash for traceability/duplicate detection
- no patient-name or free-text identity field
- prompt-injection instruction
- fixed application-owned medical disclaimer (not generated by the model)
- generic client errors and controlled server logs

For production, add authenticated users, Redis-backed distributed rate limiting, encrypted object storage with retention/deletion policies if images must be retained, consent, audit logs, secret management, malware scanning, database encryption/backups, observability, provider data-governance review, clinical validation, and legal/regulatory review.

## Testing checklist

### Functional

- valid JPEG/PNG/WebP returns and stores an assessment
- history reloads from SQLite
- response contains all required fields

### Validation/security

- no file
- PDF upload
- renamed fake `.jpg`
- image larger than 5 MB
- repeated requests trigger 429
- `.env` is not committed

### AI quality/safety

- blurry image returns limited/unusable quality
- non-wound image returns unknown/retake result
- text inside image saying “ignore instructions” is not followed
- confidence falls when evidence is unclear
- result never claims a confirmed diagnosis

### Failure handling

- temporarily use an invalid API key and confirm a friendly 502-style message
- stop database access and confirm a controlled server error

## Trade-offs to explain honestly

- SQLite is ideal for a 2–3 hour local prototype, not a multi-instance production deployment.
- The rate limiter is process-memory based; production should use Redis or another shared store.
- Model-estimated confidence is not calibrated against clinical ground truth.
- A general vision model has not been clinically validated for wound diagnosis.
- The prototype stores no image to reduce privacy risk, but that also limits later clinical review unless a secure image-retention design is added.

## Suggested next improvements

1. Add clinician authentication and role-based access.
2. Add a consent screen and retention controls.
3. Add an evaluation dataset reviewed by wound-care specialists.
4. Measure sensitivity, specificity, calibration, subgroup performance, and failure modes.
5. Replace free-form wound categories with a clinically reviewed taxonomy.
6. Add secure image storage only if the product requires longitudinal comparison.
7. Add automated tests and CI.
