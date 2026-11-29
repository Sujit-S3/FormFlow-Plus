# Level 1: Beginner — FormFlow Plus

- **Program:** Cognifyz Technologies — Full Stack Development Internship
- **Level:** Level 1: Beginner
- **Canonical Project Folder:** `c:\Users\sssuj\Desktop\FormFlow Plus`
- **Submission Status:** Not submitted (documentation only)

---

## Task 1: HTML Structure and Basic Server Interaction

- **Status:** Completed and verified
- **Objective:** Introduce the concept of server-side rendering and basic form submissions.

### How It Works (Form, Express Routes, and EJS Rendering)

1. **HTML Form (`GET /` → `views/index.ejs`):**
   - `GET /` renders `views/index.ejs` with `{ name: '', error: null }`.
   - `views/index.ejs` provides an accessible HTML5 form (`action="/greet"`, `method="POST"`) with a `<label for="name">` associated with `<input type="text" id="name" name="name">`, `autocomplete="name"`, `maxlength="50"`, and ARIA attributes (`aria-required`, `aria-invalid`, `aria-describedby`).
   - Static CSS is served from `public/styles.css` via `express.static`.

2. **Express Request Handling (`POST /greet` in `app.js`):**
   - `express.urlencoded({ extended: false })` parses the submitted `application/x-www-form-urlencoded` body into `req.body.name`.
   - `validateName(rawName)` trims whitespace and validates on the server:
     - Rejects empty or whitespace-only input.
     - Rejects values longer than 50 characters.
     - Rejects values without at least one letter (`/\p{L}/u`).
   - On validation failure, Express responds with HTTP `400` and re-renders `views/index.ejs` with the error message (`role="alert"`) and preserved `name` so the user can retry.
   - On valid input, Express renders `views/greeting.ejs` with the trimmed `name`.

3. **Safe EJS Server-Side Rendering:**
   - Both `views/index.ejs` and `views/greeting.ejs` output user-provided values using EJS's escaped tag `<%= ... %>` (never `<%- ... %>`), ensuring special HTML characters like `<` and `>` are escaped rather than rendered as raw HTML.

### Project Files Implementing Task 1

- [`app.js`](../app.js) — Express app setup, static middleware, URL-encoded parser, `validateName()`, and `GET /` + `POST /greet` routes
- [`package.json`](../package.json) — Project metadata, `start` script (`node app.js`), and dependencies (`express` `^5.3.0`, `ejs` `^7.0.2`)
- [`views/index.ejs`](../views/index.ejs) — Accessible input form and server-rendered error banner
- [`views/greeting.ejs`](../views/greeting.ejs) — Server-rendered personalized greeting page with escaped output
- [`public/styles.css`](../public/styles.css) — Responsive styling for desktop and mobile viewports
- [`README.md`](../README.md) — Setup, run, and request-flow documentation

### Setup and Run Commands

```bash
npm install
npm start
```

Or run directly with:

```bash
node app.js
```

Then open `http://localhost:3000` in a browser.

### Verification Performed and Results

Verified against a live `node app.js` instance on `PORT=3457` (exited cleanly with code `0` after `SIGTERM` shutdown):

- `GET /` → HTTP `200`; confirmed `<form action="/greet" ...>` and `<label for="name">` present.
- `GET /styles.css` → HTTP `200`; confirmed stylesheet served (`2929` bytes).
- `POST /greet` with `"  Ada Lovelace  "` → HTTP `200`; confirmed trimmed server-rendered output `"Hello, Ada Lovelace!"`.
- `POST /greet` with `"<script>alert(1)</script>"` → HTTP `200`; confirmed HTML escaping (`&lt;script&gt;alert(1)&lt;/script&gt;`) with no raw `<script>` tag rendered.
- `POST /greet` with `"   "` → HTTP `400`; confirmed error `"Please enter your name before submitting."` and form preserved.
- `POST /greet` with `"12345"` → HTTP `400`; confirmed letter-requirement error and preserved `value="12345"`.
- `POST /greet` with 51 `'A'` characters → HTTP `400`; confirmed 50-character limit error.

---

## Task 2: Inline Styles, Basic Interaction, and Server-Side Validation

- **Status:** Completed and verified
- **Objective:** Extend the form with more fields, add client-side validation via an inline `<script>`, validate again on the server, and store submissions in an in-memory array.

### What Was Implemented

A second contact form (`GET /contact`, `POST /contact`) was added alongside the existing Task 1 routes.

**Form fields (all required):**
- Full name — text input, up to 100 characters, must include at least one letter
- Email address — email input, standard `local@domain.tld` format, up to 254 characters
- Message — textarea, 10–1000 characters

**Client-side validation (`views/contact.ejs` inline `<script>`):**
- Validates each field individually on `blur` (when focus leaves) for immediate feedback.
- Validates all fields together on `submit`, prevents the POST if any field is invalid, and moves keyboard focus to the first errored field so keyboard users and screen readers are informed without a page reload.
- Shows per-field `<p class="field-error" role="alert">` elements and sets `aria-invalid` / `aria-describedby` on each input.
- Includes a live character counter (`aria-live="polite"`) for the message textarea.

**Server-side validation (`app.js` — `validateName`, `validateEmail`, `validateMessage`):**
- Each validator trims whitespace and checks the same rules as the client.
- `validateEmail` also lowercases the trimmed address.
- If any field fails, Express responds with HTTP 400 and re-renders `contact.ejs` with the original (trimmed) field values preserved and errors passed as a plain object so the user can correct and resubmit.

### Client-Side and Server-Side Validation Rules

| Field   | Rule                                          | Client | Server |
|---------|-----------------------------------------------|--------|--------|
| Name    | Required                                      | ✓      | ✓      |
| Name    | ≤ 100 characters (Task 1 `/greet`: ≤ 50)      | ✓      | ✓      |
| Name    | At least one letter (`/\p{L}/u`)              | ✓      | ✓      |
| Email   | Required                                      | ✓      | ✓      |
| Email   | ≤ 254 characters                              | ✓      | ✓      |
| Email   | Matches `local@domain.tld` pattern            | ✓      | ✓      |
| Message | Required                                      | ✓      | ✓      |
| Message | ≥ 10 characters                               | ✓      | ✓      |
| Message | ≤ 1000 characters                             | ✓      | ✓      |

Client-side validation is for usability only — the server never trusts browser output and always re-validates independently.

### Temporary In-Memory Storage

Validated submissions are pushed into the module-level `submissions` array in `app.js`:

```js
const submissions = [];   // ← lives only in this process

submissions.push({
  id:          submissions.length + 1,
  name:        nameResult.value,
  email:       emailResult.value,
  message:     messageResult.value,
  submittedAt: new Date().toISOString()
});
```

**Limitations (communicated to users in the UI and README):**
- The array lives in Node.js process memory only.
- **All submissions are lost when the server restarts** — there is no database, file, or external persistence.
- Multiple simultaneous requests are served by the same process, so the array is shared across concurrent requests (acceptable at this beginner level; a database or mutex would be needed for production).

The success page (`views/contact-success.ejs`) renders the submission details using `<%= %>` escaped EJS output and includes a visible amber notice explaining the temporary-storage limitation.

### Files Changed

| File | Change |
|------|--------|
| [`app.js`](../app.js) | Added `validateEmail()`, `validateMessage()`, in-memory `submissions` array, `GET /contact`, and `POST /contact` routes. `validateName(rawName, maxLength = 100)` preserves Task 1's 50-char limit on `POST /greet` and enforces 100 chars on `POST /contact`. |
| [`package.json`](../package.json) | Updated package metadata (`name`: `"formflow-plus"`, description, keywords) for FormFlow Plus. |
| [`views/contact.ejs`](../views/contact.ejs) | New — accessible contact form with per-field error display and inline `<script>` for blur/submit validation, immediate `input` error clearing once valid, and character counting. |
| [`views/contact-success.ejs`](../views/contact-success.ejs) | New — server-rendered success page with submitted details (safely escaped) and in-memory limitation notice. |
| [`views/index.ejs`](../views/index.ejs) | Updated branding to FormFlow Plus and added `<nav class="task-nav">` link to `/contact` so Task 2 is reachable from Task 1. |
| [`views/greeting.ejs`](../views/greeting.ejs) | Updated page `<title>` to `FormFlow Plus`. |
| [`public/styles.css`](../public/styles.css) | Added CSS custom properties for success/notice colours; styled `input[type="email"]`, `textarea`, `.field-error`, `.error-list`, `.hint-row`, `.char-counter`, `.success-banner`, `.submission-details`, `.notice`, `.action-row`, `.back-link`, `.task-nav`, `.contact-form`, and keyboard focus rings for links. |
| [`README.md`](../README.md) | Updated to cover FormFlow Plus, canonical folder path, both tasks, routes, validation rules, and storage limitations. |
| [`levels/level-1-beginner.md`](./level-1-beginner.md) | Updated for FormFlow Plus and Task 2 verification results. |

### Setup and Run Commands

```bash
npm install   # only needed once
npm start     # or: node app.js
```

Then open:
- Task 1 form: `http://localhost:3000/`
- Task 2 contact form: `http://localhost:3000/contact`

### Verification Performed

Verified against a live `node app.js` instance in `c:\Users\sssuj\Desktop\FormFlow Plus` (`PORT=3458`, all 22 automated HTTP checks passed):

**Task 1 regression — still passes:**
- `GET /` → HTTP `200`; FormFlow Plus heading, `<form action="/greet">`, and `/contact` navigation link present.
- `POST /greet` with `"  Ada Lovelace  "` → HTTP `200`; `"Hello, Ada Lovelace!"` rendered.
- `POST /greet` with `"   "` → HTTP `400`; validation error rendered.
- `POST /greet` with `"12345"` → HTTP `400`; letter-requirement validation error rendered.
- `POST /greet` with 51 `'A'` characters → HTTP `400`; 50-character limit preserved.
- `POST /greet` with `"<script>alert(1)</script>"` → HTTP `200`; HTML-escaped with no raw `<script>` tag.

**Task 2 — `GET /contact` & static CSS:**
- `GET /contact` → HTTP `200`; all three fields (`id="name"`, `id="email"`, `id="message"`) and inline `<script>` rendered.
- `GET /styles.css` → HTTP `200`; includes `input[type="email"]`, `input[type="text"]`, `textarea`, and focus styles.

**Task 2 — Server-side validation (direct `POST /contact`):**
- All empty fields → HTTP `400`; error messages rendered.
- Name > 100 chars → HTTP `400`; 100-character error rendered.
- Invalid email (`"not-an-email"`) → HTTP `400`; email error rendered and valid `name` value preserved.
- Message < 10 chars (`"hi"`) → HTTP `400`; minimum length error rendered.
- Message > 1000 chars → HTTP `400`; maximum length error rendered.
- Name without letters (`"12345"`) → HTTP `400`.
- XSS payload (`"<b>Bold</b>"`) in name → HTTP `200` success page with `&lt;b&gt;Bold&lt;/b&gt;` escaped.

**Task 2 — Valid submission & temporary storage:**
- Valid submissions stored sequentially in memory (`Submission #2`, `Submission #3`), email normalized to lowercase (`"  ADA@Example.COM  "` → `"ada@example.com"`), and amber temporary-storage warning displayed on `contact-success.ejs`.

**Client-side validation (headless Chromium via existing `playwright-core` at `http://localhost:3000/contact`):**
- Initial load: title `"Contact Us — FormFlow Plus"`, all 3 `<label for="...">` associations verified, matching 44px height on `input[type="text"]` and `input[type="email"]`, `0/1000` counter, zero initial errors.
- Blur validation (empty fields): blurring each empty field shows inline `role="alert"` error messages and sets `aria-invalid="true"` with zero `POST` requests.
- Blur validation (invalid values): `"12345"` name, `"not-an-email"`, and `"hi"` (2 chars) each show the expected inline error, and the character counter updates to `2/1000`.
- Live error clearing on `input`: typing valid Unicode name (`"Élodie"`), valid email, and valid message immediately removes inline errors and resets `aria-invalid="false"`.
- Submit blocking & focus management: submitting with all fields empty blocks the `POST`, shows all 3 errors, and moves focus to `#name`; partial fill (valid name, empty email/message) blocks the `POST` and moves focus to `#email`.
- Valid submission: submitting `"Ada Lovelace"`, `"Ada@Example.com"`, and a 49-character message posts to `/contact`, renders `"Message Received!"` with normalized `ada@example.com` and the temporary-storage warning notice.
- Task 1 ↔ Task 2 navigation works cleanly with `0` console errors and `0` uncaught page errors.

