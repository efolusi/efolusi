/* The off switch of the careers application flow. It is on only when CAREERS_APPLY_ENABLED is exactly "true";
   unset, blank or any other value keeps it off, so a missing variable never opens the flow. */
export function careersApplyEnabled(env) {
  return env?.CAREERS_APPLY_ENABLED === 'true';
}
