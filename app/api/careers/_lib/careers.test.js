import { describe, expect, it } from 'vitest';
import { careersApplyEnabled } from './switch.js';
import { CV_MAX_BYTES, checkedPdfStream, parseCvLength } from './cv-upload.js';
import { parseApplication, applyDecision } from './application.js';

const enc = (s) => new TextEncoder().encode(s);
function streamOf(...chunks) {
  return new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(x); c.close(); } });
}
async function drain(stream) {
  const out = [];
  for await (const chunk of stream) out.push(...chunk);
  return new Uint8Array(out);
}

describe('careersApplyEnabled', () => {
  it('is on only for the exact string "true" and the build flag on', () => {
    expect(careersApplyEnabled({ CAREERS_APPLY_ENABLED: 'true' }, true)).toBe(true);
    for (const v of [undefined, '', 'false', 'TRUE', '1', 'yes', true]) {
      expect(careersApplyEnabled({ CAREERS_APPLY_ENABLED: v }, true)).toBe(false);
    }
    expect(careersApplyEnabled(undefined, true)).toBe(false);
  });
  it('stays off while the build flag is off, whatever the runtime setting: no API for roles no page shows', () => {
    expect(careersApplyEnabled({ CAREERS_APPLY_ENABLED: 'true' }, false)).toBe(false);
  });
});

describe('parseCvLength', () => {
  it('accepts a length from 6 bytes up to 5 MB', () => {
    expect(CV_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(parseCvLength('6')).toEqual({ ok: true, length: 6 });
    expect(parseCvLength(String(CV_MAX_BYTES))).toEqual({ ok: true, length: CV_MAX_BYTES });
  });
  it('refuses a missing, malformed, tiny or oversize length', () => {
    expect(parseCvLength(null)).toEqual({ ok: false, code: 'length_required' });
    expect(parseCvLength('abc')).toEqual({ ok: false, code: 'length_required' });
    expect(parseCvLength('1e3')).toEqual({ ok: false, code: 'length_required' });
    expect(parseCvLength('5')).toEqual({ ok: false, code: 'wrong_type' });
    expect(parseCvLength(String(CV_MAX_BYTES + 1))).toEqual({ ok: false, code: 'too_large' });
  });
});

describe('checkedPdfStream', () => {
  it('passes a PDF through unchanged, also when the magic bytes are split over chunks', async () => {
    const out = await drain(checkedPdfStream(streamOf(enc('%P'), enc('DF-1.7 body')), 13));
    expect(new TextDecoder().decode(out)).toBe('%PDF-1.7 body');
  });
  it('fails a body that does not start with %PDF-', async () => {
    await expect(drain(checkedPdfStream(streamOf(enc('<html>hello')), 11))).rejects.toThrow('wrong_type');
  });
  it('fails a body longer than its declared length', async () => {
    await expect(drain(checkedPdfStream(streamOf(enc('%PDF-123456')), 8))).rejects.toThrow('length_mismatch');
  });
  it('fails a body shorter than its declared length', async () => {
    await expect(drain(checkedPdfStream(streamOf(enc('%PDF-1')), 20))).rejects.toThrow('length_mismatch');
  });
});

const good = { role: 'backend-engineer', answer: 'I build Go services and like this team.', phone: '', link: '' };

describe('parseApplication', () => {
  it('accepts the required fields and trims them', () => {
    const r = parseApplication({ ...good, answer: `  ${good.answer}  `, phone: ' +62 812 3456 7890 ', link: 'https://example.com/me' });
    expect(r).toEqual({ ok: true, value: { role: 'backend-engineer', answer: good.answer, phone: '+62 812 3456 7890', link: 'https://example.com/me', lang: 'en' } });
  });
  it('turns empty optional fields into null', () => {
    expect(parseApplication(good).value).toMatchObject({ phone: null, link: null });
  });
  it('refuses an answer under 20 or over 1000 characters', () => {
    expect(parseApplication({ ...good, answer: 'x'.repeat(19) })).toEqual({ ok: false, code: 'answer_length' });
    expect(parseApplication({ ...good, answer: 'x'.repeat(1001) })).toEqual({ ok: false, code: 'answer_length' });
    expect(parseApplication({ ...good, answer: 'x'.repeat(1000) }).ok).toBe(true);
  });
  it('refuses a link that is not https, or longer than 300 characters', () => {
    for (const link of ['http://example.com', 'javascript:alert(1)', 'https://', 'not a url', `https://e.com/${'a'.repeat(300)}`]) {
      expect(parseApplication({ ...good, link })).toEqual({ ok: false, code: 'bad_link' });
    }
  });
  it('refuses a phone with letters or more than 20 characters', () => {
    expect(parseApplication({ ...good, phone: 'call me' })).toEqual({ ok: false, code: 'bad_phone' });
    expect(parseApplication({ ...good, phone: '1'.repeat(21) })).toEqual({ ok: false, code: 'bad_phone' });
  });
  it('refuses a role slug that is not lower case words and hyphens', () => {
    for (const role of ['', '../x', 'Backend', 'a'.repeat(81), 42]) {
      expect(parseApplication({ ...good, role })).toEqual({ ok: false, code: 'bad_role' });
    }
  });
});

describe('applyDecision', () => {
  it('refuses a closed role before anything else', () => {
    expect(applyDecision({ roleOpen: false, received: null })).toEqual({ ok: false, code: 'role_closed' });
  });
  it('refuses a second application while one is received', () => {
    expect(applyDecision({ roleOpen: true, received: { created_at: '2026-12-01T00:00:00Z' } }))
      .toEqual({ ok: false, code: 'already_applied', appliedAt: '2026-12-01T00:00:00Z' });
  });
  it('allows an application when none is in state received (first time, or after withdraw)', () => {
    expect(applyDecision({ roleOpen: true, received: null })).toEqual({ ok: true });
  });
});
