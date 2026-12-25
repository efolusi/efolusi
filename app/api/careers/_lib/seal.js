import { b64urlBytes, bytesB64url } from './jwt.js';

/* Values the browser keeps for us (the session, the sign-in flow) are sealed with AES-GCM under a key derived from
   one secret per purpose (HKDF), so a value sealed for one purpose does not open as another. */
export async function sealKey(secretB64, purpose) {
  const raw = Uint8Array.from(atob(secretB64), (c) => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(`efolusi-careers/${purpose}`) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function seal(value, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value))));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv);
  out.set(ct, 12);
  return bytesB64url(out);
}

/* The value, or null for anything that does not open. */
export async function unseal(text, key) {
  try {
    const bytes = b64urlBytes(text);
    if (bytes.length < 29) return null;
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
}
