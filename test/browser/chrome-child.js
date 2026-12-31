// For chrome-stop.e2e.js: a second Node process that holds a browser of its own, so that it can be killed, and a look at
// the processes that are running. It starts the browser through chrome.js, like every test.
import { execFileSync, spawn } from 'node:child_process';

const SCRIPT = `
  const { Chrome } = await import(${JSON.stringify(new URL('./chrome.js', import.meta.url).href)});
  try {
    const chrome = await Chrome.start();
    console.log(JSON.stringify({ profile: chrome.profile }));
    setInterval(() => {}, 1000);
  } catch (error) {
    console.log(JSON.stringify({ failed: error.message }));
  }
`;

/** Starts the process; `said` resolves to the one line it prints: the profile folder, or why the start failed. */
export function browserHolder(env = {}) {
  const child = spawn(process.execPath, ['--input-type=module', '-e', SCRIPT], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ...env } });
  const said = new Promise((resolve, reject) => {
    let text = '';
    child.stdout.on('data', (data) => {
      text += data;
      if (text.includes('\n')) resolve(JSON.parse(text.slice(0, text.indexOf('\n'))));
    });
    // 'close' comes after the last output, 'exit' may come before it
    child.once('close', () => reject(new Error('the process ended before it said anything')));
  });
  return { child, said };
}

/** The command lines of the running processes that name `text`: the browser, its helpers and its watcher name the profile. */
export const processesNaming = (text) =>
  execFileSync('ps', ['-A', '-ww', '-o', 'args='], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    .split('\n')
    .filter((line) => line.includes(text));
