import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sendConfirmation } from './mail.js';
import { parseApplication } from './application.js';

const ENV = { BREVO_API_KEY: 'k', EMAIL_FROM: 'Efolusi <hi@efolusi.com>' };
function capture() {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push(JSON.parse(init.body)); return new Response('{}', { status: 201 }); };
  return { calls, fetchImpl };
}

describe('the confirmation email', () => {
  it('goes out in Indonesian for an application sent from the Indonesian page, with the /id link', async () => {
    const { calls, fetchImpl } = capture();
    await sendConfirmation({ to: 'ana@example.com', role: 'go-engineer', date: '2026-12-26T03:00:00.000Z', lang: 'id' }, ENV, fetchImpl);
    const [mail] = calls;
    expect(mail.to).toEqual([{ email: 'ana@example.com' }]);
    expect(mail.subject).toBe('Kami sudah menerima lamaran Anda');
    expect(mail.textContent).toContain('Engineer Go');
    expect(mail.textContent).toContain('26 Desember 2026');
    expect(mail.textContent).toContain('https://efolusi.com/id/careers/applications');
    expect(mail.textContent).not.toMatch(/We received|application for/);
  });

  it('goes out in English for the English page, with the /en link', async () => {
    const { calls, fetchImpl } = capture();
    await sendConfirmation({ to: 'ana@example.com', role: 'go-engineer', date: '2026-12-26T03:00:00.000Z', lang: 'en' }, ENV, fetchImpl);
    const [mail] = calls;
    expect(mail.subject).toBe('We received your application');
    expect(mail.textContent).toContain('Go engineer');
    expect(mail.textContent).toContain('26 December 2026');
    expect(mail.textContent).toContain('https://efolusi.com/en/careers/applications');
  });

  it('carries no CV and no answer text', async () => {
    const { calls, fetchImpl } = capture();
    await sendConfirmation({ to: 'a@x.com', role: 'go-engineer', date: '2026-12-26T03:00:00.000Z', lang: 'en' }, ENV, fetchImpl);
    expect(Object.keys(calls[0]).sort()).toEqual(['sender', 'subject', 'textContent', 'to']);
  });

  it('links to a page that exists under both languages', () => {
    expect(existsSync(new URL('../../../[lang]/careers/applications/page.js', import.meta.url))).toBe(true);
  });
});

describe('the language of an application', () => {
  const good = { role: 'go-engineer', answer: 'I build Go services and like this team.' };
  it('is en or id, and en for anything else', () => {
    expect(parseApplication({ ...good, lang: 'id' }).value.lang).toBe('id');
    expect(parseApplication({ ...good, lang: 'en' }).value.lang).toBe('en');
    for (const lang of [undefined, 'fr', '__proto__', 'ID']) expect(parseApplication({ ...good, lang }).value.lang).toBe('en');
  });
});
