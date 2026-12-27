# FormFlow Plus — Cognifyz Technologies Full Stack Development Internship

A beginner-friendly Node.js / Express / EJS web application built incrementally
across the Cognifyz internship levels.

---

## Project Structure

```text
FormFlow Plus/
├── .github/workflows/ci.yml  # Coursework CI checks
├── .gitignore
├── app.js                    # Express server, middleware, validators, and routes
├── package.json              # Project metadata, scripts, and dependencies
├── package-lock.json         # Locked dependency versions
├── README.md                 # This file
├── test/
│   └── http.test.cjs         # HTTP route and validation tests
├── levels/
│   └── level-1-beginner.md  # Task 1 & Task 2 implementation notes
├── public/
│   └── styles.css            # Responsive, accessible CSS
└── views/
    ├── index.ejs             # Task 1 — Name form with server-rendered error
    ├── greeting.ejs          # Task 1 — Personalised server-rendered greeting
    ├── contact.ejs           # Task 2 — Contact form (name + email + message)
    └── contact-success.ejs   # Task 2 — Success page with submission details
```

---

## Setup and Running

```bash
npm ci
npm start
```

Or run directly:

```bash
node app.js
```

Then open the app in your browser:

```
http://localhost:3000
```

---

## Task 1 — HTML Structure and Basic Server Interaction

**Routes:** `GET /` and `POST /greet`

- Visit `http://localhost:3000/` to see a simple name form.
- Enter a name and click **Greet Me** to receive a server-rendered greeting.
- Empty, whitespace-only, digit-only, or over-50-character values produce a
  server-validated error response (HTTP 400) with the form preserved.

### How it works

1. `GET /` renders `views/index.ejs` with `{ name: '', error: null }`.
2. `POST /greet` parses `application/x-www-form-urlencoded` input via
   `express.urlencoded()`, runs `validateName()` on the server, and either
   re-renders the form with an error (HTTP 400) or renders `greeting.ejs`.
3. All user-provided values are output with EJS's escaped `<%= ... %>` tag —
   never the raw `<%- ... %>` tag — preventing XSS.

---

## Task 2 — Inline Styles, Basic Interaction, and Server-Side Validation

**Routes:** `GET /contact` and `POST /contact`

- Visit `http://localhost:3000/contact` to see the full contact form.
- Fields: **Full name**, **Email address**, **Message**.
- Client-side JavaScript validates each field on blur and again on submit,
  preventing the POST when any field is invalid and moving focus to the first
  error.
- The server independently re-validates all three fields regardless of what the
  client sent.
- On a fully valid submission the data is stored in a **server-side in-memory
  array** (`submissions` in `app.js`) and the success page renders the stored
  details safely via EJS escaped output.

> ⚠️ **Temporary storage:** Use fictional test details only. The in-memory array retains at most 100 recent submissions and is reset every time the server
> restarts. No database, file, or external service is used — this is
> intentional for the beginner task demonstration.

### Validation rules

| Field   | Client-side (JS)                              | Server-side (Node)                            |
|---------|-----------------------------------------------|-----------------------------------------------|
| Name    | Required; ≤ 100 chars; at least one letter    | Same — trims whitespace, checks `\p{L}` regex |
| Email   | Required; ≤ 254 chars; must match `local@domain.tld` | Same — lowercases after trim           |
| Message | Required; 10–1000 chars                       | Same — trims whitespace                       |

---

## How the Request Flow Works (Both Tasks)

```
Browser                         Express (app.js)              EJS templates
  │                                     │                           │
  │── GET /  ───────────────────────────▶ render('index', …) ──────▶ index.ejs
  │◀─────────────────────────── HTML ───│                           │
  │                                     │                           │
  │── POST /greet (name=Ada) ───────────▶ validateName()            │
  │                              valid ──▶ render('greeting', …) ───▶ greeting.ejs
  │◀────────────────── HTML (200) ──────│                           │
  │                                     │                           │
  │── GET /contact ─────────────────────▶ render('contact', …) ────▶ contact.ejs
  │◀─────────────────────────── HTML ───│                           │
  │                                     │                           │
  │── POST /contact (name+email+msg) ───▶ validate all 3 fields     │
  │                              valid ──▶ submissions.push(…)      │
  │                                    ──▶ render('contact-success') ▶ contact-success.ejs
  │◀────────────────── HTML (200) ──────│                           │
```

Safe rendering: every user-provided value uses `<%= field %>` (HTML-escaped).
Never `<%- field %>`.

---

## Tests

Run the HTTP route and validation tests with:

```bash
npm test
```

## Verified interface walkthrough

Actual browser screenshots from an isolated local run of this educational Express/EJS contact form. Blank fields trigger validation, and a valid submission using fictional details displays a success screen. The sample data is temporarily stored in a capped in-memory array, not a database; no email is sent and data is discarded when the server restarts.

![Contact form](docs/media/contact.jpg)

![Required-field validation](docs/media/validation.jpg)

![Fictional submission with temporary storage notice](docs/media/success.jpg)
