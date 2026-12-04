/**
 * server/firebaseAdminRest.mjs
 * Utilitas backend ringan (tanpa dependensi eksternal) untuk:
 * - Verifikasi Firebase ID Token melalui Identity Toolkit REST API
 * - Pembuatan OAuth2 Access Token Google Service Account (RSA-SHA256)
 * - Konversi nilai JS <-> format Firestore REST API (Value)
 * Berjalan di Vite dev/preview server dan Vercel Serverless Functions.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const FALLBACK_FIREBASE_API_KEY = 'AIzaSyBVBDxu7pNV9xCL3iW9CPDyjiUhQO3BeLE';
const FALLBACK_FIREBASE_PROJECT_ID = 'reaksilab-xi-laju-reaksi';

export function readServerEnvVar(varName) {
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
      // Abaikan jika filesystem tidak tersedia
    }
  }
  return '';
}

export function getFirebaseProjectId() {
  return (
    readServerEnvVar('FIREBASE_PROJECT_ID') ||
    readServerEnvVar('VITE_FIREBASE_PROJECT_ID') ||
    FALLBACK_FIREBASE_PROJECT_ID
  );
}

export function getFirebaseApiKey() {
  return (
    readServerEnvVar('FIREBASE_API_KEY') ||
    readServerEnvVar('VITE_FIREBASE_API_KEY') ||
    FALLBACK_FIREBASE_API_KEY
  );
}

export function getServiceAccountCredentials() {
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

export async function getGoogleServiceAccessToken(creds) {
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

export async function verifyFirebaseIdToken(idToken) {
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

export function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export function fromFirestoreValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    return Array.isArray(v.arrayValue?.values)
      ? v.arrayValue.values.map((item) => fromFirestoreValue(item))
      : [];
  }
  if ('mapValue' in v) {
    const out = {};
    const fields = v.mapValue?.fields || {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(fv);
    }
    return out;
  }
  return undefined;
}

export function fromFirestoreDoc(docJson) {
  if (!docJson?.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(docJson.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

export async function firestoreRestGet(creds, accessToken, collectionName, docId) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`Firestore REST GET ${collectionName}/${docId} gagal (${resp.status})`);
  return fromFirestoreDoc(await resp.json());
}

export async function firestoreRestList(creds, accessToken, collectionName) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}?pageSize=200`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!resp.ok) return [];
  const data = await resp.json();
  return Array.isArray(data?.documents) ? data.documents.map(fromFirestoreDoc).filter(Boolean) : [];
}

export async function firestoreRestSet(creds, accessToken, collectionName, docId, payloadObj) {
  const clean = {};
  for (const [k, v] of Object.entries(payloadObj)) {
    if (v !== undefined) clean[k] = toFirestoreValue(v);
  }
  const maskParams = Object.keys(clean)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(
    docId
  )}?${maskParams}`;
  const resp = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ fields: clean }),
  });
  if (!resp.ok) {
    throw new Error(`Firestore REST PATCH ${collectionName}/${docId} gagal (${resp.status})`);
  }
}

export async function readJsonBody(req) {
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

export function sendJson(res, statusCode, payload, cookieHeader) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  if (cookieHeader) {
    res.setHeader('Set-Cookie', cookieHeader);
  }
  res.end(JSON.stringify(payload));
}
