import { describe, expect, it } from 'vitest';

import { LOCALES } from '../app/dictionaries/site.mjs';
import { getDictionary } from '../app/dictionaries/config.js';

/* One Indonesian word per thing, the word our readers say (the word list of the bahasa-indonesia skill, settled
   2026-12-24): file, folder, browser, backup, restore, offline, database, plugin, invoice, server, podcast,
   perangkat lunak, langganan, daring. The ruled-out forms below fail wherever they stand in the Indonesian site copy.
   "Pemberitahuan" stays where it means a notice (a privacy notice, a prior notice, a risk notice); a notification is
   "notifikasi". The visible word for an error is "Error" (decided 2026-12-24, so the 404 page reads "Error 404"), never
   "galat".
   The legal dictionaries (terms, privacy, dpa, sla, aup, cookie, trust, from legal-id.js and the shared
   legal-base-id.js) are covered too, since the legal version of 2026-12-25 took the word swaps in. */
const FAULTS = /\b(berkas\w*|map|peramban|cadangan\w*|(di|me)?pulihkan|luring|basis data\w*|pengaya|faktur|peladen|siniar|software|subscription|online|galat)\b/i;
const NOTICE = /\bpemberitahuan(?!( privasi| ini| wajar| sebelumnya| risikonya)|nya\b)/i;
const NOTICE_OK = /\bpemberitahuan( privasi| ini| wajar| sebelumnya| risikonya)/i;

/** Every string under a value, with the path it sits at. */
function strings(value, path, out = []) {
  if (typeof value === 'string') out.push([path, value]);
  else if (typeof value === 'function') return out;
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) strings(item, `${path}.${key}`, out);
  return out;
}

const LEGAL = ['terms', 'privacy', 'dpa', 'sla', 'aup', 'cookie', 'trust'];
/* One exception, as narrow as it can be: the owner approved the careers privacy text word for word on 2026-12-26
   ("ikuti saran", on the exact text of the careers plan), and that text says "cadangan". Only this sentence, only at
   this path, is let through; the word stays ruled out everywhere else, in this string too. */
const APPROVED = { path: 'dictionary.id.careersApply.privacy[1]', sentence: 'Data yang sudah dihapus dapat tetap ada di cadangan hingga 30 hari.' };
const withoutApproved = ([path, t]) => [path, path === APPROVED.path ? t.replace(APPROVED.sentence, '') : t];
const texts = [...strings(LOCALES.id, 'site.id'), ...strings(getDictionary('id'), 'dictionary.id')].map(withoutApproved);

describe('the Indonesian copy uses the settled word for each thing', () => {
  it('reads the site copy and the legal text it guards', () => {
    expect(texts.length).toBeGreaterThan(400);
    expect(texts.some(([, t]) => t.includes('Pemberitahuan privasi'))).toBe(true);
    for (const kind of LEGAL) expect(texts.some(([path]) => path.startsWith(`dictionary.id.${kind}.`)), kind).toBe(true);
  });

  it('has none of the forms the word list rules out', () => {
    expect(texts.filter(([, t]) => FAULTS.test(t)).map(([path, t]) => `${path}: ${t.match(FAULTS)[0]}`)).toEqual([]);
  });

  it('lets the approved careers sentence through, and only there', () => {
    const raw = strings(getDictionary('id'), 'dictionary.id');
    expect(raw.find(([path]) => path === APPROVED.path)[1]).toContain(APPROVED.sentence);
    expect(FAULTS.test(withoutApproved([APPROVED.path, `${APPROVED.sentence} Simpan di cadangan.`])[1])).toBe(true);
    expect(FAULTS.test(withoutApproved(['dictionary.id.privacy.x', APPROVED.sentence])[1])).toBe(true);
  });

  it('says "pemberitahuan" only for a notice', () => {
    expect(texts.filter(([, t]) => NOTICE.test(t)).map(([path, t]) => `${path}: ${t}`)).toEqual([]);
  });

  it('the checks catch the faults and let the right words through', () => {
    for (const bad of ['hapus berkasnya', 'penyimpanan peramban', 'kode cadangan', 'Basis data', 'perusahaan software', 'menerima pemberitahuan itu', 'peladen', 'siniar', 'Galat 404']) {
      expect(FAULTS.test(bad) || NOTICE.test(bad), bad).toBe(true);
    }
    for (const good of ['hapus file-nya', 'penyimpanan browser', 'kode backup', 'Database', 'perangkat lunak', 'Dicadangkan untuk holder', 'pemberitahuan privasi', 'dengan pemberitahuan wajar', 'Pemberitahuan ini', 'sitemap', 'server', 'podcast', 'kesalahan', 'Error 404']) {
      expect(FAULTS.test(good) || NOTICE.test(good), good).toBe(false);
    }
    expect(NOTICE_OK.test('pemberitahuan sebelumnya')).toBe(true);
  });
});
