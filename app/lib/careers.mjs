/* The openings of the careers page, from the top of the stack to the bottom, each with the icon of its layer. The
   words of each one are in the dictionaries (careers.openings.<slug>).
   `posting` holds the facts a JobPosting record needs that the page does not show: { datePosted, employmentType,
   jobLocationType, applicantCountry }. It stays null until the owner names where the work is done and the kind of
   employment; while it is null the opening page emits no JobPosting (test/careers.test.jsx). */
export const OPENINGS = [
  { slug: 'product-designer', icon: 'layers', posting: null },
  { slug: 'front-end-engineer', icon: 'monitor', posting: null },
  { slug: 'apple-platform-engineer', icon: 'smartphone', posting: null },
  { slug: 'go-engineer', icon: 'terminal', posting: null },
  { slug: 'cloud-engineer', icon: 'server', posting: null },
  { slug: 'security-engineer', icon: 'shield', posting: null }
];

export const openingPath = (slug) => `/careers/${slug}`;

/* The apply button: an email to hi@efolusi.com with the role in the subject line ("Application: Go engineer, ..."). */
export const APPLY_TO = 'hi@efolusi.com';
export const applyHref = (subject, title) => `mailto:${APPLY_TO}?subject=${encodeURIComponent(`${subject}: ${title}`)}`;
