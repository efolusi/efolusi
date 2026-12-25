import { APPLY_FORM_ON } from '../../../lib/careers.mjs';

/* The off switch of the careers application flow. It is on only when CAREERS_APPLY_ENABLED is exactly "true" AND the
   build flag APPLY_FORM_ON (app/lib/careers.mjs) is on, so the API never takes applications for roles no page shows.
   Unset, blank or any other value keeps it off, so a missing variable never opens the flow. */
export function careersApplyEnabled(env, buildOn = APPLY_FORM_ON) {
  return buildOn === true && env?.CAREERS_APPLY_ENABLED === 'true';
}
