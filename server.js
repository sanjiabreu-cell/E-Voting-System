require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('ERROR: Set JWT_SECRET to a random secret of at least 32 characters in .env');
  process.exit(1);
}

app.disable('x-powered-by');
// Demo UI uses inline onclick handlers in its generated screens.
 // Keep Helmet's other protections, but disable CSP here so those controls can run.
 // For production, replace inline handlers with addEventListener and re-enable a strict CSP.
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'same-origin' }
}));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please wait and try again.' }
});

function getPath(obj, pathString) {
  return String(pathString || '').split('.').filter(Boolean).reduce((value, key) => value == null ? undefined : value[key], obj);
}

function getConfig(name, fallback) {
  return process.env[name] || fallback;
}

function validateDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// This adapter is intentionally configurable. The exact UEP endpoint and payload
// must be taken from the university's API documentation; no endpoint is guessed here.
async function verifyAgainstUep(studentId, birthday) {
  const baseUrl = process.env.UEP_API_BASE_URL;
  const verifyPath = process.env.UEP_API_VERIFY_PATH;
  if (!baseUrl || !verifyPath || !process.env.UEP_API_TOKEN) {
    const err = new Error('UEP API is not configured yet. Add the official API URL, verification path, and API token to your private .env file.');
    err.status = 503;
    throw err;
  }

  const url = new URL(verifyPath, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  const method = getConfig('UEP_API_METHOD', 'POST').toUpperCase();
  const idField = getConfig('UEP_API_STUDENT_ID_FIELD', 'studentId');
  const birthdayField = getConfig('UEP_API_BIRTHDAY_FIELD', 'birthday');
  const payload = { [idField]: studentId, [birthdayField]: birthday };
  const headers = { Accept: 'application/json' };
  headers[getConfig('UEP_API_AUTH_HEADER', 'Authorization')] =
    `${getConfig('UEP_API_AUTH_SCHEME', 'Bearer')} ${process.env.UEP_API_TOKEN}`;

  const requestOptions = {
    method,
    headers,
    signal: AbortSignal.timeout(Number(process.env.UEP_API_TIMEOUT_MS || 8000))
  };
  if (method === 'GET') {
    url.searchParams.set(idField, studentId);
    url.searchParams.set(birthdayField, birthday);
  } else {
    headers['Content-Type'] = 'application/json';
    requestOptions.body = JSON.stringify(payload);
  }

  let upstream;
  try {
    upstream = await fetch(url, requestOptions);
  } catch (e) {
    const err = new Error('Could not reach the UEP Student API. Please try again later.');
    err.status = 502;
    throw err;
  }
  if (upstream.status === 401 || upstream.status === 403) {
    const err = new Error('The university API rejected the server credentials. Please contact the system administrator.');
    err.status = 502;
    throw err;
  }
  if (upstream.status === 404) return null;
  if (!upstream.ok) {
    const err = new Error('The UEP Student API returned an error. Please try again later.');
    err.status = 502;
    throw err;
  }

  const result = await upstream.json();
  const success = getPath(result, getConfig('UEP_API_SUCCESS_PATH', 'success'));
  if (success !== true && success !== 'true') return null;

  const studentData = getPath(result, getConfig('UEP_API_STUDENT_PATH', 'student'));
  if (!studentData || typeof studentData !== 'object') {
    const err = new Error('The UEP API response format needs to be mapped by the developer.');
    err.status = 502;
    throw err;
  }

  const student = {
    studentId: getPath(studentData, getConfig('UEP_API_RESPONSE_ID_PATH', 'studentId')),
    name: getPath(studentData, getConfig('UEP_API_RESPONSE_NAME_PATH', 'name')),
    college: getPath(studentData, getConfig('UEP_API_RESPONSE_COLLEGE_PATH', 'college')),
    course: getPath(studentData, getConfig('UEP_API_RESPONSE_COURSE_PATH', 'course')),
    year: getPath(studentData, getConfig('UEP_API_RESPONSE_YEAR_PATH', 'year'))
  };
  if (!student.studentId || !student.name || !student.college || !student.course || !student.year) {
    const err = new Error('The UEP API did not return all required student profile fields. API mapping is needed.');
    err.status = 502;
    throw err;
  }
  // Ensure the API verified the same ID that the student entered.
  if (String(student.studentId) !== String(studentId)) return null;
  return Object.fromEntries(Object.entries(student).map(([k, v]) => [k, String(v)]));
}

app.get('/api/health', (_req, res) => res.json({
  success: true,
  service: 'UEP E-Voting API',
  uepApiConfigured: Boolean(process.env.UEP_API_BASE_URL && process.env.UEP_API_VERIFY_PATH && process.env.UEP_API_TOKEN)
}));

app.post('/api/auth/student', authLimiter, async (req, res) => {
  const { studentId, birthday } = req.body || {};
  if (typeof studentId !== 'string' || !/^[A-Za-z0-9-]{3,30}$/.test(studentId.trim()) || !validateDate(birthday)) {
    return res.status(400).json({ success: false, message: 'Enter a valid Student ID and birthday.' });
  }

  try {
    const student = await verifyAgainstUep(studentId.trim(), birthday);
    if (!student) return res.status(401).json({ success: false, message: 'Student ID or birthday could not be verified.' });

    const token = jwt.sign(
      { sub: student.studentId, role: 'Student' },
      JWT_SECRET,
      { expiresIn: '2h', issuer: 'uep-evoting' }
    );
    res.cookie('uep_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 2 * 60 * 60 * 1000,
      path: '/'
    });
    return res.json({ success: true, student });
  } catch (error) {
    console.error('Student verification error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status ? error.message : 'Unable to verify student at this time.'
    });
  }
});

app.get('/api/auth/me', (req, res) => {
  try {
    const token = req.cookies.uep_session;
    if (!token) return res.status(401).json({ success: false, message: 'Not signed in.' });
    const claims = jwt.verify(token, JWT_SECRET, { issuer: 'uep-evoting' });
    return res.json({ success: true, studentId: claims.sub, role: claims.role });
  } catch {
    return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('uep_session', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
  res.json({ success: true });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`UEP E-Voting running at http://localhost:${PORT}`));
