// Started by chrome.js beside each browser: `node chrome-watch.mjs <browser PID> <profile folder>`, with a pipe on stdin.
// The pipe closes when the test process ends, also when it is killed and can clean up nothing itself. Then this ends
// that one browser, removes that one folder and exits. A line "gone" says the browser has ended already.
import { rmSync } from 'node:fs';

const [pid, profile] = [Number(process.argv[2]), process.argv[3]];
const clear = () => {
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  } catch {
    // a helper process of the browser is still writing; the second pass removes what is left
  }
};
let gone = false;

process.stdin.on('data', (data) => {
  if (String(data).includes('gone')) gone = true;
});
process.stdin.on('error', () => {});
process.stdin.on('close', () => {
  // 0 is no browser, and to kill() it would mean this whole process group
  if (gone || !(pid > 0)) return clear();
  try {
    process.kill(pid, 'SIGKILL');
  } catch {
    // it ended by itself
  }
  clear();
  setTimeout(clear, 1000);
});
