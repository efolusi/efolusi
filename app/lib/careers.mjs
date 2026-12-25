/* The openings of the careers page, from the top of the stack to the bottom, each with the icon of its layer. The
   words of each one are in the dictionaries (careers.openings.<slug>).
   Every role is remote and full time (owner, 2026-12-25: "Jarak jauh saja", then "full time"), open to applicants in
   Indonesia; the page shows both. POSTING holds the facts of the JobPosting record (structured-data.js), the same for
   all six. EMIT_JOB_POSTING is the one switch: it stays false until the owner approves the design, and while it is
   false no page emits a JobPosting (test/careers.test.jsx). */
export const EMIT_JOB_POSTING = false;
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
