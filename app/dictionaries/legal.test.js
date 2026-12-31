import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { legalLinks, parseInline } from '../lib/legal-inline.js';
import * as baseEn from './legal-base-en.js';
import * as baseId from './legal-base-id.js';
import * as en from './legal-en.js';
import * as id from './legal-id.js';

const DOCS = { en, id };
const BASES = { en: baseEn, id: baseId };
const KINDS = ['terms', 'privacy', 'dpa', 'sla', 'aup', 'cookie', 'trust'];
const PAY_KINDS = ['dpa', 'sla', 'aup', 'cookie', 'trust'];
const ENTITY = 'PT Efolusi Dunia Teknologi';
const ADDRESS = 'Bumi Cikande Indah, Blok D12 No 15, Cikande, Kab. Serang, Banten 42186';

const ids = (doc) => [
  ...doc.sections.map((s) => s.id),
  ...doc.sections.flatMap((s) => s.blocks.filter((b) => b && b.h3).map((b) => b.id))
];

const allText = (value) =>
  typeof value === 'string'
    ? [value]
    : Array.isArray(value)
      ? value.flatMap(allText)
      : value && typeof value === 'object'
        ? Object.values(value).flatMap(allText)
        : [];

const walk = (dir) =>
  readdirSync(new URL(`../../${dir}/`, import.meta.url)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(new URL(`../../${rel}`, import.meta.url)).isDirectory() ? walk(rel) : [rel];
  });

const section = (doc, key) => allText(doc.sections.find((x) => x.id === key)).join(' ');

/* The Efolusi Pay text is a draft carried as it is, marked as not in effect; checks of the base and the site part leave it out. */
const withoutPay = (doc) => ({ ...doc, sections: doc.sections.filter((s) => s.id !== 'pay') });

describe('the base text every product uses', () => {
  it('has the same sections in English and Indonesian', () => {
    for (const kind of ['terms', 'privacy']) {
      for (const half of ['before', 'after']) {
        expect(baseId[kind][half].map((s) => s.id), `${kind} ${half}`).toEqual(baseEn[kind][half].map((s) => s.id));
      }
    }
  });

  it('can be copied to a product site: the two files import nothing but each other', () => {
    for (const file of ['legal-base-en.js', 'legal-base-id.js']) {
      const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
      const imports = [...source.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
      expect(imports.filter((path) => !/^\.\/legal-base-(en|id)\.js$/.test(path)), file).toEqual([]);
    }
  });

  it('names no product, site or account, so it is true on every product site', () => {
    for (const [lang, base] of Object.entries(BASES)) {
      const text = allText([base.terms, base.privacy]).join('\n');
      // hi@efolusi.com and security@efolusi.com are the company's addresses and may stand in the base; a site address may not.
      expect(text.match(/\b(Komando|Kongkow|Trady|Cuwan|Toolips|Meridian|Glamor)\b|(?<!@)\b[\w.]*efolusi\.com/gi) ?? [], lang).toEqual([]);
    }
  });

  it('holds no payment, price or refund clause, because no plan is for sale', () => {
    for (const [lang, base] of Object.entries(BASES)) {
      const text = allText([base.terms, base.privacy]).join('\n');
      expect(text.match(/refund|pengembalian dana|price|harga|subscription|langganan berbayar|checkout|billing|tagihan/gi) ?? [], lang).toEqual([]);
    }
  });

  it('says what software that runs on your device means for your data', () => {
    expect(section({ sections: baseEn.terms.before }, 'device')).toMatch(/we receive none of the data/);
    expect(section({ sections: baseId.terms.before }, 'device')).toMatch(/kami tidak menerima data/);
    expect(section({ sections: baseEn.privacy.before }, 'device')).toMatch(/We do not receive it/);
    expect(section({ sections: baseId.privacy.before }, 'device')).toMatch(/Kami tidak menerimanya/);
  });

  it('gives the legal bases, the transfer safeguard and the GDPR rights', () => {
    const privacy = { sections: [...baseEn.privacy.before, ...baseEn.privacy.after] };
    expect(section(privacy, 'bases')).toMatch(/Contract[\s\S]*Legitimate interests[\s\S]*Consent[\s\S]*Legal obligation/);
    expect(section(privacy, 'bases')).toMatch(/Article 6\(1\)/);
    expect(section(privacy, 'transfers')).toMatch(/standard contractual clauses/);
    expect(section(privacy, 'rights')).toMatch(/GDPR/);
    expect(section(privacy, 'rights')).toMatch(/data protection authority/);
    const privacyId = { sections: [...baseId.privacy.before, ...baseId.privacy.after] };
    expect(section(privacyId, 'transfers')).toMatch(/klausul kontrak standar/);
  });

  it('writes the date of the top line in the page language, beside the version, for any day', () => {
    // Literal expectations: the line a reader sees, not the formatter's own output.
    expect(baseEn.terms.metaLine('2027-01-05')).toBe('PT Efolusi Dunia Teknologi · Version 2026-12-25 · Last updated 5 January 2027');
    expect(baseId.privacy.metaLine('2027-01-05')).toBe('PT Efolusi Dunia Teknologi · Versi 2026-12-25 · Terakhir diperbarui 5 Januari 2027');
    expect(baseEn.privacy.metaLine('2026-12-31')).toMatch(/Last updated 31 December 2026$/);
    for (const base of Object.values(BASES)) {
      for (const kind of ['terms', 'privacy']) expect(base[kind].updated, kind).toBe(baseEn.LEGAL_UPDATED);
    }
  });

  it('gives one Web Analytics paragraph that a site switches on, with the same facts in both languages', () => {
    const facts = {
      en: [/^\*\*Visit statistics:\*\* Cloudflare Web Analytics runs on the site\./, /each page view/, /how long the page took to load/, /query string/, /the page that linked to it/, /country, browser, operating system and type of device/, /sets no cookie and keeps nothing in your browser storage/, /does not use it to follow you from one website to another/, /7 days[^.]*10 percent/, /last six months/, /Legal basis: legitimate interests/],
      id: [/^\*\*Statistik kunjungan:\*\* Web Analytics milik Cloudflare berjalan di situs ini\./, /setiap kunjungan halaman/, /berapa lama halaman itu dimuat/, /query string/, /halaman yang menautkannya/, /negara, browser, sistem operasi, dan jenis perangkat/, /tidak memasang cookie dan tidak menyimpan apa pun di penyimpanan browser/, /tidak memakainya untuk mengikuti Anda dari satu situs web ke situs web lain/, /7 hari[^.]*10 persen/, /enam bulan terakhir/, /Dasar pemrosesan: kepentingan yang sah/]
    };
    for (const [lang, base] of Object.entries(BASES)) {
      for (const fact of facts[lang]) expect(base.webAnalytics, `${lang} ${fact}`).toMatch(fact);
      // It is a block for any site, so it names no site.
      expect(base.webAnalytics, lang).not.toMatch(/efolusi\.com|Komando|Kongkow|Trady|Cuwan|Toolips/);
    }
  });

  it('gives one Google Analytics paragraph that a site behind the consent bar switches on, with the same facts in both languages', () => {
    const facts = {
      en: [/^\*\*Google Analytics, only if you accept it:\*\* a bar on the site asks/, /Until you accept, the site loads nothing from Google\./, /which processes the data for us/, /scroll to the end of a page, follow a link to another website, download a file, start or send a form, or search the site/, /browser, operating system, device type, screen size and language/, /discards it; it does not store the IP address/, /_ga and _ga_<id>[^.]*for up to two years/, /Advertising features and Google signals are off/, /Google keeps the data for \*\*2 months\*\*/, /Legal basis: consent\./, /\*\*Cookie settings\*\* at the bottom of every page/, /\(https:\/\/tools\.google\.com\/dlpage\/gaoptout\)/],
      id: [/^\*\*Google Analytics, hanya jika Anda setuju:\*\* sebuah bilah di situs menanyakan/, /Sebelum Anda setuju, situs ini tidak memuat apa pun dari Google\./, /yang memproses data itu untuk kami/, /menggulir sampai akhir halaman, membuka tautan ke situs web lain, mengunduh file, mulai mengisi atau mengirim formulir, atau mencari di situs/, /browser, sistem operasi, jenis perangkat, ukuran layar, dan bahasa Anda/, /lalu membuangnya; Google tidak menyimpan alamat IP itu/, /_ga dan _ga_<id>[^.]*paling lama dua tahun/, /Fitur iklan dan Google signals dimatikan/, /Google menyimpan data ini selama \*\*2 bulan\*\*/, /Dasar pemrosesan: persetujuan\./, /\*\*Pengaturan cookie\*\* di bagian bawah setiap halaman/, /\(https:\/\/tools\.google\.com\/dlpage\/gaoptout\)/]
    };
    for (const [lang, base] of Object.entries(BASES)) {
      for (const fact of facts[lang]) expect(base.googleAnalytics, `${lang} ${fact}`).toMatch(fact);
      expect(base.googleAnalytics, lang).not.toMatch(/efolusi\.com|Komando|Kongkow|Trady|Cuwan|Toolips|14 months|14 bulan/);
    }
  });

  it('keeps the Indonesian corrections of 2026-12-23: "akun pada kami", and no comma before "dan" that joins two clauses or two items', () => {
    const text = allText([baseId.terms, baseId.privacy]).join('\n');
    expect(text).not.toMatch(/akun di kami/);
    expect(text.match(/akun pada kami/g)).toHaveLength(3);
    for (const fixed of [
      'menyebut lisensi itu dan lisensi itulah',
      'yang kami jalankan dan kami bisa melaporkan',
      'Sugeng Agung Suganda. Kami memakainya',
      'memakai produk kapan saja dan Anda bisa menghapus',
      'di bagian atas halaman. Tiap versi berlaku sejak',
      'untuk permintaan Anda. Mereka menanganinya',
      // Kept with its comma: without it, "dan memberikan salinannya" can read as part of "apakah".
      'tentang Anda, dan memberikan salinannya',
      'memang Anda. Kami membalas',
      'tanggal baru. Versi itu berlaku',
      'ketentuan ini, serta keluhan',
      'ke sebuah produk dan apa yang dibuat produk untuk Anda tetap milik Anda'
    ]) {
      expect(text, fixed).toContain(fixed);
    }
  });

  it('tells people to report a security issue privately, never in a public issue', () => {
    expect(section({ sections: baseEn.terms.after }, 'contact')).toMatch(/privately[\s\S]*public issue/);
    expect(section({ sections: baseEn.privacy.after }, 'security')).toMatch(/privately[\s\S]*public issue/);
    expect(section({ sections: baseId.terms.after }, 'contact')).toMatch(/secara pribadi[\s\S]*issue publik/);
  });
});

describe('the efolusi.com pages: the base text and the parts of this site', () => {
  it('ships the same sections and anchors in English and Indonesian', () => {
    for (const kind of KINDS) {
      expect(ids(id[kind]), kind).toEqual(ids(en[kind]));
    }
  });

  it('puts every base section on the page, in the base order, with the parts in between', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const kind of ['terms', 'privacy']) {
        const page = docs[kind].sections.map((s) => s.id);
        const { before, after } = BASES[lang][kind];
        expect(page.slice(0, before.length), `${lang} ${kind}`).toEqual(before.map((s) => s.id));
        expect(page.slice(page.length - after.length), `${lang} ${kind}`).toEqual(after.map((s) => s.id));
      }
    }
  });

  it('keeps the anchors other pages and products link to', () => {
    expect(ids(en.terms)).toEqual(expect.arrayContaining(['scope', 'account', 'komando', 'pay', 'law', 'contact']));
    expect(ids(en.privacy)).toEqual(expect.arrayContaining(['account', 'deletion', 'rights', 'cookies', 'pay']));
  });

  it('resolves every in-page and cross-page anchor', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      const own = Object.fromEntries(KINDS.map((kind) => [kind, ids(docs[kind])]));
      for (const kind of KINDS) {
        for (const href of legalLinks(docs[kind], lang)) {
          const local = href.match(/^#(.+)$/);
          if (local) expect(own[kind], `${lang} ${kind} ${href}`).toContain(local[1]);
          const cross = href.match(/^\/(en|id)\/(terms|privacy|dpa|sla|aup|cookie|trust)(?:#(.+))?$/);
          if (cross) {
            expect(cross[1]).toBe(lang);
            if (cross[3]) expect(own[cross[2]], `${lang} ${kind} ${href}`).toContain(cross[3]);
          }
          expect(href, `${lang} ${kind}`).not.toMatch(/\{(terms|privacy)\}/);
        }
      }
    }
  });

  it('shows no internal drafting note: no "§10", "go-live" or note to counsel on a public page', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const kind of KINDS) {
        expect(allText(docs[kind]).join('\n'), `${lang} ${kind}`).not.toMatch(/§\s?10|go-live|Note \(|Catatan §/);
      }
    }
  });

  it('says the Komando apps are coming soon and that these terms will cover them when they are released', () => {
    expect(section(en.terms, 'komando')).toContain(
      'The Komando apps for Mac, iPhone and iPad are coming soon; these terms will cover them when they are released. There is no web app.'
    );
    expect(section(id.terms, 'komando')).toContain(
      'Aplikasi Komando untuk Mac, iPhone, dan iPad segera hadir; ketentuan ini akan berlaku untuknya saat aplikasi itu dirilis. Tidak ada aplikasi web.'
    );
    expect(allText([en.terms, id.terms]).join('\n')).not.toMatch(/in testing|sedang diuji/);
  });

  it('has a Zoyya part in terms and privacy, in both languages, named in the scope and the description', () => {
    for (const docs of [en, id]) {
      for (const kind of ['terms', 'privacy']) {
        expect(ids(docs[kind])).toContain('zoyya');
        expect(docs[kind].meta.description).toContain('Zoyya');
        const order = ids(docs[kind]);
        expect(order.indexOf('zoyya')).toBe(order.indexOf('komando') + 1);
      }
    }
    expect(section(en.privacy, 'zoyya')).toContain('The only call Zoyya makes over the network is a DNS lookup');
    expect(section(id.privacy, 'zoyya')).toContain('Satu-satunya panggilan Zoyya lewat jaringan adalah pencarian DNS');
    expect(section(en.terms, 'zoyya')).toContain('Use Zoyya only on computers that you own or may manage');
    expect(section(id.terms, 'zoyya')).toContain('Pakai Zoyya hanya pada komputer milik Anda');
  });

  it('has a Serv part in terms and privacy, in both languages, right after Zoyya', () => {
    for (const docs of [en, id]) {
      for (const kind of ['terms', 'privacy']) {
        const order = ids(docs[kind]);
        expect(order.indexOf('serv')).toBe(order.indexOf('zoyya') + 1);
        expect(docs[kind].meta.description).toContain('Serv');
      }
    }
    expect(section(en.privacy, 'serv')).toContain('What is written to a chain cannot be deleted, by you, by Serv or by us.');
    expect(section(id.privacy, 'serv')).toContain('Apa yang ditulis ke sebuah chain tidak bisa dihapus, baik oleh Anda, oleh Serv, maupun oleh kami.');
    expect(section(en.terms, 'serv')).toContain('We run no node and no chain for Serv');
    expect(section(id.terms, 'serv')).toContain('Kami tidak menjalankan node atau chain apa pun untuk Serv');
  });

  it('links no draft document from the text of terms, privacy and trust: its name stays, as plain words', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const kind of ['terms', 'privacy', 'trust']) {
        const drafts = legalLinks(docs[kind], lang).filter((href) => /^\/(en|id)\/(dpa|sla|aup|cookie)(#|$)/.test(href));
        expect(drafts, `${lang} ${kind}`).toEqual([]);
      }
    }
    expect(section(en.terms, 'pay')).toContain('together with the [Privacy Policy](/{lang}/privacy#pay), DPA, and AUP, which form');
    expect(section(id.terms, 'pay')).toContain('beserta [Privacy Policy](/{lang}/privacy#pay), DPA, dan AUP yang menjadi');
    expect(section(en.privacy, 'cookies')).toContain('is on its own page: Efolusi Pay cookie policy.');
    expect(section(id.privacy, 'cookies')).toContain('ada di halamannya sendiri: Kebijakan cookie Efolusi Pay.');
  });

  it('has unique anchors on every page, so a link never lands on the wrong place', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const kind of KINDS) {
        const found = ids(docs[kind]);
        expect(found.length, `${lang} ${kind}`).toBe(new Set(found).size);
      }
    }
  });

  it('carries the 2026-12-25 version that my.efolusi.com must be configured with, and the date of the last change', () => {
    expect(baseEn.LEGAL_VERSION).toBe('2026-12-25');
    expect(baseEn.LEGAL_UPDATED).toBe('2026-12-25');
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const kind of ['terms', 'privacy']) {
        expect(docs[kind].metaLine, `${lang} ${kind}`).toBe(
          lang === 'en'
            ? 'PT Efolusi Dunia Teknologi · Version 2026-12-25 · Last updated 28 December 2026'
            : 'PT Efolusi Dunia Teknologi · Versi 2026-12-25 · Terakhir diperbarui 28 Desember 2026'
        );
      }
    }
    expect(JSON.stringify(DOCS)).not.toMatch(/sentry/i);
  });

  it('names the published entity, address, the contact inbox and the security inbox, and no other', () => {
    for (const docs of Object.values(DOCS)) {
      for (const kind of ['terms', 'privacy']) {
        const text = allText(docs[kind]).join('\n');
        expect(text).toContain(ENTITY);
        expect(text).toContain(ADDRESS);
        expect(text).toContain('hi@efolusi.com');
        expect(text).toContain('security@efolusi.com');
        expect([...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g))].sort()).toEqual(['hi@efolusi.com', 'security@efolusi.com']);
      }
    }
  });

  it('names the court, the liability floor, the hosts and the log period in both languages', () => {
    const facts = {
      en: [/district court \(Pengadilan Negeri\)/, /USD 100/, /Contabo in Germany/, /Cloudflare in Europe/, /access logs, which hold IP addresses[^*]*Kept for 14 days/, /Web Analytics runs on the site\. For each page view/],
      id: [/pengadilan negeri yang berwenang/, /USD 100/, /Contabo di Jerman/, /Cloudflare di Eropa/, /log akses, yang memuat alamat IP[^*]*Disimpan selama 14 hari/, /Web Analytics milik Cloudflare berjalan di situs ini\. Untuk setiap kunjungan halaman/]
    };
    for (const [lang, docs] of Object.entries(DOCS)) {
      const text = allText([docs.terms, docs.privacy]).join('\n');
      for (const fact of facts[lang]) expect(text, `${lang} ${fact}`).toMatch(fact);
      expect(text, lang).not.toMatch(/switched on|diaktifkan untuk situs/);
    }
  });

  it('switches the base Web Analytics paragraph on in the efolusi.com part, word for word, and keeps no paragraph of its own', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      const list = docs.privacy.sections.find((s) => s.id === 'website').blocks.find((b) => b && b.ul).ul;
      expect(list, lang).toContain(BASES[lang].webAnalytics);
      expect(list.filter((item) => /Web Analytics/.test(item)), lang).toHaveLength(1);
    }
  });

  it('switches the base Google Analytics paragraph on right after Web Analytics, and names Google, the consent choice and the periods', () => {
    const facts = {
      en: ['Your choice in the cookie bar: one year, in your browser storage under efolusi-consent; it is not a cookie.', 'Google Analytics cookies, if you accept: up to two years. Google Analytics data: 2 months.', 'Google (Google Analytics, only if you accept it)', 'and, on efolusi.com and only if you accept it, for Google Analytics. They use no advertising cookies.', 'it sets the cookies _ga and _ga_<id> for up to two years; Cookie settings at the bottom of every page changes your answer and, on a no, deletes them.'],
      id: ['Pilihan Anda di bilah cookie: satu tahun, di penyimpanan browser Anda dengan nama efolusi-consent; ini bukan cookie.', 'Cookie Google Analytics, jika Anda setuju: paling lama dua tahun. Data Google Analytics: 2 bulan.', 'Google (Google Analytics, hanya jika Anda setuju)', 'serta, di efolusi.com dan hanya jika Anda setuju, untuk Google Analytics. Keduanya tidak memakai cookie iklan.', 'Google Analytics memasang cookie _ga dan _ga_<id> paling lama dua tahun; Pengaturan cookie di bagian bawah setiap halaman mengubah jawaban Anda dan, bila Anda menolak, menghapus cookie itu.']
    };
    for (const [lang, docs] of Object.entries(DOCS)) {
      const list = docs.privacy.sections.find((s) => s.id === 'website').blocks.find((b) => b && b.ul).ul;
      expect(list.indexOf(BASES[lang].googleAnalytics), lang).toBe(list.indexOf(BASES[lang].webAnalytics) + 1);
      const text = allText([docs.privacy]).join('\n');
      for (const fact of facts[lang]) expect(text, `${lang} ${fact}`).toContain(fact);
    }
  });

  it('points to the product-specific pages that prevail', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      expect(legalLinks(docs.terms, lang)).toEqual(
        expect.arrayContaining([
          `https://trady.efolusi.com/${lang}/terms`,
          `https://cuwan.efolusi.com/${lang}/terms`,
          `https://toolips.efolusi.com/${lang}/terms`,
          'https://kongkow.efolusi.com/terms'
        ])
      );
      expect(legalLinks(docs.privacy, lang)).toEqual(
        expect.arrayContaining([
          `https://trady.efolusi.com/${lang}/privacy`,
          `https://cuwan.efolusi.com/${lang}/privacy`,
          `https://toolips.efolusi.com/${lang}/privacy`,
          'https://kongkow.efolusi.com/privacy'
        ])
      );
    }
  });

  it('lists Kongkow with the products that have their own pages', () => {
    for (const docs of Object.values(DOCS)) {
      expect(section(docs.terms, 'scope')).toMatch(/Toolips,? (and|dan) Kongkow/);
    }
  });

  it('describes account deletion as my.efolusi.com does it: 7 days, a cancel link, who is told', () => {
    const facts = {
      en: [/my\.efolusi\.com\/account\/delete/, /7 days after you ask/, /link to cancel/, /two-step verification/, /sign-in from the last five minutes/, /In both cases, if you use two-step verification, you also enter a code/, /Security events stay/, /backups for up to 30 days/, /120 days/, /Efolusi Pay/, /never used are not told/, /Financial records are kept/],
      id: [/my\.efolusi\.com\/account\/delete/, /7 hari setelah Anda memintanya/, /tautan untuk membatalkan/, /verifikasi dua langkah/, /masuk dalam lima menit terakhir/, /Peristiwa keamanan tetap disimpan/, /backup hingga 30 hari/, /120 hari/, /Efolusi Pay/, /tidak pernah Anda pakai tidak diberi tahu/, /Catatan keuangan tetap disimpan/]
    };
    for (const [lang, docs] of Object.entries(DOCS)) {
      const deletion = section(docs.privacy, 'account');
      for (const fact of facts[lang]) expect(deletion, `${lang} privacy ${fact}`).toMatch(fact);
      expect(deletion, `${lang} privacy`).not.toMatch(/Google sign-in|masuk ulang lewat Google/);
      const account = section(docs.terms, 'account');
      expect(account, `${lang} terms`).toMatch(/7/);
      expect(account, `${lang} terms`).toMatch(/my\.efolusi\.com\/account\/delete/);
    }
  });

  it('gives a legal basis for each kind of data the site and the account process', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      for (const key of ['website', 'account']) {
        const lists = docs.privacy.sections.find((s) => s.id === key).blocks.filter((b) => b && b.ul);
        const labelled = lists[0].ul.filter((item) => item.startsWith('**'));
        expect(labelled.length, `${lang} ${key}`).toBeGreaterThan(3);
        for (const item of labelled) {
          expect(item, `${lang} ${key}`).toMatch(
            lang === 'en' ? /Legal basis: |not stored or sent anywhere|\{newsletter\./ : /Dasar pemrosesan: |tidak disimpan dan tidak dikirim ke mana pun|\{newsletter\./
          );
        }
      }
    }
  });

  it('says only what is true today: no platform refunds, no hosted Komando, no old Kongkow, the real site licence', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      const text = allText([withoutPay(docs.terms), withoutPay(docs.privacy)]).join('\n');
      const gone = [
        /refund|pengembalian dana/i,
        /monitor/i,
        /komando-monitor/,
        /Enhance|Explain|AI gateway|gateway AI/,
        /direct messages|pesan langsung/,
        /\bMIT\b/,
        /whether you are signed in|apakah Anda sedang masuk/,
        /choice is kept in your browser storage and never|penyimpanan (peramban|browser) dan tidak pernah sampai/,
        /NOWPayments|Mayar/,
        /\bplatform\b/i
      ];
      for (const pattern of gone) expect(text.match(pattern) ?? [], `${lang} ${pattern}`).toEqual([]);
      expect(text, lang).toMatch(/Efolusi Reference License/);
    }
  });

  it('names every cookie the code of efolusi.com, Meridian and my.efolusi.com sets, on the line of its site, in both languages', () => {
    const file = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
    // This site: only the page script that remembers the language writes a cookie; the middleware sets none. A new
    // writer anywhere under app/ or in the middleware fails here until it is named.
    const writers = ['middleware.ts', ...walk('app')].filter((path) => !/\.test\./.test(path) && /cookies\.set\(|document\.cookie\s*=|Set-Cookie|languageCookie\(/.test(file(path)));
    expect(writers).toEqual(['app/components/RememberLanguage.jsx']);
    const own = file('app/components/RememberLanguage.jsx').match(/languageCookie\(lang, \{ cookie: '([^']+)' \}\)/)[1];
    // The picker on / reads the same cookie.
    expect(file('middleware.ts')).toContain(`const COOKIE = '${own}';`);
    // Meridian's theme switch, rendered in the header of both sites.
    const theme = file('node_modules/@efolusi/meridian/marketing/ThemeToggle.js').match(/const THEME_COOKIE = '([^']+)'/)[1];
    // my.efolusi.com, read from sso at origin/main e834752: apps/web/middleware.ts:19 and apps/web/lib/rail-state.ts:10.
    const account = ['efolusi_lang', 'efolusi-sidenav-collapsed'];
    for (const [lang, docs] of Object.entries(DOCS)) {
      const items = docs.privacy.sections.find((x) => x.id === 'cookies').blocks.find((b) => b && b.ul).ul;
      for (const [site, names] of [['efolusi.com', [own, theme]], ['my.efolusi.com', [theme, ...account]]]) {
        const line = items.filter((item) => item.startsWith(`${site} `));
        expect(line, `${lang} ${site}`).toHaveLength(1);
        for (const name of names) expect(line[0], `${lang} ${site} ${name}`).toMatch(new RegExp(`(?<![{\\w-])${name}(?![}\\w-])`));
      }
    }
  });

  it('names the licence of this site that LICENSE, package.json and the README name', () => {
    const file = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
    expect(file('LICENSE').split('\n')[0]).toBe('Efolusi Reference License');
    expect(JSON.parse(file('package.json')).license).toBe('SEE LICENSE IN LICENSE');
    const readme = file('README.md').split('## License')[1];
    expect(readme).toMatch(/Efolusi Reference License/);
    expect(readme).not.toMatch(/\bMIT\b/);
  });

  it('claims no lawyer read and no certification or compliance, outside the Efolusi Pay draft', () => {
    for (const [lang, docs] of Object.entries(DOCS)) {
      const text = allText([withoutPay(docs.terms), withoutPay(docs.privacy)]).join('\n');
      expect(text.match(/lawyer|counsel|legal review|reviewed by|pengacara|ditinjau hukum|compliant|complies|certified|certification|sesuai standar|ISO\s?\d|SOC 2|PCI/gi) ?? [], lang).toEqual([]);
    }
  });

  it('has no unresolved drafting markers, em dashes or double hyphens', () => {
    for (const docs of Object.values(DOCS)) {
      for (const text of allText(KINDS.map((kind) => docs[kind]))) {
        /* One double hyphen is a real command flag, Zoyya's "--keep-data" in its removal paragraph. */
        expect(text).not.toMatch(/\[(PLACEHOLDER|DECISION|FIX)|TODO|—|–|--(?!keep-data\b)/);
      }
    }
    for (const base of Object.values(BASES)) {
      for (const text of allText([base.terms, base.privacy])) expect(text).not.toMatch(/\[(PLACEHOLDER|DECISION|FIX)|TODO|—|–|--/);
    }
  });
});

/* English and Indonesian are compared one string at a time: each paragraph, list item and table cell against the
   one in the same place, so what one line loses is not made up by another line of its section.
   Sees: a string missing on one side, digits, periods ("30 days" against "30 hari", number words one to seven), link
   targets, cookie and provider names. Does not see: what a sentence says around them (a "not" added or dropped, "may"
   turned into "must"), a number written as a word elsewhere, a name said twice in one string and dropped once, or two
   strings of one list that changed places and hold the same facts. */
describe('English and Indonesian hold the same facts', () => {
  // Periods are matched in lower case, so "Nomor 27 Tahun 2022" is a law, not a period.
  // "at least a year" is one year (Zoyya's "sedikitnya satu tahun"); other uses of "a year" are not periods here.
  const words = { a: 1, one: 1, two: 2, three: 3, five: 5, seven: 7, satu: 1, dua: 2, tiga: 3, lima: 5, tujuh: 7 };
  const units = { minute: 'min', minutes: 'min', menit: 'min', hour: 'h', hours: 'h', jam: 'h', day: 'd', days: 'd', hari: 'd', month: 'mo', months: 'mo', bulan: 'mo', year: 'y', years: 'y', tahun: 'y' };
  const NAMES = /efolusi[_-][a-z-]+|(?<![{\w])lang(?![}\w])|Cloudflare|Turnstile|Web Analytics|Brevo|Resend|Have I Been Pwned|Google|GitHub|BNB Smart Chain|Efolusi Pay|GDPR|AGPL-3\.0|Apache License 2\.0|Efolusi Reference License|JSON/g;
  const facts = (lang, text) => {
    const periods = [...text.matchAll(/\b(\d+|one|two|three|five|seven|satu|dua|tiga|lima|tujuh|(?<=at least )a(?= year))[ -](minutes?|hours?|days?|months?|years?|menit|jam|hari|bulan|tahun)/g)].map(
      (m) => `${words[m[1].toLowerCase()] ?? m[1]}${units[m[2].toLowerCase()]}`
    );
    return {
      periods: periods.sort(),
      digits: (text.match(/\d+/g) ?? []).sort(),
      links: legalLinks(text, lang).map((href) => href.replace(`/${lang}/`, '/L/')).sort(),
      names: [...new Set(text.match(NAMES) ?? [])].sort()
    };
  };
  const strings = (value, path) =>
    typeof value === 'string'
      ? [[path, value]]
      : value && typeof value === 'object'
        ? Object.entries(value).flatMap(([key, item]) => strings(item, `${path}.${key}`))
        : [];
  /* The places where the two languages differ, such as "privacy.sections.3.blocks.1.ul.0". */
  const mismatches = (kind, enDoc, idDoc) => {
    const a = new Map(strings(enDoc, kind));
    const b = new Map(strings(idDoc, kind));
    return [...new Set([...a.keys(), ...b.keys()])].filter(
      (path) => !a.has(path) || !b.has(path) || JSON.stringify(facts('en', a.get(path))) !== JSON.stringify(facts('id', b.get(path)))
    );
  };

  it.each(['terms', 'privacy'])('holds the same periods, numbers, links and names line by line in English and Indonesian (%s)', (kind) => {
    expect(mismatches(kind, en[kind], id[kind])).toEqual([]);
  });

  /* Each probe changes a copy of the Indonesian notice in a way that a comparison of whole sections let through. */
  const changed = (sectionId, change) => {
    const copy = structuredClone(id.privacy);
    const at = copy.sections.findIndex((x) => x.id === sectionId);
    const list = copy.sections[at].blocks.findIndex((b) => b && b.ul);
    change(copy.sections[at].blocks[list].ul);
    return { copy, path: `privacy.sections.${at}.blocks.${list}.ul` };
  };

  it('sees a cookie dropped from the line of one site while the line of the other still names it', () => {
    for (const line of [0, 1]) {
      const { copy, path } = changed('cookies', (ul) => {
        expect(ul[line]).toContain('efolusi_theme');
        ul[line] = ul[line].replaceAll('efolusi_theme', 'tema');
      });
      expect(mismatches('privacy', en.privacy, copy)).toEqual([`${path}.${line}`]);
    }
  });

  it('sees a fact that moved from one line of a list to another', () => {
    const { copy, path } = changed('cookies', (ul) => {
      expect(ul[1]).toContain('10 menit');
      ul[1] = ul[1].replace('10 menit', 'sebentar');
      ul[2] += ' 10 menit.';
    });
    expect(mismatches('privacy', en.privacy, copy)).toEqual([`${path}.1`, `${path}.2`]);
  });

  it('sees a line that one language lacks', () => {
    const { copy, path } = changed('cookies', (ul) => ul.pop());
    expect(mismatches('privacy', en.privacy, copy)).toEqual([`${path}.2`]);
  });
});

describe('Efolusi Pay legal documents (moved from pay.efolusi.com)', () => {
  it('names the published entity, address and the one inbox on every new page', () => {
    for (const docs of Object.values(DOCS)) {
      for (const kind of PAY_KINDS) {
        const text = allText(docs[kind]).join('\n');
        expect(text, kind).toContain(ENTITY);
        expect(text, kind).toContain(ADDRESS);
        expect([...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g))], kind).toEqual(['hi@efolusi.com']);
      }
    }
  });

  it('keeps the carried-over text of the merged sections: Pay terms, Pay privacy, refunds and chargebacks', () => {
    expect(section(en.terms, 'pay')).toMatch(/Pay is not a bank and does not hold customer funds/);
    expect(section(id.terms, 'pay')).toMatch(/Pay bukan bank dan bukan penyimpan dana nasabah/);
    expect(section(en.privacy, 'pay')).toMatch(/within 3×24 hours/);
    expect(section(id.privacy, 'pay')).toMatch(/≤ 3×24 jam/);
    expect(section(en.terms, 'pay')).toMatch(/anti over-refund guard[\s\S]*lost dispute reverses funds/);
    expect(section(id.terms, 'pay')).toMatch(/guard anti pengembalian berlebih[\s\S]*Kehilangan dispute membalik dana/);
  });

  it('names the processors that work for Efolusi Pay today, with their region, and no payment gateway while none is on', () => {
    const rows = {
      en: [
        ['Contabo', 'The server that runs the Pay API and its database', 'Germany'],
        ['Cloudflare', 'Protection and delivery of the Pay API, and the second copy of the backups', 'Worldwide network; backups in Europe'],
        ['Resend', 'Operational alerts to the Efolusi team', 'United States']
      ],
      id: [
        ['Contabo', 'Server yang menjalankan API Pay dan database-nya', 'Jerman'],
        ['Cloudflare', 'Perlindungan dan pengiriman API Pay, serta salinan kedua backup', 'Jaringan seluruh dunia; backup di Eropa'],
        ['Resend', 'Peringatan operasional ke tim Efolusi', 'Amerika Serikat']
      ]
    };
    for (const [lang, docs] of Object.entries(DOCS)) {
      const table = docs.trust.sections.find((x) => x.id === 'sub-processors').blocks.find((b) => b.table).table;
      expect(table.head, lang).toEqual(lang === 'en' ? ['Party', 'Purpose', 'Region'] : ['Pihak', 'Tujuan', 'Wilayah']);
      expect(table.rows, lang).toEqual(rows[lang]);
      expect(allText(docs.trust).join('\n'), lang).not.toMatch(/Mayar|NOWPayments|TBD|Cloud\/hosting/);
      expect(docs.trust.metaLine, lang).toMatch(lang === 'en' ? /Last updated 25 December 2026$/ : /Terakhir diperbarui 25 Desember 2026$/);
    }
  });
});

describe('legal inline markup', () => {
  it('turns links and strong text into parts and fills in the language', () => {
    expect(parseInline('See [the notice](/{lang}/privacy#deletion) and **Delete account**.', 'id')).toEqual([
      { type: 'text', text: 'See ' },
      { type: 'link', text: 'the notice', href: '/id/privacy#deletion' },
      { type: 'text', text: ' and ' },
      { type: 'strong', text: 'Delete account' },
      { type: 'text', text: '.' }
    ]);
  });

  it('leaves plain text and stray brackets alone', () => {
    expect(parseInline('a [b] (c) *d*', 'en')).toEqual([{ type: 'text', text: 'a [b] (c) *d*' }]);
  });
});
