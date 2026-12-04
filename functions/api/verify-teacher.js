/**
 * functions/api/verify-teacher.js
 * Cloudflare Pages Function untuk verifikasi backend akses Panel Guru,
 * pembatasan percobaan (rate limit), verifikasi Firebase ID Token,
 * dan penandatanganan token sesi HMAC-SHA256 menggunakan Web Crypto API.
 */

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const RATE_LIMIT_COOKIE = 'reaksilab_teacher_rl';

const BACKEND_INITIAL_TEACHER_SECRET = 'UmVha3NpTGFiI0d1cnUyNiE=';
const FALLBACK_FIREBASE_API_KEY = 'AIzaSyBVBDxu7pNV9xCL3iW9CPDyjiUhQO3BeLE';
const FALLBACK_FIREBASE_PROJECT_ID = 'reaksilab-xi-laju-reaksi';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(String(value)));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEquals(strA, strB) {
  const a = textEncoder.encode(String(strA));
  const b = textEncoder.encode(String(strB));
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function getExpectedTeacherHashHex(env) {
  const envHash = String(env?.TEACHER_ACCESS_PASSWORD_HASH || '').trim().toLowerCase();
  if (/^[a-f0-9]{64}$/.test(envHash)) {
    return envHash;
  }
  const envPlain = String(env?.TEACHER_ACCESS_PASSWORD || '').trim();
  if (envPlain) {
    return sha256Hex(envPlain);
  }
  return sha256Hex(atob(BACKEND_INITIAL_TEACHER_SECRET));
}

async function getHmacKey(env) {
  const explicit = String(env?.TEACHER_SESSION_SECRET || '').trim();
  let secretStr = explicit;
  if (!secretStr) {
    const projectId = String(
      env?.FIREBASE_PROJECT_ID || env?.VITE_FIREBASE_PROJECT_ID || FALLBACK_FIREBASE_PROJECT_ID
    ).trim();
    const hashHex = await getExpectedTeacherHashHex(env);
    secretStr = await sha256Hex(`reaksilab-hmac:${hashHex}:${projectId}`);
  }
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secretStr),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

async function signPayload(payloadObj, env) {
  const encoded = bytesToBase64Url(textEncoder.encode(JSON.stringify(payloadObj)));
  const key = await getHmacKey(env);
  const sigBuf = await crypto.subtle.sign('HMAC', key, textEncoder.encode(encoded));
  const sig = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${encoded}.${sig}`;
}

async function verifySignedToken(token, env) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const key = await getHmacKey(env);
  const expectedBuf = await crypto.subtle.sign('HMAC', key, textEncoder.encode(encoded));
  const expectedSig = bytesToBase64Url(new Uint8Array(expectedBuf));
  if (!timingSafeEquals(sig, expectedSig)) return null;

  try {
    return JSON.parse(textDecoder.decode(base64UrlToBytes(encoded)));
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function buildCookieHeader(name, value, maxAgeSeconds, request) {
  const isHttps = request.url.startsWith('https://');
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function jsonResponse(status, payload, cookieHeader) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  };
  if (cookieHeader) {
    headers['Set-Cookie'] = cookieHeader;
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

async function verifyFirebaseIdToken(idToken, env) {
  if (!idToken || typeof idToken !== 'string') {
    return { ok: false, status: 401, message: 'Token autentikasi pengguna tidak ditemukan.' };
  }
  const apiKey = String(
    env?.FIREBASE_API_KEY || env?.VITE_FIREBASE_API_KEY || FALLBACK_FIREBASE_API_KEY
  ).trim();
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
    if (!user?.localId) {
      return { ok: false, status: 401, message: 'Identitas pengguna tidak ditemukan.' };
    }
    if (user.disabled) {
      return { ok: false, status: 403, message: 'Akun pengguna sedang dinonaktifkan.' };
    }
    return { ok: true, uid: String(user.localId), email: String(user.email || '') };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'Backend gagal menghubungi layanan verifikasi akun Firebase.',
    };
  }
}

function getServiceAccountCredentials(env) {
  const defaultProjectId = String(
    env?.FIREBASE_PROJECT_ID || env?.VITE_FIREBASE_PROJECT_ID || FALLBACK_FIREBASE_PROJECT_ID
  ).trim();
  const rawJson = String(env?.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
          projectId: String(parsed.project_id || defaultProjectId),
        };
      }
    } catch {
      // Abaikan JSON tidak valid
    }
  }
  const clientEmail = String(env?.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(env?.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (clientEmail && privateKey) {
    return { clientEmail, privateKey, projectId: defaultProjectId };
  }
  return null;
}

function pemToArrayBuffer(pem) {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleServiceAccessToken(creds) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = bytesToBase64Url(textEncoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claimSet = bytesToBase64Url(
    textEncoder.encode(
      JSON.stringify({
        iss: creds.clientEmail,
        scope: [
          'https://www.googleapis.com/auth/identitytoolkit',
          'https://www.googleapis.com/auth/datastore',
        ].join(' '),
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );
  const unsignedJwt = `${header}.${claimSet}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(creds.privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, textEncoder.encode(unsignedJwt));
  const assertion = `${unsignedJwt}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;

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

async function grantFirebaseTeacherAuthority(uid, email, env) {
  const creds = getServiceAccountCredentials(env);
  if (!creds) {
    return { granted: false, reason: 'service_account_not_configured' };
  }
  try {
    const accessToken = await getGoogleServiceAccessToken(creds);
    if (!accessToken) return { granted: false, reason: 'empty_access_token' };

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

    return { granted: claimResp.ok || firestoreResp.ok };
  } catch {
    return { granted: false, reason: 'grant_error' };
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { verified: false, message: 'Format permintaan tidak valid.' });
  }

  const action = body?.action === 'verify_session' ? 'verify_session' : 'verify_password';

  if (action === 'verify_session') {
    const token = typeof body?.sessionToken === 'string' ? body.sessionToken : '';
    const requestedUid = typeof body?.uid === 'string' ? body.uid : '';
    const payload = await verifySignedToken(token, env);
    const now = Date.now();
    if (
      !payload ||
      payload.role !== 'guru' ||
      typeof payload.uid !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= now ||
      (requestedUid && payload.uid !== requestedUid)
    ) {
      return jsonResponse(401, {
        verified: false,
        message: 'Sesi guru tidak valid atau telah berakhir. Silakan verifikasi sandi guru kembali.',
      });
    }
    return jsonResponse(200, {
      verified: true,
      uid: payload.uid,
      email: payload.email || '',
      expiresAt: payload.exp,
    });
  }

  const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  const submittedPassword = typeof body?.teacherPassword === 'string' ? body.teacherPassword : '';
  if (!submittedPassword) {
    return jsonResponse(400, { verified: false, message: 'Sandi khusus Panel Guru wajib diisi.' });
  }

  const tokenCheck = await verifyFirebaseIdToken(idToken, env);
  if (!tokenCheck.ok) {
    return jsonResponse(tokenCheck.status, { verified: false, message: tokenCheck.message });
  }

  const now = Date.now();
  const cookies = parseCookies(request.headers.get('cookie'));
  const parsedRl = cookies[RATE_LIMIT_COOKIE]
    ? await verifySignedToken(cookies[RATE_LIMIT_COOKIE], env)
    : null;

  let attempts = 0;
  let firstAttemptAt = now;
  let lockedUntil = 0;
  if (parsedRl && parsedRl.uid === tokenCheck.uid) {
    const prevLockedUntil = Number(parsedRl.lockedUntil || 0);
    const prevFirst = Number(parsedRl.firstAttemptAt || now);
    if (prevLockedUntil > now) {
      lockedUntil = prevLockedUntil;
      attempts = Number(parsedRl.attempts || MAX_FAILED_ATTEMPTS);
      firstAttemptAt = prevFirst;
    } else if (prevLockedUntil === 0 && now - prevFirst <= ATTEMPT_WINDOW_MS) {
      attempts = Number(parsedRl.attempts || 0);
      firstAttemptAt = prevFirst;
    }
  }

  if (lockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntil - now) / 1000));
    const minutesLeft = Math.ceil(retryAfterSeconds / 60);
    return jsonResponse(429, {
      verified: false,
      locked: true,
      remainingAttempts: 0,
      maxAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds,
      message: `Terlalu banyak percobaan sandi salah. Akses Panel Guru dikunci sementara (${minutesLeft} menit lagi).`,
    });
  }

  const expectedHashHex = await getExpectedTeacherHashHex(env);
  const submittedHashHex = await sha256Hex(submittedPassword);
  if (!timingSafeEquals(submittedHashHex, expectedHashHex)) {
    const nextAttempts = attempts + 1;
    const isNowLocked = nextAttempts >= MAX_FAILED_ATTEMPTS;
    const nextLockedUntil = isNowLocked ? now + LOCKOUT_DURATION_MS : 0;
    const rlToken = await signPayload(
      {
        uid: tokenCheck.uid,
        attempts: nextAttempts,
        firstAttemptAt,
        lockedUntil: nextLockedUntil,
      },
      env
    );
    const cookieMaxAgeSec = isNowLocked
      ? Math.ceil(LOCKOUT_DURATION_MS / 1000)
      : Math.ceil(ATTEMPT_WINDOW_MS / 1000);
    const cookieHeader = buildCookieHeader(RATE_LIMIT_COOKIE, rlToken, cookieMaxAgeSec, request);

    if (isNowLocked) {
      return jsonResponse(
        429,
        {
          verified: false,
          locked: true,
          remainingAttempts: 0,
          maxAttempts: MAX_FAILED_ATTEMPTS,
          retryAfterSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
          message: `Batas ${MAX_FAILED_ATTEMPTS} kali percobaan sandi salah tercapai. Akses Panel Guru dikunci sementara selama 5 menit.`,
        },
        cookieHeader
      );
    }

    const remainingAttempts = MAX_FAILED_ATTEMPTS - nextAttempts;
    return jsonResponse(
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

  const clearCookie = buildCookieHeader(RATE_LIMIT_COOKIE, '', 0, request);
  const teacherGrant = await grantFirebaseTeacherAuthority(tokenCheck.uid, tokenCheck.email, env);
  const issuedAt = now;
  const expiresAt = now + SESSION_TTL_MS;
  const sessionToken = await signPayload(
    {
      uid: tokenCheck.uid,
      email: tokenCheck.email,
      role: 'guru',
      iat: issuedAt,
      exp: expiresAt,
    },
    env
  );

  return jsonResponse(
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
    clearCookie
  );
}
