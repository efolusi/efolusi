import { robotsTxt, signInRobotsTxt } from '@efolusi/meridian/agent';

export const PRODUCTION_HOST = 'efolusi.com';

/* robots.txt by host. Production lets every crawler in, names the AI crawlers and says what the text may be used for,
   with the lines every Efolusi site shares. Any other host (workers.dev, previews, localhost) tells crawlers to stay
   out and never advertises the production sitemap. */
export function robotsFor(host) {
  const hostname = String(host || '').split(':')[0].toLowerCase();
  return hostname === PRODUCTION_HOST ? robotsTxt({ sitemap: `https://${PRODUCTION_HOST}/sitemap.xml` }) : signInRobotsTxt();
}
