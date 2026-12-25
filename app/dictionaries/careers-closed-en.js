/* The careers page as it is live while no role is open (origin/main, 2026-12-26). It is shown while the apply
   switch is off (APPLY_FORM_ON in app/lib/careers.mjs) and goes when the switch is on for good. */
export const careersClosed = {
  meta: {
    title: 'Careers at Efolusi: how we work and how to say hello',
    description:
      'Work with a software company in Indonesia that builds and runs its own products. Real ownership of the whole stack, from code to servers.'
  },
  heroA: 'Care about how software gets built?',
  heroEm: "Let's talk",
  lede: "We like people who build things that help. No role is open right now, but you can still say hello. The best people we've worked with almost never matched a job post exactly.",
  whatTitleA: "What it's",
  whatTitleEm: 'actually like',
  whatTitleB: '',
  perks: [
    [
      'key',
      'Real ownership',
      "Every product is built by one team that runs the whole stack. You'll ship things people use the same month."
    ],
    [
      'globe',
      'Online by default',
      "We're in Indonesia and work online. We care what you ship, not when you're online."
    ],
    [
      'git-pull-request',
      'Less process, more building',
      'Code review is real. Design review is real. "Good enough" actually has to be good, not a box you tick.'
    ],
    ['trending-up', 'A growing portfolio', 'New products mean new problems worth digging into, not ignoring without a fix.']
  ],
  rolesTitle: 'No open roles right now',
  rolesBody: 'If you like how we work, write and say hello anyway.',
  reachOut: 'Say hello',
  askTitle: 'What to tell us',
  askItems: [
    ['code', "What you've built"],
    ['rocket', 'What you want to build next'],
    ['github', 'Where we can see it: a portfolio or a repo, not a long CV']
  ],
  closerA: 'Made something',
  closerEm: 'worth showing',
  closerB: '?',
  closerBody: 'Write to us. If you care about software that helps and can show us something you made, we want to hear from you.',
  closerCta: 'Say hello'
};
