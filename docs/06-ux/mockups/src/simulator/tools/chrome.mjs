// Opens a page in a headless Chrome with a profile of its own, and acts in it as a finger does.
// CHROME may name another path to Chrome.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pause = (ms) => new Promise((next) => setTimeout(next, ms));

// A tool that stops halfway takes its browsers with it, so that none is left in the memory.
const browsers = new Set();
process.once('exit', () => browsers.forEach((chrome) => chrome.kill()));
for (const signal of ['SIGINT', 'SIGTERM', 'SIGALRM']) process.once(signal, () => process.exit(1));

/**
 * Opens the page and waits until `there` is true, which is when its title says ok. `slow` is how many times
 * slower the processor is, so that a computer can stand in for a phone.
 */
export async function open(
  url,
  { width = 412, height = 860, scale = 1.5, slow = 1, there = "document.title === 'ok'" } = {},
) {
  const profile = mkdtempSync(join(tmpdir(), 'simulator-'));
  const chrome = spawn(
    process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    [
      '--headless=new',
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--hide-scrollbars',
      '--no-first-run',
      `--user-data-dir=${profile}`,
      '--remote-debugging-port=0',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  browsers.add(chrome);
  chrome.on('exit', () => browsers.delete(chrome));
  const address = await new Promise((found, failed) => {
    let said = '';
    chrome.stderr.on('data', (data) => {
      said += data;
      const match = said.match(/ws:\/\/\S+/);
      if (match) found(match[0]);
    });
    setTimeout(() => failed(new Error(`Chrome did not start: ${said}`)), 20000).unref();
  });
  const base = address.replace('ws://', 'http://').replace(/\/devtools.*/, '');
  const tab = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ready) => (socket.onopen = ready));

  const waiting = new Map();
  const faults = [];
  let last = 0;
  socket.onmessage = (message) => {
    const { id, method, params, result, error } = JSON.parse(message.data);
    if (method === 'Runtime.exceptionThrown') {
      const { exception, text } = params.exceptionDetails;
      faults.push(exception?.description ?? text);
    }
    if (method === 'Runtime.consoleAPICalled' && /error|warning/.test(params.type)) {
      faults.push(params.args.map((a) => a.value ?? a.description).join(' '));
    }
    if (id) {
      waiting.get(id)(result ?? error);
      waiting.delete(id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((done) => {
      waiting.set(++last, done);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  /** Runs an expression in the page and gives its value. */
  const js = async (expression) => {
    const answer = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description);
    return answer.result?.value;
  };
  /** Waits until an expression is true in the page. */
  const until = async (expression, ms = 30000) => {
    for (let spent = 0; spent < ms; spent += 60) {
      if (await js(expression)) return;
      await pause(60);
    }
    throw new Error(`Never true: ${expression}`);
  };
  /** Saves a picture of the screen, or of a part of the page that is larger than it. */
  const shot = async (file, quality = 90, size = null) => {
    const picture = await send('Page.captureScreenshot', {
      format: 'jpeg',
      quality,
      ...(size && { captureBeyondViewport: true, clip: { x: 0, y: 0, ...size, scale: 1 } }),
    });
    writeFileSync(file, Buffer.from(picture.data, 'base64'));
  };
  const middle = (selector) =>
    js(
      `(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`,
    );
  // The fingers on the screen, each with a number of its own, so that one can hold while another taps.
  const fingers = new Map();
  const touch = (type, id) =>
    send('Input.dispatchTouchEvent', { type, touchPoints: [fingers.get(id)] });
  const press = async (selector, id = 0) => {
    const [x, y] = await middle(selector);
    fingers.set(id, { x, y, id });
    await touch('touchStart', id);
  };
  const release = (id = 0) => touch('touchEnd', id);
  const tap = async (selector, id = 0) => {
    await press(selector, id);
    await pause(50);
    await release(id);
  };
  /** A key goes down or up, by its name and its number: the space bar is ' ' and 32. */
  const key = (type, name, code) =>
    send('Input.dispatchKeyEvent', { type, key: name, windowsVirtualKeyCode: code });
  const close = async () => {
    socket.close();
    await new Promise((gone) => {
      chrome.on('exit', gone);
      chrome.kill();
    });
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scale,
    mobile: true,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (slow > 1) await send('Emulation.setCPUThrottlingRate', { rate: slow });
  await send('Page.navigate', { url });
  try {
    await until(`${there} || document.title.startsWith('error')`);
    const title = await js('document.title');
    if (title.startsWith('error')) throw new Error(title);
  } catch (error) {
    await close();
    throw new Error([error.message, ...faults].join('\n'));
  }
  return { js, until, shot, tap, press, release, key, pause, close, faults };
}
