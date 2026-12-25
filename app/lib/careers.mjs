/* The openings of the careers page, from the top of the stack to the bottom, each with the icon of its layer. The
   words of each one are in the dictionaries (careers.openings.<slug>).
   Every role is remote and full time (owner, 2026-12-25: "Jarak jauh saja", then "full time"), open to applicants in
   Indonesia; the page shows both. POSTING holds the facts of the JobPosting record (structured-data.js), the same for
   all six. datePosted is 2026-12-25, the day the owner opened the roles ("Ya lowongan sungguhan"); each role page shows
   it. EMIT_JOB_POSTING is the one switch. It stays off until the apply form (an Efolusi ID account and a CV) works,
   since careers goes live only then (owner, 2026-12-26); directApply is set with that form. Off, no page emits a
   JobPosting (test/careers.test.jsx). */
export const EMIT_JOB_POSTING = false;
/* The pages of the apply flow (the apply page of each role, My applications) and the apply button that leads to
   them, and the openings themselves. Prerendered, so this is fixed at build time. The routes need it too: they run
   only while this and CAREERS_APPLY_ENABLED in wrangler.jsonc are both on (api/careers/_lib/switch.js), and a test
   keeps the two equal (test/careers-apply-form.test.jsx). Off: no opening, role page or apply page is shown. */
export const APPLY_FORM_ON = false;
export const POSTING = { datePosted: '2026-12-25', employmentType: 'FULL_TIME', jobLocationType: 'TELECOMMUTE', applicantCountry: 'Indonesia', directApply: true };

export const OPENINGS = [
  { slug: 'product-designer', icon: 'layers' },
  { slug: 'front-end-engineer', icon: 'monitor' },
  { slug: 'apple-platform-engineer', icon: 'smartphone' },
  { slug: 'go-engineer', icon: 'terminal' },
  { slug: 'cloud-engineer', icon: 'server' },
  { slug: 'security-engineer', icon: 'shield' }
];

/* The openings visitors see: none while the switch is off, so the careers page, the role pages, the sitemap and
   the counts stay as they are live while no role is open. Below OPENINGS, which it reads at load. */
export const LISTED_OPENINGS = APPLY_FORM_ON ? OPENINGS : [];

export const openingPath = (slug) => `/careers/${slug}`;

