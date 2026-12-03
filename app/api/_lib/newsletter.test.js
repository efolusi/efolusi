import { describe, expect, it } from 'vitest';
import { newsletterLanguage, newsletterOpen, readNewsletterConfig, requestDoubleOptIn } from './newsletter.js';

const FULL = {
  BREVO_API_KEY: 'test-brevo-key',
  BREVO_NEWSLETTER_LIST_ID: '7',
  BREVO_NEWSLETTER_TEMPLATE_ID_ID: '21',
  BREVO_NEWSLETTER_TEMPLATE_ID_EN: '12',
  BREVO_NEWSLETTER_REDIRECT_URL: 'https://efolusi.com/newsletter/confirmed',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com'
};

describe('readNewsletterConfig', () => {
  it('is open with the key, the list, both templates and the redirect address', () => {
    expect(readNewsletterConfig(FULL)).toEqual({
      open: true,
      apiKey: 'test-brevo-key',
      listId: 7,
      templateIds: { id: 21, en: 12 },
      redirectUrl: 'https://efolusi.com/newsletter/confirmed'
    });
    expect(newsletterOpen(FULL)).toBe(true);
  });

  it.each([
    ['BREVO_API_KEY'],
    ['BREVO_NEWSLETTER_LIST_ID'],
    ['BREVO_NEWSLETTER_TEMPLATE_ID_ID'],
    ['BREVO_NEWSLETTER_TEMPLATE_ID_EN'],
    ['BREVO_NEWSLETTER_REDIRECT_URL'],
    ['EFOLUSI_EXTERNAL_ORIGIN']
  ])('is closed when %s is missing, and names it', (name) => {
    const env = { ...FULL };
    delete env[name];
    const config = readNewsletterConfig(env);
    expect(config.open).toBe(false);
    expect(newsletterOpen(env)).toBe(false);
    if (name !== 'EFOLUSI_EXTERNAL_ORIGIN') expect(config.missing).toEqual([name]);
    else expect(config.missing).toEqual(['BREVO_NEWSLETTER_REDIRECT_URL']);
  });

  it('is closed when only the old single template setting is set: no fallback to it', () => {
    const env = { ...FULL, BREVO_NEWSLETTER_TEMPLATE_ID: '12' };
    delete env.BREVO_NEWSLETTER_TEMPLATE_ID_ID;
    delete env.BREVO_NEWSLETTER_TEMPLATE_ID_EN;
    expect(readNewsletterConfig(env)).toEqual({ open: false, missing: ['BREVO_NEWSLETTER_TEMPLATE_ID_ID', 'BREVO_NEWSLETTER_TEMPLATE_ID_EN'] });
  });

  it('names both template settings when neither is set', () => {
    const env = { ...FULL };
    delete env.BREVO_NEWSLETTER_TEMPLATE_ID_ID;
    delete env.BREVO_NEWSLETTER_TEMPLATE_ID_EN;
    expect(readNewsletterConfig(env).missing).toEqual(['BREVO_NEWSLETTER_TEMPLATE_ID_ID', 'BREVO_NEWSLETTER_TEMPLATE_ID_EN']);
  });

  it('is closed for blank settings', () => {
    expect(newsletterOpen({ ...FULL, BREVO_NEWSLETTER_LIST_ID: '   ' })).toBe(false);
  });

  it.each(['0', '-3', '1.5', '12abc', '1e3', '9999999999999999', 'NaN'])('is closed for the id %s', (value) => {
    expect(newsletterOpen({ ...FULL, BREVO_NEWSLETTER_LIST_ID: value })).toBe(false);
    expect(newsletterOpen({ ...FULL, BREVO_NEWSLETTER_TEMPLATE_ID_ID: value })).toBe(false);
    expect(newsletterOpen({ ...FULL, BREVO_NEWSLETTER_TEMPLATE_ID_EN: value })).toBe(false);
  });

  it.each([
    'http://efolusi.com/newsletter/confirmed',
    'https://evil.example/newsletter/confirmed',
    'https://efolusi.com.evil.example/newsletter/confirmed',
    'https://user:pw@efolusi.com/newsletter/confirmed',
    'https://efolusi.com/newsletter/confirmed#x',
    'https://efolusi.com/id/newsletter/confirmed',
    'https://efolusi.com/en/newsletter/confirmed',
    '/newsletter/confirmed',
    'not an address'
  ])('is closed for the redirect address %s', (value) => {
    expect(newsletterOpen({ ...FULL, BREVO_NEWSLETTER_REDIRECT_URL: value })).toBe(false);
  });

  it('never puts a value into the list of missing names', () => {
    const config = readNewsletterConfig({ ...FULL, BREVO_NEWSLETTER_LIST_ID: 'secret-value-1', BREVO_API_KEY: '' });
    expect(JSON.stringify(config.missing)).not.toContain('secret-value-1');
  });
});

describe('newsletterLanguage', () => {
  it.each([['id', 'id'], ['en', 'en']])('keeps %s', (value, expected) => {
    expect(newsletterLanguage(value)).toBe(expected);
  });

  it.each([undefined, null, '', 'fr', 'ID', 'En', 'id ', ' en', 'id-ID', '12', 12, 21, {}, ['id'], 'constructor', '__proto__', true])(
    'falls back to the default language (en) for %j',
    (value) => {
      expect(newsletterLanguage(value)).toBe('en');
    }
  );
});

describe('requestDoubleOptIn', () => {
  const config = readNewsletterConfig(FULL);
  const asked = (answer) => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, init });
      return typeof answer === 'function' ? answer() : answer;
    };
    return { calls, fetchImpl };
  };

  it('posts the four required fields to the double opt-in endpoint with the key in the api-key header', async () => {
    const { calls, fetchImpl } = asked(new Response('{}', { status: 201 }));
    const result = await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl });
    expect(result).toEqual({ ok: true, outcome: 'sent' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.brevo.com/v3/contacts/doubleOptinConfirmation');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.headers['api-key']).toBe('test-brevo-key');
    expect(JSON.parse(calls[0].init.body)).toEqual({
      email: 'ada@example.com',
      includeListIds: [7],
      templateId: 12,
      redirectionUrl: 'https://efolusi.com/en/newsletter/confirmed'
    });
  });

  it('sends the Indonesian template and the Indonesian confirmed page for id', async () => {
    const { calls, fetchImpl } = asked(new Response('{}', { status: 201 }));
    await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'id', fetchImpl });
    const sent = JSON.parse(calls[0].init.body);
    expect(sent.templateId).toBe(21);
    expect(sent.redirectionUrl).toBe('https://efolusi.com/id/newsletter/confirmed');
  });

  it('sends the English template for a language that is not id or en, and for none', async () => {
    for (const lang of [undefined, 'fr', '21', 'constructor']) {
      const { calls, fetchImpl } = asked(new Response('{}', { status: 201 }));
      await requestDoubleOptIn({ email: 'ada@example.com', config, lang, fetchImpl });
      const sent = JSON.parse(calls[0].init.body);
      expect(sent.templateId).toBe(12);
      expect(sent.redirectionUrl).toBe('https://efolusi.com/en/newsletter/confirmed');
    }
  });

  it('counts a 400 duplicate_parameter as a known address', async () => {
    const { fetchImpl } = asked(Response.json({ code: 'duplicate_parameter', message: 'x' }, { status: 400 }));
    expect(await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl })).toEqual({ ok: true, outcome: 'known' });
  });

  it('counts a 400 whose message says the contact already exists as a known address', async () => {
    const { fetchImpl } = asked(Response.json({ code: 'invalid_parameter', message: 'Contact already exist' }, { status: 400 }));
    expect(await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl })).toEqual({ ok: true, outcome: 'known' });
  });

  it('reports any other 400 as refused, with the status and code only', async () => {
    const { fetchImpl } = asked(Response.json({ code: 'invalid_parameter', message: 'Invalid templateId for ada@example.com' }, { status: 400 }));
    const result = await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl });
    expect(result).toEqual({ ok: false, kind: 'refused', status: 400, code: 'invalid_parameter' });
    expect(JSON.stringify(result)).not.toContain('ada@example.com');
  });

  it('reports a 401 with an answer that is not JSON as refused with no code', async () => {
    const { fetchImpl } = asked(new Response('<html>no</html>', { status: 401 }));
    expect(await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl })).toEqual({ ok: false, kind: 'refused', status: 401, code: 'no code' });
  });

  it('drops a code that is not a short plain word', async () => {
    const { fetchImpl } = asked(Response.json({ code: 'ada@example.com is bad' }, { status: 400 }));
    const result = await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl });
    expect(result.code).toBe('no code');
  });

  it('reports a timeout as a timeout', async () => {
    const { fetchImpl } = asked(() => {
      throw new DOMException('The operation timed out.', 'TimeoutError');
    });
    expect(await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl })).toEqual({ ok: false, kind: 'timeout' });
  });

  it('reports a network failure as an exception with its name only', async () => {
    const { fetchImpl } = asked(() => {
      throw new TypeError('fetch failed for ada@example.com');
    });
    const result = await requestDoubleOptIn({ email: 'ada@example.com', config, lang: 'en', fetchImpl });
    expect(result).toEqual({ ok: false, kind: 'exception', name: 'TypeError' });
  });

  it('really times out: a fetch that never answers ends with the timeout', async () => {
    const fetchImpl = (url, init) => new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
    expect(await requestDoubleOptIn({ email: 'ada@example.com', config, fetchImpl, timeoutMs: 20 })).toEqual({ ok: false, kind: 'timeout' });
  });
});
