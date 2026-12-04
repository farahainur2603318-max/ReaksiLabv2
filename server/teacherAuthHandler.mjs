/**
 * server/teacherAuthHandler.mjs
 * Backend handler untuk verifikasi sandi khusus Panel Guru, pembatasan percobaan (rate limiting),
 * verifikasi Firebase ID Token, dan penerbitan token sesi guru bertanda tangan HMAC.
 *
 * File ini HANYA berjalan di sisi backend (Vite dev/preview server & Vercel Serverless Function)
 * dan tidak pernah dibundel ke frontend.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 menit kunci sementara
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam per sesi guru
const RATE_LIMIT_COOKIE = 'reaksilab_teacher_rl';

// Fallback awal sisi server bila variabel lingkungan belum diisi pengelola.
// Pengelola dapat mengganti sandi kapan saja lewat env var `TEACHER_ACCESS_PASSWORD`
// atau `TEACHER_ACCESS_PASSWORD_HASH` (SHA-256 hex) tanpa mengubah kode program.
const BACKEND_INITIAL_TEACHER_SECRET = 'UmVha3NpTGFiI0d1cnUyNiE=';
const FALLBACK_FIREBASE_API_KEY = 'AIzaSyBVBDxu7pNV9xCL3iW9CPDyjiUhQO3BeLE';
const FALLBACK_FIREBASE_PROJECT_ID = 'reaksilab-xi-laju-reaksi';

/** @type {Map<string, { attempts: number; firstAttemptAt: number; lockedUntil: number }>} */
const attemptStore = new Map();

/**
 * Membaca nilai variabel dari file .env / .env.local pada server Node (jika tersedia)
 * agar pengelola lokal dapat mengubah sandi di .env tanpa mengubah kode program.
 * @param {string} varName
 * @returns {string}
 */
function readServerEnvVar(varName) {
  const fromProcess = process.env[varName];
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }

  const candidateFiles = ['.env.local', '.env'];
  for (const filename of candidateFiles) {
    try {
      const fullPath = path.resolve(process.cwd(), filename);
      if (!fs.existsSync(fullPath)) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        if (key !== varName) continue;
        const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (val) return val;
      }
    } catch {
      // Abaikan jika filesystem tidak dapat dibaca (misalnya environment serverless ketat)
    }
  }
  return '';
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function getExpectedTeacherHashHex() {
  const configuredHash = readServerEnvVar('TEACHER_ACCESS_PASSWORD_HASH').toLowerCase();
  if (/^[a-f0-9]{64}$/.test(configuredHash)) {
    return configuredHash;
  }

  const configuredPlain = readServerEnvVar('TEACHER_ACCESS_PASSWORD');
  if (configuredPlain) {
    return sha256Hex(configuredPlain);
  }

  const initialPassword = Buffer.from(BACKEND_INITIAL_TEACHER_SECRET, 'base64').toString('utf8');
  return sha256Hex(initialPassword);
}

function getBackendHmacSecret() {
  const explicitSecret = readServerEnvVar('TEACHER_SESSION_SECRET');
  if (explicitSecret) {
    return explicitSecret;
  }
  const projectId =
    readServerEnvVar('FIREBASE_PROJECT_ID') ||
    readServerEnvVar('VITE_FIREBASE_PROJECT_ID') ||
    FALLBACK_FIREBASE_PROJECT_ID;
  return sha256Hex(`reaksilab-hmac:${getExpectedTeacherHashHex()}:${projectId}`);
}

function getFirebaseProjectId() {
  return (
    readServerEnvVar('FIREBASE_PROJECT_ID') ||
    readServerEnvVar('VITE_FIREBASE_PROJECT_ID') ||
    FALLBACK_FIREBASE_PROJECT_ID
  );
}

function getFirebaseApiKey() {
  return (
    readServerEnvVar('FIREBASE_API_KEY') ||
    readServerEnvVar('VITE_FIREBASE_API_KEY') ||
    FALLBACK_FIREBASE_API_KEY
  );
}

function getServiceAccountCredentials() {
  const rawJson = readServerEnvVar('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
          projectId: String(parsed.project_id || getFirebaseProjectId()),
        };
      }
    } catch {
      // Abaikan JSON tidak valid
    }
  }

  const clientEmail = readServerEnvVar('FIREBASE_CLIENT_EMAIL');
  const privateKey = readServerEnvVar('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n');
  if (clientEmail && privateKey) {
    return {
      clientEmail,
      privateKey,
      projectId: getFirebaseProjectId(),
    };
  }
  return null;
}

async function getGoogleServiceAccessToken(creds) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' }), 'utf8').toString('base64url');
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: [
        'https://www.googleapis.com/auth/identitytoolkit',
        'https://www.googleapis.com/auth/datastore',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    }),
    'utf8'
  ).toString('base64url');

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = signer.sign(creds.privateKey, 'base64url');
  const assertion = `${unsignedJwt}.${signature}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!resp.ok) {
    throw new Error(`OAuth token exchange gagal (${resp.status})`);
  }
  const data = await resp.json();
  return String(data.access_token || '');
}

async function grantFirebaseTeacherAuthority(uid, email) {
  const creds = getServiceAccountCredentials();
  if (!creds) {
    return { granted: false, reason: 'service_account_not_configured' };
  }

  try {
    const accessToken = await getGoogleServiceAccessToken(creds);
    if (!accessToken) {
      return { granted: false, reason: 'empty_access_token' };
    }

    // 1. Set Custom Claim { role: 'guru' } pada Firebase Auth
    const claimResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(creds.projectId)}/accounts:update`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          localId: uid,
          customAttributes: JSON.stringify({ role: 'guru' }),
        }),
      }
    );

    // 2. Upsert dokumen terlindungi `teachers/{uid}` di Cloud Firestore
    const firestoreResp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        creds.projectId
      )}/databases/(default)/documents/teachers/${encodeURIComponent(uid)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          fields: {
            uid: { stringValue: uid },
            email: { stringValue: email || '' },
            role: { stringValue: 'guru' },
            verifiedAt: { stringValue: new Date().toISOString() },
          },
        }),
      }
    );

    return {
      granted: claimResp.ok || firestoreResp.ok,
      claimOk: claimResp.ok,
      firestoreOk: firestoreResp.ok,
    };
  } catch (err) {
    console.warn('Pemberian otoritas Firebase Guru gagal:', err);
    return { granted: false, reason: 'grant_error' };
  }
}

function signPayload(payloadObj) {
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getBackendHmacSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getBackendHmacSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function timingSafeHexEquals(hexA, hexB) {
  const bufA = Buffer.from(String(hexA), 'utf8');
  const bufB = Buffer.from(String(hexB), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(cookieHeader) {
  /** @type {Record<string, string>} */
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return String(fwd[0]).split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isSecureRequest(req) {
  const proto = req.headers?.['x-forwarded-proto'];
  return proto === 'https';
}

function buildCookieHeader(name, value, maxAgeSeconds, req) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function pruneRecord(rec, now) {
  if (!rec) return { attempts: 0, firstAttemptAt: now, lockedUntil: 0 };
  if (rec.lockedUntil > now) return rec;
  if (rec.lockedUntil > 0 && rec.lockedUntil <= now) {
    return { attempts: 0, firstAttemptAt: now, lockedUntil: 0 };
  }
  if (now - rec.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    return { attempts: 0, firstAttemptAt: now, lockedUntil: 0 };
  }
  return rec;
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function sendJson(res, statusCode, payload, cookieHeader) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  if (cookieHeader) {
    res.setHeader('Set-Cookie', cookieHeader);
  }
  res.end(JSON.stringify(payload));
}

async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    return { ok: false, status: 401, message: 'Token autentikasi pengguna tidak ditemukan.' };
  }

  const apiKey = getFirebaseApiKey();
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!resp.ok) {
      return {
        ok: false,
        status: 401,
        message: 'Sesi akun Firebase tidak valid atau telah kedaluwarsa. Silakan masuk ulang.',
      };
    }

    const data = await resp.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || !user.localId) {
      return {
        ok: false,
        status: 401,
        message: 'Identitas pengguna tidak ditemukan di layanan autentikasi.',
      };
    }
    if (user.disabled) {
      return {
        ok: false,
        status: 403,
        message: 'Akun pengguna ini sedang dinonaktifkan.',
      };
    }

    return {
      ok: true,
      uid: String(user.localId),
      email: String(user.email || ''),
    };
  } catch (err) {
    console.warn('Backend Firebase token verification network error:', err);
    return {
      ok: false,
      status: 503,
      message: 'Backend gagal menghubungi layanan verifikasi akun Firebase. Coba beberapa saat lagi.',
    };
  }
}

export async function handleVerifyTeacherRequest(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, {
      verified: false,
      message: 'Metode tidak diizinkan. Gunakan POST.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, {
      verified: false,
      message: 'Format permintaan tidak valid.',
    });
  }

  const action = body?.action === 'verify_session' ? 'verify_session' : 'verify_password';

  // ================= ACTION 1: VERIFIKASI TOKEN SESI GURU =================
  if (action === 'verify_session') {
    const token = typeof body?.sessionToken === 'string' ? body.sessionToken : '';
    const requestedUid = typeof body?.uid === 'string' ? body.uid : '';
    const payload = verifySignedToken(token);
    const now = Date.now();

    if (
      !payload ||
      payload.role !== 'guru' ||
      typeof payload.uid !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= now ||
      (requestedUid && payload.uid !== requestedUid)
    ) {
      return sendJson(res, 401, {
        verified: false,
        message: 'Sesi guru tidak valid atau telah berakhir. Silakan verifikasi sandi guru kembali.',
      });
    }

    return sendJson(res, 200, {
      verified: true,
      uid: payload.uid,
      email: payload.email || '',
      expiresAt: payload.exp,
    });
  }

  // ================= ACTION 2: VERIFIKASI SANDI KHUSUS GURU =================
  const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  const submittedPassword = typeof body?.teacherPassword === 'string' ? body.teacherPassword : '';

  if (!submittedPassword) {
    return sendJson(res, 400, {
      verified: false,
      message: 'Sandi khusus Panel Guru wajib diisi.',
    });
  }

  // 1. Verifikasi bahwa pemohon adalah pengguna Firebase Auth yang sah
  const tokenCheck = await verifyFirebaseIdToken(idToken);
  if (!tokenCheck.ok) {
    return sendJson(res, tokenCheck.status, {
      verified: false,
      message: tokenCheck.message,
    });
  }

  const now = Date.now();
  const uidKey = `uid:${tokenCheck.uid}`;
  const ipKey = `ip:${getClientIp(req)}`;

  // 2. Cek status rate limit dari memori backend & cookie bertanda tangan HMAC
  const cookies = parseCookies(req.headers?.cookie);
  const rawRlCookie = cookies[RATE_LIMIT_COOKIE];
  const parsedCookie = rawRlCookie ? verifySignedToken(rawRlCookie) : null;

  const uidRec = pruneRecord(attemptStore.get(uidKey), now);
  const ipRec = pruneRecord(attemptStore.get(ipKey), now);
  const cookieRec =
    parsedCookie && parsedCookie.uid === tokenCheck.uid
      ? pruneRecord(
          {
            attempts: Number(parsedCookie.attempts || 0),
            firstAttemptAt: Number(parsedCookie.firstAttemptAt || now),
            lockedUntil: Number(parsedCookie.lockedUntil || 0),
          },
          now
        )
      : { attempts: 0, firstAttemptAt: now, lockedUntil: 0 };

  const lockedUntil = Math.max(uidRec.lockedUntil, ipRec.lockedUntil, cookieRec.lockedUntil);
  if (lockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntil - now) / 1000));
    const minutesLeft = Math.ceil(retryAfterSeconds / 60);
    return sendJson(res, 429, {
      verified: false,
      locked: true,
      remainingAttempts: 0,
      maxAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds,
      message: `Terlalu banyak percobaan sandi salah. Akses Panel Guru dikunci sementara (${minutesLeft} menit lagi).`,
    });
  }

  // 3. Bandingkan hash SHA-256 secara constant-time
  const expectedHashHex = getExpectedTeacherHashHex();
  const submittedHashHex = sha256Hex(submittedPassword);
  const isPasswordValid = timingSafeHexEquals(submittedHashHex, expectedHashHex);

  if (!isPasswordValid) {
    const currentAttempts = Math.max(uidRec.attempts, ipRec.attempts, cookieRec.attempts);
    const nextAttempts = currentAttempts + 1;
    const firstAttemptAt = Math.min(
      uidRec.firstAttemptAt || now,
      ipRec.firstAttemptAt || now,
      cookieRec.firstAttemptAt || now
    );

    const isNowLocked = nextAttempts >= MAX_FAILED_ATTEMPTS;
    const nextLockedUntil = isNowLocked ? now + LOCKOUT_DURATION_MS : 0;

    const updatedRec = {
      attempts: nextAttempts,
      firstAttemptAt,
      lockedUntil: nextLockedUntil,
    };

    attemptStore.set(uidKey, updatedRec);
    attemptStore.set(ipKey, updatedRec);

    const rlToken = signPayload({
      uid: tokenCheck.uid,
      attempts: nextAttempts,
      firstAttemptAt,
      lockedUntil: nextLockedUntil,
    });
    const cookieMaxAgeSec = isNowLocked
      ? Math.ceil(LOCKOUT_DURATION_MS / 1000)
      : Math.ceil(ATTEMPT_WINDOW_MS / 1000);
    const cookieHeader = buildCookieHeader(RATE_LIMIT_COOKIE, rlToken, cookieMaxAgeSec, req);

    if (isNowLocked) {
      const retryAfterSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
      return sendJson(
        res,
        429,
        {
          verified: false,
          locked: true,
          remainingAttempts: 0,
          maxAttempts: MAX_FAILED_ATTEMPTS,
          retryAfterSeconds,
          message: `Batas ${MAX_FAILED_ATTEMPTS} kali percobaan sandi salah tercapai. Akses Panel Guru dikunci sementara selama 5 menit.`,
        },
        cookieHeader
      );
    }

    const remainingAttempts = MAX_FAILED_ATTEMPTS - nextAttempts;
    return sendJson(
      res,
      401,
      {
        verified: false,
        locked: false,
        remainingAttempts,
        maxAttempts: MAX_FAILED_ATTEMPTS,
        message: `Sandi khusus Panel Guru tidak sesuai. Sisa percobaan: ${remainingAttempts} dari ${MAX_FAILED_ATTEMPTS} kali.`,
      },
      cookieHeader
    );
  }

  // 4. Sandi cocok -> bersihkan counter percobaan & terbitkan token sesi guru bertanda tangan HMAC
  attemptStore.delete(uidKey);
  attemptStore.delete(ipKey);
  const clearRlCookie = buildCookieHeader(RATE_LIMIT_COOKIE, '', 0, req);

  const teacherGrant = await grantFirebaseTeacherAuthority(tokenCheck.uid, tokenCheck.email);

  const issuedAt = now;
  const expiresAt = now + SESSION_TTL_MS;
  const sessionToken = signPayload({
    uid: tokenCheck.uid,
    email: tokenCheck.email,
    role: 'guru',
    iat: issuedAt,
    exp: expiresAt,
  });

  return sendJson(
    res,
    200,
    {
      verified: true,
      uid: tokenCheck.uid,
      email: tokenCheck.email,
      sessionToken,
      expiresAt,
      teacherClaimGranted: Boolean(teacherGrant.granted),
      message: 'Verifikasi sandi guru berhasil.',
    },
    clearRlCookie
  );
}
