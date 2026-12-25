/* JWT verification with WebCrypto: the algorithm is fixed by the caller (never read from the token), the key is
   found by `kid`, then `iss`, `aud` and `exp` are checked. Used for the Efolusi ID token (EdDSA) and the Cloudflare
   Access token (RS256). Every failure throws; nothing here returns "valid" by default. */
const ALGS = {
  EdDSA: { import: { name: 'Ed25519' }, verify: { name: 'Ed25519' }, kty: 'OKP' },
  RS256: { import: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, verify: { name: 'RSASSA-PKCS1-v1_5' }, kty: 'RSA' }
};

export function b64urlBytes(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function bytesB64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function json(part) {
  return JSON.parse(new TextDecoder().decode(b64urlBytes(part)));
}

/* A key lookup over a JWKS source. The set is kept for 5 minutes (the issuer's own cache time), so a key the issuer
   removes stops working within that. An unknown kid refetches the set, but at most once a minute, so random kids
   cannot make every request fetch. */
export const JWKS_TTL_MS = 5 * 60 * 1000;
export const JWKS_MISS_MS = 60 * 1000;

export function jwksKeys(fetchSet, alg, { clock = () => Date.now() } = {}) {
  let cache = null;
  let fetchedAt = 0;
  const spec = ALGS[alg];
  async function load() {
    const set = await fetchSet();
    const keys = new Map();
    for (const jwk of Array.isArray(set?.keys) ? set.keys : []) {
      if (typeof jwk.kid !== 'string' || jwk.kty !== spec.kty) continue;
      const { kid, alg: _a, use: _u, key_ops: _k, ...material } = jwk;
      keys.set(kid, await crypto.subtle.importKey('jwk', material, spec.import, false, ['verify']));
    }
    cache = keys;
    fetchedAt = clock();
  }
  return async (kid) => {
    if (!cache || clock() - fetchedAt >= JWKS_TTL_MS) await load();
    if (!cache.has(kid) && clock() - fetchedAt >= JWKS_MISS_MS) await load();
    return cache.get(kid) ?? null;
  };
}

export async function verifyJwt(token, { keys, alg, issuer, audience, now, leeway = 60 }) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3) throw new Error('jwt: malformed');
  let header;
  let claims;
  try {
    header = json(parts[0]);
    claims = json(parts[1]);
  } catch {
    throw new Error('jwt: malformed');
  }
  if (header.alg !== alg || !ALGS[alg]) throw new Error('jwt: alg');
  const key = await keys(header.kid);
  if (!key) throw new Error('jwt: kid');
  const ok = await crypto.subtle.verify(ALGS[alg].verify, key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error('jwt: signature');
  if (claims.iss !== issuer) throw new Error('jwt: iss');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(audience)) throw new Error('jwt: aud');
  if (typeof claims.exp !== 'number' || claims.exp + leeway < now) throw new Error('jwt: exp');
  if (typeof claims.nbf === 'number' && claims.nbf - leeway > now) throw new Error('jwt: nbf');
  return claims;
}

/* A JWKS fetcher by URL; jwksKeys decides when to call it. */
export function jwksFromUrl(url, fetchImpl = fetch) {
  return async () => {
    const res = await fetchImpl(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`jwks: status ${res.status}`);
    return res.json();
  };
}
