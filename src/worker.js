// Coldham Manor BnB: Cloudflare Worker API.
// Static files in /public are served by Workers Static Assets; this Worker
// only handles /api/*. Content lives in Workers KV, secrets in Worker secrets.

import { SEED } from './seed.js';

const DOC_KEYS = ['public', 'private', 'calendar', 'reviews'];
const COOKIE = { guest: 'cm_guest', admin: 'cm_admin' };
const TTL = { guest: 60 * 60 * 24 * 14, admin: 60 * 60 * 12 }; // 14 days / 12 hours
const MAX_FAILS = 5; // wrong attempts allowed per IP...
const FAIL_WINDOW = 15 * 60; // ...per 15 minutes
const MAX_BODY_BYTES = 200 * 1024;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // admin resizes photos before upload, so ~300 KB is typical
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_ID = /^[a-f0-9]{24}$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await route(request, env, url, ctx);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Something went wrong on our side.' }, 500);
    }
  },
};

async function route(request, env, url, ctx) {
  const { pathname } = url;
  const method = request.method;
  if (method !== 'GET') assertSameOrigin(request, url);

  // ---- Photos uploaded from /admin (stored in KV, public like the rest of the listing) ----
  const img = pathname.match(/^\/api\/img\/([a-f0-9]+)$/);
  if (img && method === 'GET') return servePhoto(request, env, ctx, img[1]);

  // ---- Public ----
  if (pathname === '/api/content' && method === 'GET') {
    const [pub, calendar, reviews] = await Promise.all(['public', 'calendar', 'reviews'].map((k) => getDoc(env, k)));
    const guest = (await hasSession(request, env, 'guest')) || (await hasSession(request, env, 'admin'));
    const body = { public: pub, calendar, reviews, guest };
    if (guest) body.private = await getDoc(env, 'private');
    return json(body);
  }

  // ---- Guest code ----
  if (pathname === '/api/guest/login' && method === 'POST') {
    const { code } = await readJson(request);
    return login(request, env, 'guest', normaliseCode(code));
  }
  if (pathname === '/api/guest/logout' && method === 'POST') return logout(request, 'guest');

  // ---- Admin ----
  if (pathname === '/api/admin/login' && method === 'POST') {
    const { password } = await readJson(request);
    return login(request, env, 'admin', typeof password === 'string' ? password : '');
  }
  if (pathname === '/api/admin/logout' && method === 'POST') return logout(request, 'admin');
  if (pathname === '/api/admin/session' && method === 'GET') {
    return json({ admin: await hasSession(request, env, 'admin') });
  }
  if (pathname === '/api/admin/data' && method === 'GET') {
    await requireAdmin(request, env);
    const docs = await Promise.all(DOC_KEYS.map((k) => getDoc(env, k)));
    return json(Object.fromEntries(DOC_KEYS.map((k, i) => [k, docs[i]])));
  }
  if (pathname === '/api/admin/photo' && method === 'POST') {
    await requireAdmin(request, env);
    return uploadPhoto(request, env);
  }
  const m = pathname.match(/^\/api\/admin\/data\/([a-z]+)$/);
  if (m && method === 'PUT') {
    await requireAdmin(request, env);
    const key = m[1];
    if (!DOC_KEYS.includes(key)) throw new HttpError(404, 'Unknown section');
    const clean = validate(key, await readJson(request));
    const before = key === 'public' ? await getDoc(env, key) : null;
    await env.KV.put(`doc:${key}`, JSON.stringify(clean));
    if (before) await deleteUnusedPhotos(env, before, clean);
    return json({ ok: true, saved: key });
  }

  throw new HttpError(404, 'Not found');
}

// ---------- Content ----------

async function getDoc(env, key) {
  const stored = await env.KV.get(`doc:${key}`, 'json');
  return stored ?? structuredClone(SEED[key]);
}

function validate(key, data) {
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (!isObj(data)) throw new HttpError(400, `${key} must be a JSON object`);
  if (key === 'reviews') {
    if (!Array.isArray(data.items) || !Array.isArray(data.categories)) {
      throw new HttpError(400, 'reviews needs "items" and "categories" lists');
    }
  }
  if (key === 'calendar') {
    const clean = {};
    for (const [date, v] of Object.entries(data)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isObj(v)) continue;
      if (v.status !== 'booked' && v.status !== 'unavailable') continue; // "available" = not stored
      clean[date] = { status: v.status, label: String(v.label ?? '').slice(0, 120) };
    }
    return clean;
  }
  return data;
}

// ---------- Photos ----------

async function uploadPhoto(request, env) {
  const type = (request.headers.get('Content-Type') || '').split(';')[0].trim();
  if (!PHOTO_TYPES.includes(type)) throw new HttpError(415, 'Only JPEG, PNG or WebP photos.');
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) throw new HttpError(400, 'Empty file');
  if (bytes.length > MAX_PHOTO_BYTES) throw new HttpError(413, 'Photo too big (max 5 MB).');
  if (sniffType(bytes) !== type) throw new HttpError(415, "That file doesn't look like a photo.");
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.KV.put(`img:${id}`, bytes, { metadata: { type } });
  return json({ ok: true, src: `/api/img/${id}` });
}

async function servePhoto(request, env, ctx, id) {
  if (!PHOTO_ID.test(id)) throw new HttpError(404, 'Not found');
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const hit = cache && (await cache.match(request));
  if (hit) return hit;
  const { value, metadata } = await env.KV.getWithMetadata(`img:${id}`, 'arrayBuffer');
  if (!value || !PHOTO_TYPES.includes(metadata?.type)) throw new HttpError(404, 'Photo not found');
  const res = new Response(value, {
    headers: { 'Content-Type': metadata.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
  if (cache) ctx?.waitUntil(cache.put(request, res.clone()));
  return res;
}

function sniffType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

// Photos removed from the listing are deleted from KV when you save, so storage doesn't fill up.
async function deleteUnusedPhotos(env, before, after) {
  const ids = (doc) => new Set([...JSON.stringify(doc).matchAll(/\/api\/img\/([a-f0-9]{24})/g)].map((x) => x[1]));
  const keep = ids(after);
  await Promise.all([...ids(before)].filter((id) => !keep.has(id)).map((id) => env.KV.delete(`img:${id}`)));
}

// ---------- Auth ----------

function normaliseCode(code) {
  return typeof code === 'string' ? code.trim().toLowerCase() : '';
}

function roleSecret(env, role) {
  return role === 'guest' ? normaliseCode(env.GUEST_CODE) : env.ADMIN_PASSWORD || '';
}

function assertConfigured(env, role) {
  if (!roleSecret(env, role)) {
    throw new HttpError(503, `${role === 'guest' ? 'GUEST_CODE' : 'ADMIN_PASSWORD'} is not set on the server yet.`);
  }
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    throw new HttpError(503, 'SESSION_SECRET is not set on the server (needs 32+ characters).');
  }
}

async function login(request, env, role, given) {
  assertConfigured(env, role);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const rlKey = `ratelimit:${role}:${ip}`;
  const fails = Number(await env.KV.get(rlKey)) || 0;
  if (fails >= MAX_FAILS) throw new HttpError(429, 'Too many wrong attempts. Try again in 15 minutes.');

  if (!given || !(await safeEqual(given, roleSecret(env, role)))) {
    await env.KV.put(rlKey, String(fails + 1), { expirationTtl: FAIL_WINDOW });
    throw new HttpError(401, role === 'guest' ? "That code didn't work. Check the message from your hosts." : 'Wrong password.');
  }
  if (fails) await env.KV.delete(rlKey);

  const token = await signToken(env, role, TTL[role]);
  return json({ ok: true }, 200, { 'Set-Cookie': makeCookie(request, COOKIE[role], token, TTL[role]) });
}

function logout(request, role) {
  return json({ ok: true }, 200, { 'Set-Cookie': makeCookie(request, COOKIE[role], '', 0) });
}

async function requireAdmin(request, env) {
  if (!(await hasSession(request, env, 'admin'))) throw new HttpError(401, 'Please log in again.');
}

// Session token = "<role>.<expiry>.<HMAC signature>". The signing key mixes in the
// guest code / admin password, so changing either one logs everybody out.
async function signingKey(env, role) {
  const material = new TextEncoder().encode(`${env.SESSION_SECRET}|${role}|${roleSecret(env, role)}`);
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function signToken(env, role, ttl) {
  const payload = `${role}.${Math.floor(Date.now() / 1000) + ttl}`;
  const sig = await crypto.subtle.sign('HMAC', await signingKey(env, role), new TextEncoder().encode(payload));
  return `${payload}.${b64url(sig)}`;
}

async function hasSession(request, env, role) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32 || !roleSecret(env, role)) return false;
  const token = readCookie(request, COOKIE[role]);
  const parts = token ? token.split('.') : [];
  if (parts.length !== 3 || parts[0] !== role) return false;
  if (!(Number(parts[1]) > Date.now() / 1000)) return false;
  try {
    return await crypto.subtle.verify(
      'HMAC',
      await signingKey(env, role),
      fromB64url(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
  } catch {
    return false;
  }
}

async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

// ---------- HTTP helpers ----------

function assertSameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) throw new HttpError(403, 'Cross-site request blocked');
}

async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) {
    throw new HttpError(415, 'Expected JSON');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'That is a lot of content. Try something smaller.');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function makeCookie(request, name, value, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`;
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
