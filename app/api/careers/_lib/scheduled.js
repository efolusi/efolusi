import { runRetention } from './retention.js';
import { d1Store } from './store.js';

/* The careers part of the Worker's scheduled handler. It runs whatever the switch says, because deletion must go on
   once data exists; without the R2 and D1 bindings there is nothing to delete. */
export async function careersScheduled(env, now = new Date()) {
  if (!env?.CAREERS_DB || !env?.CAREERS_CV) return null;
  const done = await runRetention({ store: d1Store(env.CAREERS_DB), bucket: env.CAREERS_CV, now });
  console.log(JSON.stringify({ event: 'careers_retention', ...done }));
  return done;
}
