// Draws the pictures of the idea film in headless Chrome, 30 for each second:
//
//   node film.mjs <folder> [from] [to] [scale]
//
// Run it for parts of the film at the same time to save time. Then:
//
//   ffmpeg -framerate 30 -i <folder>/f%05d.jpg -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -crf 18 -movflags +faststart film.mp4
//
// CHROME may name another path to Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [folder, from = '0', to = '1098', scale = '1.6'] = process.argv.slice(2);
if (!folder) throw new Error('Name the folder for the pictures');
mkdirSync(folder, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'simulator-film-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const address = await new Promise((found, failed) => {
  let said = '';
  chrome.stderr.on('data', (data) => { said += data; const match = said.match(/ws:\/\/\S+/); if (match) found(match[0]); });
  setTimeout(() => failed(new Error(`Chrome did not start: ${said}`)), 20000).unref();
});
const tab = await (await fetch(`${address.replace('ws://', 'http://').replace(/\/devtools.*/, '')}/json/new?about:blank`, { method: 'PUT' })).json();
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((open) => { socket.onopen = open; });
const waiting = new Map();
let last = 0;
socket.onmessage = (message) => { const data = JSON.parse(message.data); if (data.id) { waiting.get(data.id)(data.result ?? data.error); waiting.delete(data.id); } };
const send = (method, params = {}) => new Promise((done) => { waiting.set(++last, done); socket.send(JSON.stringify({ id: last, method, params })); });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: Number(scale), mobile: false });
await send('Page.navigate', { url: `${pathToFileURL(join(import.meta.dirname, 'index.html'))}?film` });
let title = '';
for (let i = 0; i < 400 && !/^(ok|error)/.test(title); i++) { await new Promise((next) => setTimeout(next, 60)); title = (await send('Runtime.evaluate', { expression: 'document.title' })).result?.value ?? ''; }
if (!title.startsWith('ok')) throw new Error(title || 'The page did not start');
for (let n = Number(from); n < Number(to); n++) {
  const drawn = await send('Runtime.evaluate', { expression: `window.frame(${n})` });
  if (drawn.exceptionDetails) throw new Error(drawn.exceptionDetails.exception?.description);
  const picture = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
  writeFileSync(join(folder, `f${String(n).padStart(5, '0')}.jpg`), Buffer.from(picture.data, 'base64'));
}
socket.close();
chrome.on('exit', () => { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(0); });
chrome.kill();
