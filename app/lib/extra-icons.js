// Four glyphs the pages need that Meridian 2.16.0 does not ship, drawn on its grid (24px, 2px stroke, round caps
// and joins) so they sit beside its own icons. Icon (app/components/SiteParts.jsx) and the picture kit
// (scripts/art/iso.mjs) read this table after Meridian's. Each one belongs in Meridian's set.
const svg = (paths) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

export const EXTRA_SVGS = {
  // The burn address of the token page.
  flame: svg('<path d="M12 3c.5 3 2.5 4.6 4.2 6.4C17.6 10.9 19 12.8 19 15a7 7 0 0 1-14 0c0-1.7.7-3.2 1.7-4.3.2 1.6 1.2 2.8 2.6 2.8 1.5 0 2.4-1.1 2.4-2.6 0-1.4-.7-2.3-1.2-3.4C10 5.9 10.6 4.4 12 3Z"></path>'),
  // "Read live from BNB Smart Chain" under the live buyback bars.
  signal: svg('<path d="M2 20h.01"></path><path d="M7 20v-4"></path><path d="M12 20v-8"></path><path d="M17 20V8"></path><path d="M22 4v16"></path>'),
  // The total supply row of the token facts.
  // "Less process, more building" on the careers page: review is the subject of the card.
  'git-pull-request': svg('<circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M13 6h3a2 2 0 0 1 2 2v7"></path><path d="M6 9v12"></path>'),
  layers: svg('<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path>')
};
