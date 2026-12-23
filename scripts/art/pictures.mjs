// Every picture of efolusi.com by name, drawn for one language: its <svg> and the scene data the tests read.
// build-art.mjs writes the svgs into app/lib/site-art.generated.js; test/art-lines.test.js reads the data.
import { LOCALES } from '../../app/dictionaries/site.mjs';
import { getDictionary } from '../../app/dictionaries/config.js';
import { lastScene } from './iso.mjs';
import { heroArt, platformArt, aboutArt, securityArt, contactArt } from './scenes.mjs';
import { trustArt } from './trust.mjs';
import { tokenArt, careersArt, lostArt, confirmedArt } from './scenes-rest.mjs';

// The token picture takes its labels from the page's own copy and the careers picture from site.mjs; the 404 and
// newsletter pictures have none and are hidden from screen readers.
const DRAW = {
  hero: (t) => heroArt(t.home.art),
  platform: (t) => platformArt(t.home.platArt),
  trust: (t) => trustArt(t.home.trustArt),
  about: (t) => aboutArt(t.about.art),
  security: (t) => securityArt(t.security.art),
  contact: (t) => contactArt(t.contact.art),
  token: (t, d) => tokenArt({ revenue: d.token.bbRevenue, pool: d.token.facts[6][1], dev: d.token.bbWallets[0][0], burn: d.token.bbWallets[2][0], alt: t.rest.tokenAlt }),
  careers: (t) => careersArt({ desks: t.rest.careersDesks, alt: t.rest.careersAlt }),
  lost: () => lostArt(),
  confirmed: () => confirmedArt()
};
export const PICTURES = Object.keys(DRAW);
export const LANGS = Object.keys(LOCALES);

export function draw(name, lang) {
  const svg = DRAW[name](LOCALES[lang], getDictionary(lang));
  return { svg, data: lastScene() };
}
