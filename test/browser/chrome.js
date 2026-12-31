import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A headless Chrome driven over the DevTools protocol, with no package beyond Node's own WebSocket: the tests in this
// folder read what the browser computed on a real page. --headless=new never shows a window. Copied from the cops
// site (test/browser/chrome.ts), in plain JavaScript.
// Every browser test starts Chrome with Chrome.start() here, so all of them draw the same page. Scrollbars are hidden
// by a launch flag, never by CSS in the page.
// On macOS a scripted Chrome can show a "Keychain Not Found" window: so it runs with a mock keychain and plain
// password storage, with the real home folder, and only its profile in a fresh temporary folder.

const CHROME_PATHS = {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: '/usr/bin/google-chrome'
};

/** The arguments and environment of a headless Chrome whose profile is the folder `profile`. */
export function chromeLaunch(profile, environment = process.env) {
  return {
    args: ['--headless=new', '--use-mock-keychain', '--password-store=basic', '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', 'about:blank'],
    env: { ...environment, HOME: userInfo().homedir }
  };
}

// A page function: the words a person sees in `el`, the text whose element is drawn, not a tip kept hidden or clipped
// to 1 px until hover. Put it into an expression as `const shown = ${SHOWN};`.
export const SHOWN = `(el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t = '', n;
  while ((n = w.nextNode())) { const e = n.parentElement, r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.opacity !== '0') t += n.textContent; }
  return t.replace(/\\s+/g, ' ').trim(); }`;

const WATCH = fileURLToPath(new URL('./chrome-watch.mjs', import.meta.url));

/* Ties the browser `child` and its profile folder to this process: the watcher (chrome-watch.mjs) reads a pipe from
   here, and clears both away when the pipe closes, however this process ended. Returns the clean way to end all three. */
function guard(child, profile) {
  const exited = new Promise((resolve) => child.once('exit', resolve).once('error', resolve));
  // detached: a signal to this process's group, such as Ctrl-C, must not take the watcher with it
  const watcher = spawn(process.execPath, [WATCH, String(child.pid ?? 0), profile], { stdio: ['pipe', 'ignore', 'ignore'], detached: true });
  const watched = new Promise((resolve) => watcher.once('exit', resolve).once('error', resolve));
  watcher.stdin.on('error', () => {});
  watcher.unref();
  watcher.stdin.unref();
  // once the browser is gone its PID may be given to another process, so the watcher must not use it any more
  exited.then(() => watcher.stdin.write('gone\n'));
  return async () => {
    child.kill();
    const force = setTimeout(() => child.kill('SIGKILL'), 5000);
    await exited;
    clearTimeout(force);
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    watcher.ref();
    watcher.stdin.end();
    await watched;
  };
}

export class Tab {
  constructor(chrome, sessionId, targetId) {
    this.chrome = chrome;
    this.sessionId = sessionId;
    this.targetId = targetId;
  }
  send(method, params = {}) {
    return this.chrome.send(method, params, this.sessionId);
  }
  /** The value of an expression on the page; a promise is awaited. */
  async ev(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  close() {
    return this.chrome.send('Target.closeTarget', { targetId: this.targetId });
  }
}

export class Chrome {
  constructor(ws, profile, end) {
    this.ws = ws;
    this.profile = profile;
    this.end = end;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id && this.pending.has(m.id)) {
        this.pending.get(m.id)(m);
        this.pending.delete(m.id);
      } else this.listeners.forEach((f) => f(m));
    });
  }

  static async start() {
    const path = process.env.CHROME_PATH ?? CHROME_PATHS[process.platform];
    if (!path) throw new Error(`no Chrome for ${process.platform}: set CHROME_PATH`);
    const profile = mkdtempSync(join(tmpdir(), 'efolusi-site-browser-'));
    const { args, env } = chromeLaunch(profile);
    const child = spawn(path, args, { stdio: 'ignore', env });
    const end = guard(child, profile);
    try {
      let port = 0;
      for (let i = 0; i < 300 && !port; i++) {
        await new Promise((r) => setTimeout(r, 100));
        try {
          port = parseInt(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8'), 10) || 0;
        } catch {
          // Chrome has not written the file yet
        }
      }
      if (!port) throw new Error('Chrome did not open its debugging port');
      const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      const ws = new WebSocket(version.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', () => reject(new Error('Chrome refused the DevTools connection')), { once: true });
      });
      return new Chrome(ws, profile, end);
    } catch (error) {
      await end();
      throw error;
    }
  }

  send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  /** Opens `url` at a width and a theme (light when none is given: a media feature without a value is refused), with reduced motion unless `view.motion` says 'no-preference', and waits for
      the load and the fonts. `view.script: false` draws the page with its scripts off. */
  async open(url, view) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const tab = new Tab(this, sessionId, targetId);
    await tab.send('Page.enable');
    await tab.send('Emulation.setDeviceMetricsOverride', { width: view.width, height: view.width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: view.width < 600 });
    await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: view.theme ?? 'light' }, { name: 'prefers-reduced-motion', value: view.motion ?? 'reduce' }] });
    if (view.script === false) await tab.send('Emulation.setScriptExecutionDisabled', { value: true });
    const loaded = new Promise((resolve) => {
      const f = (m) => {
        if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') {
          this.listeners.delete(f);
          resolve();
        }
      };
      this.listeners.add(f);
    });
    await tab.send('Page.navigate', { url });
    await loaded;
    await tab.ev('document.fonts.ready.then(() => 1)');
    return tab;
  }

  async stop() {
    this.ws.close();
    await this.end();
  }
}
