// Writes icons.js: the SVG markup of the Lucide icons that the drawings use,
// taken from the app's own lucide-react-native, with its licence on top.
// Run it from this folder after `pnpm install`: node icons.cjs
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const lucide = path.resolve(__dirname, '../../../../../apps/learner/node_modules/lucide-react-native');
const icons = path.join(lucide, 'dist/cjs/icons');
const want = ['settings', 'chevron-right', 'chevron-left', 'chevron-down', 'arrow-left', 'globe',
  'languages', 'check', 'x', 'circle-check', 'circle-x', 'book-open', 'clipboard-check', 'signpost',
  'chart-column', 'chart-no-axes-column', 'timer', 'mail', 'volume-2', 'bookmark', 'flag', 'info',
  'refresh-cw', 'circle-alert', 'message-circle-question', 'scale', 'list-checks', 'play', 'lock',
  'download', 'circle-help', 'route', 'square-check', 'square', 'trending-up', 'rotate-ccw',
  'message-circle-question-mark', 'sparkles', 'send-horizontal', 'arrow-up', 'moon', 'car-front',
  'bike', 'bus-front', 'truck', 'car-taxi-front', 'user-round', 'wifi-off', 'calendar', 'maximize-2', 'copy',
  'minus', 'plus', 'shuffle', 'bookmark-check', 'message-circle', 'layout-grid', 'message-circle-exclamation-point',
  'calendar-plus', 'pencil', 'external-link', 'house', 'folder', 'printer'];

const out = {};
for (const name of want) {
  const file = path.join(icons, `${name}.js`);
  if (!fs.existsSync(file)) {
    console.log('missing', name);
    continue;
  }
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/const __iconData = ([\s\S]*?);\s*const __iconNode/);
  if (!match) {
    console.log('no data', name);
    continue;
  }
  const node = vm.runInNewContext(`(${match[1]})`).node;
  out[name] = node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs)
      .filter(([key]) => key !== 'key')
      .map(([key, value]) => `${key}="${value}"`)
      .join(' ')}/>`)
    .join('');
}

const { version } = JSON.parse(fs.readFileSync(path.join(lucide, 'package.json'), 'utf8'));
const licence = fs.readFileSync(path.join(lucide, 'LICENSE'), 'utf8').trim();
const header = `/*\nIcons from Lucide, lucide-react-native ${version}, written by icons.cjs.\n\n${licence}\n*/\n`;
fs.writeFileSync(path.join(__dirname, 'icons.js'), `${header}const ICONS = ${JSON.stringify(out)};\n`);
console.log('icons:', Object.keys(out).length);
