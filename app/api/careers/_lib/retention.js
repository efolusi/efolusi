const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/* One run of the careers cron (every 10 minutes). Small batches keep it under the 10 ms CPU of Workers Free; R2
   and D1 calls are I/O. What is left goes in the next run.
   - an upload no application claimed: deleted after 1 hour (so within 1 hour 10 minutes);
   - an application past delete_after (6 months after it was sent, 30 days after a withdraw): row and CV deleted;
   - a claimed upload no application holds, after 24 hours: CV first, then the record;
   - upload records older than 24 hours that an application holds, the access log after 6 months, handled events after 30 days. */
export async function runRetention({ store, bucket, now, batch = 50 }) {
  const t = now.getTime();
  const orphans = await store.unclaimedBefore(new Date(t - HOUR).toISOString(), batch);
  for (const cv of orphans) {
    await bucket.delete(`cv/${cv}`);
    await store.dropUpload(cv);
  }
  // A claimed upload no application holds (a crash, an older build): the CV goes first, then the record.
  const lost = await store.claimedWithoutApplication(new Date(t - DAY).toISOString(), batch);
  for (const cv of lost) {
    await bucket.delete(`cv/${cv}`);
    await store.dropUpload(cv);
  }
  const expired = await store.expiredApplications(now.toISOString(), batch);
  for (const a of expired) {
    if (a.state === 'received') await bucket.delete(`cv/${a.cv_object}`);
    await store.deleteApplication(a.id);
  }
  const sixMonths = new Date(now);
  sixMonths.setUTCMonth(sixMonths.getUTCMonth() - 6);
  await store.dropOld({
    claimedBefore: new Date(t - DAY).toISOString(),
    accessBefore: sixMonths.toISOString(),
    eventsBefore: new Date(t - 30 * DAY).toISOString()
  });
  return { orphans: orphans.length + lost.length, expired: expired.length };
}
