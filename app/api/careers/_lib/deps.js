import { getCloudflareContext } from '@opennextjs/cloudflare';
import { OPENINGS } from '../../../lib/careers.mjs';
import { careersTurnstile } from './checks.js';
import { readSession } from './auth.js';
import { sendConfirmation } from './mail.js';
import { d1Store } from './store.js';

/* The production wiring of the careers routes. */
/* A role takes applications while it is listed in app/lib/careers.mjs. */
export const isOpenRole = (slug) => OPENINGS.some((o) => o.slug === slug);

export function productionDeps() {
  const { env } = getCloudflareContext();
  return {
    env,
    store: env.CAREERS_DB ? d1Store(env.CAREERS_DB) : null,
    getSession: (req) => readSession(req, env),
    isOpenRole,
    // Counted per account; a missing binding refuses.
    rateLimit: async (req, sub) => {
      const limiter = env.CAREERS_RATE_LIMIT;
      if (!limiter || typeof limiter.limit !== 'function') return false;
      const byAccount = await limiter.limit({ key: `sub:${sub}` });
      const byIp = await limiter.limit({ key: `ip:${req.headers.get('cf-connecting-ip') || 'unknown'}` });
      return byAccount.success === true && byIp.success === true;
    },
    // /api/careers/me: 30 per 60 s, a separate binding so page loads do not use up the upload brake.
    readLimit: async (req, key) => {
      const limiter = env.CAREERS_READ_RATE_LIMIT;
      if (!limiter || typeof limiter.limit !== 'function') return false;
      return (await limiter.limit({ key })).success === true;
    },
    turnstile: (req) => careersTurnstile(req, process.env),
    // eslint-disable-next-line no-undef -- a Workers runtime class
    fixedLength: (length) => new FixedLengthStream(length),
    now: () => new Date(),
    sendConfirmation: (mail) => sendConfirmation(mail, process.env)
  };
}
