/* "Backed by God" (owner, 2026-12-26, meant sincerely): the line startups use for their backer, set the same small,
   muted way, in English on both languages because it answers an English idiom. Where it shows is chosen at build
   time while the owner looks: BACKED_BY_PLACEMENT=hero (the home hero's fact row), footer (beside the company line)
   or both; unset shows it nowhere. */
export const BACKED_BY = 'Backed by God';

export function backedBy(where) {
  const v = String(process.env.BACKED_BY_PLACEMENT || '').trim();
  return v === 'both' || v === where;
}
