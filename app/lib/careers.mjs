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
   them. Prerendered, so this is fixed at build time; it must agree with CAREERS_APPLY_ENABLED in wrangler.jsonc, which
   switches the routes (test/careers-apply-form.test.jsx). Off: no apply page exists and the button stays an email. */
export const APPLY_FORM_ON = false;
export const POSTING = { datePosted: '2026-12-25', employmentType: 'FULL_TIME', jobLocationType: 'TELECOMMUTE', applicantCountry: 'Indonesia' };

export const OPENINGS = [
  { slug: 'product-designer', icon: 'layers' },
  { slug: 'front-end-engineer', icon: 'monitor' },
  { slug: 'apple-platform-engineer', icon: 'smartphone' },
  { slug: 'go-engineer', icon: 'terminal' },
  { slug: 'cloud-engineer', icon: 'server' },
  { slug: 'security-engineer', icon: 'shield' }
];

export const openingPath = (slug) => `/careers/${slug}`;

/* The apply button: an email to hi@efolusi.com with the role in the subject line ("Application: Go engineer, ..."). */
export const APPLY_TO = 'hi@efolusi.com';
export const applyHref = (subject, title) => `mailto:${APPLY_TO}?subject=${encodeURIComponent(`${subject}: ${title}`)}`;
