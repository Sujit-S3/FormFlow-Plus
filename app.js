const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Parse URL-encoded form submissions and serve static CSS/assets.
app.disable('x-powered-by');
// Only the unsubmitted educational landing is eligible for indexing.
// Do not allow the crawler or shared caches to retain submitted form data.
const PUBLIC_ORIGIN = 'https://formflow-plus.onrender.com';
app.use((req, res, next) => {
  res.locals.verifyPublicLanding = ['GET', 'HEAD'].includes(req.method) && req.originalUrl === '/';
  if ((req.method !== 'GET' && req.method !== 'HEAD') || req.originalUrl !== '/') {
    if (!['/robots.txt', '/sitemap.xml', '/styles.css'].includes(req.path)) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
    }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') res.set('Cache-Control', 'no-store');
  next();
});
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: ' + PUBLIC_ORIGIN + '/sitemap.xml\n');
});
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + PUBLIC_ORIGIN + '/</loc></url></urlset>');
});

app.use(express.urlencoded({ extended: false, limit: '16kb', parameterLimit: 10 }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// In-memory submission store (Task 2).
// ⚠️  Submissions are lost when the server restarts — no database is used.
// ---------------------------------------------------------------------------
const submissions = [];
const MAX_SUBMISSIONS = 100;
let nextSubmissionId = 1;

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

/**
 * Trim and validate a submitted name on the server.
 * Used by both Task 1 (/greet, maxLength 50) and Task 2 (/contact, maxLength 100).
 * @param {unknown} rawName
 * @param {number} [maxLength=100]
 * @returns {{ value: string, error: string | null }}
 */
function validateName(rawName, maxLength = 100) {
  const value = typeof rawName === 'string' ? rawName.trim() : '';

  if (!value) {
    return { value: '', error: 'Please enter your name.' };
  }
  if (value.length > maxLength) {
    return { value, error: `Name must be ${maxLength} characters or fewer.` };
  }
  if (!/\p{L}/u.test(value)) {
    return { value, error: 'Name must include at least one letter.' };
  }

  return { value, error: null };
}

/**
 * Trim and validate an email address.
 * Uses a practical RFC 5321-compatible pattern.
 * @param {unknown} rawEmail
 * @returns {{ value: string, error: string | null }}
 */
function validateEmail(rawEmail) {
  const value = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

  if (!value) {
    return { value: '', error: 'Please enter your email address.' };
  }
  if (value.length > 254) {
    return { value, error: 'Email address must be 254 characters or fewer.' };
  }
  // Practical email pattern: local@domain.tld
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { value, error: 'Please enter a valid email address (e.g., ada@example.com).' };
  }

  return { value, error: null };
}

/**
 * Trim and validate a message body.
 * @param {unknown} rawMessage
 * @returns {{ value: string, error: string | null }}
 */
function validateMessage(rawMessage) {
  const value = typeof rawMessage === 'string' ? rawMessage.trim() : '';

  if (!value) {
    return { value: '', error: 'Please enter a message.' };
  }
  if (value.length < 10) {
    return { value, error: 'Message must be at least 10 characters.' };
  }
  if (value.length > 1000) {
    return { value, error: 'Message must be 1000 characters or fewer.' };
  }

  return { value, error: null };
}

// ---------------------------------------------------------------------------
// Task 1 routes — preserved and unchanged
// ---------------------------------------------------------------------------

app.get('/', (req, res) => {
  res.render('index', { name: '', error: null });
});

app.post('/greet', (req, res) => {
  const { value, error } = validateName(req.body?.name, 50);

  if (error) {
    return res.status(400).render('index', { name: value, error });
  }

  return res.render('greeting', { name: value });
});

// ---------------------------------------------------------------------------
// Task 2 routes — Contact form with server-side validation and in-memory store
// ---------------------------------------------------------------------------

app.get('/contact', (req, res) => {
  res.render('contact', {
    fields: { name: '', email: '', message: '' },
    errors: {}
  });
});

app.post('/contact', (req, res) => {
  const nameResult    = validateName(req.body?.name);
  const emailResult   = validateEmail(req.body?.email);
  const messageResult = validateMessage(req.body?.message);

  const errors = {};
  if (nameResult.error)    errors.name    = nameResult.error;
  if (emailResult.error)   errors.email   = emailResult.error;
  if (messageResult.error) errors.message = messageResult.error;

  const fields = {
    name:    nameResult.value,
    email:   emailResult.value,
    message: messageResult.value
  };

  if (Object.keys(errors).length > 0) {
    return res.status(400).render('contact', { fields, errors });
  }

  // Store validated, normalised data in memory.
  const submission = {
    id:        nextSubmissionId++,
    name:      nameResult.value,
    email:     emailResult.value,
    message:   messageResult.value,
    submittedAt: new Date().toISOString()
  };
  submissions.push(submission);
  if (submissions.length > MAX_SUBMISSIONS) submissions.shift();

  return res.render('contact-success', { submission });
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------

if (require.main === module) app.listen(PORT, () => {
  console.log(`FormFlow Plus server running at http://localhost:${PORT}`);
});

module.exports = app;
