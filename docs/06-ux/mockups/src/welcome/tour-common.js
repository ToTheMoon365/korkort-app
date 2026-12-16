// Shared parts of the tour pages: the phone frame, the status bar, the wave and the footer.
const W = 360, H = 780;
const icon = (name, size, colour, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${ICONS[name]}</svg>`;
const statusBar = () => `<div class="sb"><span>14:32</span><span style="display:flex;gap:7px;align-items:center">
  <svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 11h2V8H1zM5 11h2V6H5zM9 11h2V3H9zM13 11h2V0h-2z" fill="currentColor"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 0.5 3.6a10.6 10.6 0 0 1 15 0z" fill="currentColor"/></svg>
  <svg width="22" height="12" viewBox="0 0 22 12"><rect x=".5" y=".5" width="18" height="11" rx="2.5" fill="none" stroke="currentColor"/><rect x="2" y="2" width="13" height="8" rx="1.2" fill="currentColor"/><rect x="19.6" y="4" width="1.6" height="4" rx=".8" fill="currentColor"/></svg></span></div>`;
const waveH = 330 * W / 390;
const wave = `<svg class="abs" style="top:0;left:0" width="${W}" height="${waveH}" viewBox="0 0 390 330">
  <defs><clipPath id="wv"><path d="${WAVE}"/></clipPath></defs>
  <path d="${WAVE}" fill="#8db3de"/><g clip-path="url(#wv)"><path d="${TOPO}" fill="none" stroke="#a9c7e8" stroke-width="1.3"/></g></svg>`;
const phone = inner => `<div class="phone">${inner}${statusBar()}<div class="gb"></div></div>`;
// The texts and the footer sit at the same place on every page, so that only the picture changes.
const texts = (headline, body, top = 528, inset = 40) => `<div class="abs display" style="top:${top}px;left:28px;right:28px;text-align:center">${headline}</div>
  <div class="abs body" style="top:${top + 88}px;left:${inset}px;right:${inset}px;text-align:center">${body}</div>`;
const foot = (page, count = 4) => `<div class="foot"><div class="quiet">Hoppa över</div>
  <div class="dots" aria-label="Sida ${page} av ${count}">${Array.from({ length: count }, (_, i) => `<i${i + 1 === page ? ' class="on"' : ''}></i>`).join('')}</div>
  ${page < count ? `<div class="quiet next">Nästa${icon('chevron-right', 20, 'var(--accent)', 2.25)}</div>` : '<div style="width:88px"></div>'}</div>`;
const note = (page, paragraphs) => `<div class="note"><h1>Touren, sida ${page} av 4</h1>${paragraphs.map(p => `<p>${p}</p>`).join('')}</div>`;

// The tour's wave is the launch screen's wave at 40 % of its height, so that the pages have room.
// Only the outline is scaled; the contour lines keep their size and are clipped by it.
const scaleWave = (path, k) => path.replace(/([MVC])([^MHVCZ]+)/g, (m, cmd, args) => {
  const n = args.trim().split(/[\s,]+/).map(Number);
  if (cmd === 'V') return 'V' + +(n[0] * k).toFixed(1) + ' ';
  return cmd + n.map((v, i) => (i % 2 ? +(v * k).toFixed(1) : v)).join(' ') + ' ';
});
const WAVE_TOUR = scaleWave(WAVE, 0.4);
const waveSmall = `<svg class="abs" style="top:0;left:0" width="${W}" height="${waveH}" viewBox="0 0 390 330">
  <defs><clipPath id="wvs"><path d="${WAVE_TOUR}"/></clipPath></defs>
  <path d="${WAVE_TOUR}" fill="#8db3de"/><g clip-path="url(#wvs)"><path d="${TOPO}" fill="none" stroke="#a9c7e8" stroke-width="1.3"/></g></svg>`;

// The picture of a question: a country road at night, seen from the driver's seat. The headlights
// light only a short stretch; beyond it the road, its markings and the posts fade into the dark.
function nightRoad(w, h) {
  const y0 = Math.round(h * 0.44), vx = w * 0.5, lit = y0 + (h - y0) * 0.3;
  const at = (xb, y) => vx + (xb - vx) * (y - y0) / (h - y0);  // x on a line through the vanishing point
  const edgeL = -230, centre = 46, edgeR = 304;                 // where the road meets the bottom edge
  let s = `<defs>
    <linearGradient id="nrSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1422"/><stop offset="1" stop-color="#22324b"/></linearGradient>
    <linearGradient id="nrRoad" gradientUnits="userSpaceOnUse" x1="0" y1="${h}" x2="0" y2="${y0}"><stop offset="0" stop-color="#6b6c6b"/><stop offset=".45" stop-color="#2a313c"/><stop offset=".75" stop-color="#151c27"/><stop offset="1" stop-color="#111823"/></linearGradient>
    <linearGradient id="nrVerge" gradientUnits="userSpaceOnUse" x1="0" y1="${h}" x2="0" y2="${y0}"><stop offset="0" stop-color="#39402f"/><stop offset=".45" stop-color="#151b16"/><stop offset="1" stop-color="#0a0f13"/></linearGradient>
    <radialGradient id="nrGlow" gradientUnits="userSpaceOnUse" cx="${vx + 8}" cy="${h + 10}" r="${w * 0.62}" gradientTransform="translate(${vx + 8} ${h + 10}) scale(1 0.34) translate(${-vx - 8} ${-h - 10})">
      <stop offset="0" stop-color="#ffe7bd" stop-opacity=".42"/><stop offset=".6" stop-color="#ffe7bd" stop-opacity=".1"/><stop offset="1" stop-color="#ffe7bd" stop-opacity="0"/></radialGradient></defs>`;
  s += `<rect width="${w}" height="${h}" fill="url(#nrSky)"/>`;
  for (const [x, y, r] of [[26, 6, .7], [70, 15, .5], [112, 5, .6], [150, 12, .45], [196, 7, .55], [240, 16, .45], [262, 4, .7], [306, 19, .5]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#e3e9f2" opacity=".75"/>`;
  s += `<path d="M${w - 40} 8 a6.5 6.5 0 1 0 6.5 8.5 a5 5 0 1 1 -6.5 -8.5 z" fill="#eef1f5" opacity=".9"/>`;
  // Spruce forest along the horizon, with an opening where the road goes.
  let forest = `M0 ${y0 + 1}`;
  for (let x = -2; x <= w + 4; x += 4.6) {
    const d = Math.abs(x - vx), open = Math.min(1, Math.max(0, (d - 9) / 10));
    const top = open * (6 + 5 * Math.abs(Math.sin(x * 0.29)) + 3 * Math.abs(Math.sin(x * 0.083 + 1)));
    forest += ` L${(x - 2.3).toFixed(1)} ${(y0 - top * 0.42).toFixed(1)} L${x.toFixed(1)} ${(y0 - top).toFixed(1)}`;
  }
  s += `<path d="${forest} L${w + 4} ${y0 + 1} Z" fill="#070c13"/>`;
  s += `<rect y="${y0}" width="${w}" height="${h - y0}" fill="url(#nrVerge)"/>`;
  s += `<path d="M${edgeL} ${h} L${vx} ${y0} L${edgeR} ${h} Z" fill="url(#nrRoad)"/>`;
  s += `<rect width="${w}" height="${h}" fill="url(#nrGlow)" style="mix-blend-mode:screen"/>`;
  // Markings, seen only where the light reaches: the edge lines and the dashed centre line.
  const fadeAt = y => Math.max(0, Math.min(1, (y - lit) / ((h - lit) * 0.6)));
  const band = (xb, half, ya, yb) => `M${at(xb - half, ya).toFixed(1)} ${ya.toFixed(1)} L${at(xb + half, ya).toFixed(1)} ${ya.toFixed(1)} L${at(xb + half, yb).toFixed(1)} ${yb.toFixed(1)} L${at(xb - half, yb).toFixed(1)} ${yb.toFixed(1)} Z`;
  for (let k = 0; k < 10; k++) {
    const z0 = 1 + k * 0.85, z1 = z0 + 0.4, ya = y0 + (h - y0) / z0, yb = y0 + (h - y0) / z1;
    if (yb < lit - 2) break;
    s += `<path d="${band(centre, 5, ya, yb)}" fill="#f1eee6" opacity="${(0.15 + 0.85 * fadeAt(ya)).toFixed(2)}"/>`;
  }
  for (const xb of [edgeL + 22, edgeR - 18]) for (let y = h; y > lit; y -= 1.5) s += `<path d="${band(xb, 3.2, y, y - 1.5)}" fill="#f1eee6" opacity="${(0.85 * fadeAt(y)).toFixed(2)}"/>`;
  // Edge posts on both sides: white with a black band where the light falls, beyond it only their reflectors.
  for (const xb of [edgeL - 36, edgeR + 22]) for (let k = 0; k < 8; k++) {
    const z = 1.15 + k * 1.1, y = y0 + (h - y0) / z, x = at(xb, y), ph = 25 / z, pw = Math.max(0.8, 4 / z), f = fadeAt(y);
    if (f > 0) s += `<rect x="${(x - pw / 2).toFixed(1)}" y="${(y - ph).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="#ece9e2" opacity="${(0.3 + 0.7 * f).toFixed(2)}"/>` +
      `<rect x="${(x - pw / 2).toFixed(1)}" y="${(y - ph * 0.74).toFixed(1)}" width="${pw.toFixed(1)}" height="${(ph * 0.18).toFixed(1)}" fill="#161c26"/>`;
    s += `<circle cx="${x.toFixed(1)}" cy="${(y - ph * 0.88).toFixed(1)}" r="${Math.max(0.45, 1.25 / Math.sqrt(z)).toFixed(2)}" fill="#fff3d6" opacity="${(0.5 + 0.5 * f).toFixed(2)}"/>`;
  }
  return s;
}

// The tour keeps the launch screen's wave as it is and raises it, so that it stays as wavy while
// taking less of the screen. From the launch screen the whole wave slides up by this much.
const WAVE_RISE = 138;
const waveRaised = `<svg class="abs" style="top:${-WAVE_RISE}px;left:0" width="${W}" height="${waveH}" viewBox="0 0 390 330">
  <defs><clipPath id="wvr"><path d="${WAVE}"/></clipPath></defs>
  <path d="${WAVE}" fill="#8db3de"/><g clip-path="url(#wvr)"><path d="${TOPO}" fill="none" stroke="#a9c7e8" stroke-width="1.3"/></g></svg>`;

// The coach's avatar: a drawn driving instructor, friendly and plainly an illustration, never a photo.
// The answer next to it is still labelled as made by AI (SYS-035).
function coachAvatar(size, id = 'av') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="flex:none;display:block" aria-hidden="true">
  <defs><clipPath id="${id}c"><circle cx="32" cy="32" r="32"/></clipPath>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2edf8"/><stop offset="1" stop-color="#b3cfec"/></linearGradient>
    <linearGradient id="${id}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eebf9b"/><stop offset="1" stop-color="#dca27e"/></linearGradient></defs>
  <g clip-path="url(#${id}c)">
    <rect width="64" height="64" fill="url(#${id}bg)"/>
    <path d="M2 68 C3 55 15 49 32 49 C49 49 61 55 62 68 Z" fill="#29588e"/>
    <path d="M47.5 51.2 C55 54 60.6 59.4 62 68 H50 C50.6 62 49.8 56 47.5 51.2 Z" fill="#234d7d"/>
    <path d="M27 39 h10 v10.6 c-3 2.6 -7 2.6 -10 0 z" fill="#c98e6b"/>
    <path d="M25 48.6 L32 55.6 L29.4 47.2 Z M39 48.6 L32 55.6 L34.6 47.2 Z" fill="#f4f7fb"/>
    <rect x="38" y="54.2" width="8.4" height="5.6" rx="1.3" fill="#ffffff"/><rect x="39.2" y="55.5" width="2.4" height="3" rx=".6" fill="#7faeeb"/>
    <path d="M42.7 56.1 h2.4 M42.7 57.9 h1.6" stroke="#c9d6e6" stroke-width=".9" stroke-linecap="round"/>
    <ellipse cx="19.4" cy="29.6" rx="2.6" ry="3.6" fill="#d89b77"/><ellipse cx="44.6" cy="29.6" rx="2.6" ry="3.6" fill="#d89b77"/>
    <ellipse cx="32" cy="28.4" rx="12.8" ry="14.4" fill="url(#${id}sk)"/>
    <path d="M19.3 28 C17.8 16.6 24 10 32.6 10 C41.4 10 46.8 16.4 45 27.6 L43.9 27 C43.4 23.2 42.2 20.2 39.8 18.6 C34.6 18.8 26.8 20 21.4 25 C20.4 25.9 19.8 26.9 19.3 28 Z" fill="#3a2a24"/>
    <path d="M25.6 14.6 C28.6 12.4 33.4 12 37.2 13.2" fill="none" stroke="#5c4338" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M24.6 24.1 Q26.9 22.9 29.2 23.7 M34.8 23.7 Q37.1 22.9 39.4 24.1" fill="none" stroke="#3a2a24" stroke-width="1.3" stroke-linecap="round"/>
    <ellipse cx="27" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/><ellipse cx="37" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/>
    <circle cx="27.5" cy="27.4" r=".45" fill="#ffffff"/><circle cx="37.5" cy="27.4" r=".45" fill="#ffffff"/>
    <g fill="none" stroke="#2b3a4f" stroke-width="1.1"><rect x="23.1" y="25.1" width="7.8" height="5.9" rx="2.6"/><rect x="33.1" y="25.1" width="7.8" height="5.9" rx="2.6"/><path d="M30.9 27.4 Q32 26.7 33.1 27.4"/></g>
    <path d="M30.5 32.3 Q32 33.5 33.5 32.3" fill="none" stroke="#bf7f5e" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
    <circle cx="24.8" cy="33.4" r="2.4" fill="#e2765f" opacity=".16"/><circle cx="39.2" cy="33.4" r="2.4" fill="#e2765f" opacity=".16"/>
    <path d="M28.4 35.6 Q32 38.7 35.6 35.6" fill="none" stroke="#7a3f2c" stroke-width="1.4" stroke-linecap="round"/>
  </g>
  <circle cx="32" cy="32" r="31.2" fill="none" stroke="#ffffff" stroke-width="1.6"/></svg>`;
}
