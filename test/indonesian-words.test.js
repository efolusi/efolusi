import { describe, expect, it } from 'vitest';

import { LOCALES } from '../app/dictionaries/site.mjs';
import { getDictionary } from '../app/dictionaries/config.js';

/* One Indonesian word per thing, the word our readers say (the word list of the bahasa-indonesia skill, settled
   2026-12-24): file, folder, browser, backup, restore, offline, database, plugin, invoice, server, podcast,
   perangkat lunak, langganan, daring. The ruled-out forms below fail wherever they stand in the Indonesian site copy.
   "Pemberitahuan" stays where it means a notice (a privacy notice, a prior notice, a risk notice); a notification is
   "notifikasi". The word for an error message ("Galat" on the 404 page, "Kesalahan" decided on 2026-11-21) is open
   with the owner and not checked here.
   The legal text is exempt until the owner approves word swaps in it (chief, 2026-12-24: a word swap in legal text
   needs the owner's yes, even when the meaning stays): the legal dictionaries (terms, privacy, dpa, sla, aup, cookie,
   trust, from legal-id.js and the shared legal-base-id.js) are left out here. The pending swaps are listed in the
   notes for the next legal version; when they ship, this test covers the legal files too. */
const FAULTS = /\b(berkas\w*|map|peramban|cadangan\w*|(di|me)?pulihkan|luring|basis data\w*|pengaya|faktur|peladen|siniar|software|subscription|online)\b/i;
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

const LEGAL = new Set(['terms', 'privacy', 'dpa', 'sla', 'aup', 'cookie', 'trust']);
const rest = Object.fromEntries(Object.entries(getDictionary('id')).filter(([key]) => !LEGAL.has(key)));
const texts = [...strings(LOCALES.id, 'site.id'), ...strings(rest, 'dictionary.id')];

describe('the Indonesian copy uses the settled word for each thing', () => {
  it('reads the site copy it guards, and leaves the legal text out', () => {
    expect(texts.length).toBeGreaterThan(400);
    expect(texts.some(([, t]) => t.includes('Pemberitahuan privasi'))).toBe(true);
    expect(texts.some(([path]) => /^dictionary\.id\.(terms|privacy|dpa|sla|aup|cookie|trust)\b/.test(path))).toBe(false);
    expect(Object.keys(getDictionary('id')).filter((key) => LEGAL.has(key)).sort()).toEqual([...LEGAL].sort());
  });

  it('has none of the forms the word list rules out', () => {
    expect(texts.filter(([, t]) => FAULTS.test(t)).map(([path, t]) => `${path}: ${t.match(FAULTS)[0]}`)).toEqual([]);
  });

  it('says "pemberitahuan" only for a notice', () => {
    expect(texts.filter(([, t]) => NOTICE.test(t)).map(([path, t]) => `${path}: ${t}`)).toEqual([]);
  });

  it('the checks catch the faults and let the right words through', () => {
    for (const bad of ['hapus berkasnya', 'penyimpanan peramban', 'kode cadangan', 'Basis data', 'perusahaan software', 'menerima pemberitahuan itu', 'peladen', 'siniar']) {
      expect(FAULTS.test(bad) || NOTICE.test(bad), bad).toBe(true);
    }
    for (const good of ['hapus file-nya', 'penyimpanan browser', 'kode backup', 'Database', 'perangkat lunak', 'Dicadangkan untuk holder', 'pemberitahuan privasi', 'dengan pemberitahuan wajar', 'Pemberitahuan ini', 'sitemap', 'server', 'podcast', 'kesalahan']) {
      expect(FAULTS.test(good) || NOTICE.test(good), good).toBe(false);
    }
    expect(NOTICE_OK.test('pemberitahuan sebelumnya')).toBe(true);
  });
});
