// Side views of the six packages (D-129), drawn for Teoriproffs, so we own them.
// Units are decimetres. The ground is y = 0 and up is negative.
// Every vehicle returns { vb, svg }: its viewBox and its content, with gradients under ids that start with `id`.
const PK = {
  tyre: '#1f2733', wall: '#2e3947', rimA: '#f1f4f8', rimB: '#a9b5c3', spoke: '#596474', hub: '#dfe5ec',
  glassA: '#5b7394', glassB: '#2b3a4f', arch: '#1b2533', ink: '#1e2a3b', lamp: '#fff4cf', red: '#e5484d', amber: '#f5b83d',
};
const pf = (n) => +n.toFixed(2);

function pkDefs(id, body) {
  return `<defs>
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${body[0]}"/><stop offset=".55" stop-color="${body[1]}"/><stop offset="1" stop-color="${body[2]}"/></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PK.glassA}"/><stop offset="1" stop-color="${PK.glassB}"/></linearGradient>
  <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${PK.rimA}"/><stop offset="1" stop-color="${PK.rimB}"/></linearGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8fa"/><stop offset="1" stop-color="#aeb9c6"/></linearGradient>
  <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".28"/><stop offset=".7" stop-color="#1e2a3b" stop-opacity=".08"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient>
  </defs>`;
}

// A car wheel: tyre, sidewall, a five-spoke alloy rim and the hub.
function pkWheel(id, cx, r) {
  const cy = pf(-r);
  let holes = '';
  for (let k = 0; k < 5; k++) {
    holes += `<ellipse cx="${cx}" cy="${pf(cy - r * 0.38)}" rx="${pf(r * 0.13)}" ry="${pf(r * 0.2)}" fill="${PK.spoke}" transform="rotate(${k * 72 + 36} ${cx} ${cy})"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${PK.tyre}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.8)}" fill="${PK.wall}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.66)}" fill="url(#${id}r)"/>${holes}
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.15)}" fill="${PK.hub}" stroke="${PK.spoke}" stroke-width="${pf(r * 0.04)}"/>`;
}

// A truck or bus wheel: a steel rim with ten wheel nuts.
function pkWheelHeavy(id, cx, r) {
  const cy = pf(-r);
  let nuts = '';
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    nuts += `<circle cx="${pf(cx + Math.cos(a) * r * 0.28)}" cy="${pf(cy + Math.sin(a) * r * 0.28)}" r="${pf(r * 0.035)}" fill="${PK.spoke}"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${PK.tyre}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.78)}" fill="${PK.wall}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.6)}" fill="url(#${id}r)"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.44)}" fill="none" stroke="${PK.rimB}" stroke-width="${pf(r * 0.035)}"/>${nuts}
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.17)}" fill="${PK.hub}" stroke="${PK.spoke}" stroke-width="${pf(r * 0.035)}"/>`;
}

// A motorcycle or moped wheel: a thin rim, six spokes and a brake disc.
function pkWheelMoto(id, cx, r) {
  const cy = pf(-r);
  let spokes = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.3;
    spokes += `<path d="M${pf(cx + Math.cos(a) * r * 0.18)} ${pf(cy + Math.sin(a) * r * 0.18)} L${pf(cx + Math.cos(a) * r * 0.67)} ${pf(cy + Math.sin(a) * r * 0.67)}" stroke="#b4bfcc" stroke-width="${pf(r * 0.075)}" stroke-linecap="round"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${PK.tyre}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.74)}" fill="${PK.wall}"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.69)}" fill="none" stroke="#c9d2dc" stroke-width="${pf(r * 0.06)}"/>${spokes}
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.34)}" fill="none" stroke="#8a96a6" stroke-width="${pf(r * 0.06)}" opacity=".7"/>
  <circle cx="${cx}" cy="${cy}" r="${pf(r * 0.18)}" fill="url(#${id}m)"/>`;
}

// The dark wheel opening above the sill line.
function pkArch(cx, r, sill, gap = 0.55) {
  const R = r + gap, cy = -r, dy = sill - cy, hw = Math.sqrt(R * R - dy * dy);
  return `<path d="M${pf(cx - hw)} ${sill} A${pf(R)} ${pf(R)} 0 ${sill > cy ? 1 : 0} 1 ${pf(cx + hw)} ${sill} Z" fill="${PK.arch}"/>`;
}

function pkShadow(id, x0, x1) {
  const ry = Math.min(1.6, Math.max(0.9, (x1 - x0) * 0.025));
  return `<ellipse cx="${pf((x0 + x1) / 2)}" cy=".1" rx="${pf((x1 - x0) / 2 + 0.8)}" ry="${pf(ry)}" fill="url(#${id}s)"/>`;
}

function pkContact(cx, r) {
  return `<ellipse cx="${cx}" cy=".04" rx="${pf(r * 0.9)}" ry="${pf(r * 0.12)}" fill="${PK.ink}" opacity=".3"/>`;
}

// Car B: a compact five-door hatchback in the sky blue of the brand.
function pkCar(id) {
  const c = ['#b8d2ef', '#8db3de', '#668ebf'], line = '#4c75a7';
  const body = 'M1.6 -2.1 C0.6 -2.1 0.05 -2.8 0.05 -3.9 L0.3 -8.6 C0.4 -10 0.9 -11 1.9 -11.8 C3.2 -12.9 5.4 -14.2 8 -14.6 C9.6 -14.85 11.2 -14.9 12.6 -14.9 L21 -14.9 C22.6 -14.9 23.8 -14.5 25 -13.8 L30 -10.5 C30.8 -10.1 31.8 -9.9 33 -9.8 L38.4 -9.1 C39.9 -8.9 40.9 -8.1 41 -6.9 L41 -3.8 C41 -2.8 40.4 -2.1 39.4 -2.1 Z';
  const dlo = 'M7.6 -10.3 C8.2 -11.8 9.4 -13.3 11 -13.75 C11.6 -13.9 12.2 -13.95 12.8 -13.95 L20.9 -13.95 C22.1 -13.95 23 -13.6 23.9 -13 L27.9 -10.3 Z';
  return {
    vb: '-1.2 -16.2 43.4 17.6',
    svg: `${pkDefs(id, c)}${pkShadow(id, 0, 41)}
  <path d="${body}" fill="url(#${id}b)"/>
  <path d="M0.5 -8.8 C11 -9.4 28 -9.5 40.7 -8.1" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".28"/>
  <path d="${dlo}" fill="url(#${id}g)" stroke="${PK.ink}" stroke-opacity=".5" stroke-width=".2"/>
  <path d="M12 -13.95 H14.6 L12.2 -10.3 H9.6 Z M20.8 -13.95 H22.2 L19.8 -10.3 H18.4 Z" fill="#fff" opacity=".16"/>
  <rect x="15.6" y="-13.95" width=".9" height="3.65" fill="${PK.ink}"/>
  <path d="M16.05 -10.3 V-2.7 M28.5 -10.1 C28.6 -8 28.7 -6 28.7 -4.4 M7.9 -10.3 C8.4 -8.9 9.4 -8 10.4 -7.7 C11.6 -7.2 12.4 -6.2 12.5 -4.6 V-2.7 M12.4 -4.4 H28.6" fill="none" stroke="${line}" stroke-opacity=".55" stroke-width=".2"/>
  <rect x="21" y="-8.9" width="2" height=".5" rx=".25" fill="${line}"/><rect x="12.6" y="-8.9" width="2" height=".5" rx=".25" fill="${line}"/>
  <path d="M27.6 -10.4 C27.8 -11.1 28.4 -11.4 29 -11.35 L29.4 -11.2 C29.5 -10.8 29.3 -10.5 28.9 -10.35 Z" fill="${c[1]}" stroke="${line}" stroke-width=".15"/>
  <path d="M38 -8.75 L40.3 -8.45 C40.75 -8.15 40.95 -7.7 41 -7.2 L38.6 -7.5 C38.2 -7.7 38 -8.2 38 -8.75 Z" fill="${PK.lamp}" stroke="${line}" stroke-width=".12"/>
  <path d="M0.3 -8.4 C0.9 -8.65 1.7 -8.65 2.3 -8.4 L2.1 -6.7 H0.25 Z" fill="${PK.red}"/>
  <path d="M38.6 -3.5 H41 V-3 C40.9 -2.5 40.4 -2.1 39.4 -2.1 H38.6 Z M0.05 -3.5 H2.4 V-2.1 H1.6 C0.6 -2.1 0.05 -2.6 0.05 -3.2 Z" fill="${PK.ink}" opacity=".3"/>
  ${pkArch(8.2, 3.2, -2.1)}${pkArch(32.6, 3.2, -2.1)}${pkContact(8.2, 3.2)}${pkContact(32.6, 3.2)}${pkWheel(id, 8.2, 3.2)}${pkWheel(id, 32.6, 3.2)}`,
  };
}

// Taxi: an estate car with the roof sign, as many Swedish taxis are.
function pkTaxi(id) {
  const c = ['#ffdb6e', '#f4bf2a', '#d49d0f'], line = '#a87c0a';
  const body = 'M1.6 -2.1 C0.6 -2.1 0.05 -2.8 0.05 -3.9 L0.3 -10.4 C0.4 -12.2 0.9 -13.6 2 -14.4 C2.8 -14.9 3.8 -15 5 -15 L25.8 -15 C27.4 -15 28.6 -14.6 29.8 -13.9 L35 -10.6 C35.8 -10.2 36.8 -10 38 -9.9 L44.4 -9.2 C45.9 -9 46.9 -8.2 47 -7 L47 -3.8 C47 -2.8 46.4 -2.1 45.4 -2.1 Z';
  const dlo = 'M2.9 -10.3 L3.5 -13.3 C3.7 -13.8 4.1 -14 4.7 -14 L25.7 -14 C26.9 -14 27.8 -13.7 28.7 -13.1 L32.8 -10.3 Z';
  return {
    vb: '-1.2 -18.2 49.4 19.6',
    svg: `${pkDefs(id, c)}${pkShadow(id, 0, 47)}
  <path d="${body}" fill="url(#${id}b)"/>
  <path d="M0.6 -8.9 C14 -9.4 33 -9.6 46.7 -8.2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".28"/>
  <path d="${dlo}" fill="url(#${id}g)" stroke="${PK.ink}" stroke-opacity=".5" stroke-width=".2"/>
  <path d="M11.6 -14 H14.4 L11.9 -10.3 H9.1 Z M25.2 -14 H26.6 L24.1 -10.3 H22.7 Z" fill="#fff" opacity=".16"/>
  <rect x="8.1" y="-14" width=".9" height="3.7" fill="${PK.ink}"/><rect x="19.9" y="-14" width=".9" height="3.7" fill="${PK.ink}"/>
  <path d="M20.35 -10.3 V-2.7 M34.1 -10.2 C34.2 -8 34.3 -6 34.4 -4.4 M8.55 -10.3 C8.7 -9.2 9 -8 9.6 -7.7 C11.4 -7.6 13.2 -7.2 14.2 -6 C14.8 -5.2 14.9 -4 14.9 -2.7 M14.8 -4.4 H34.5" fill="none" stroke="${line}" stroke-opacity=".5" stroke-width=".2"/>
  <rect x="22.2" y="-8.9" width="2" height=".5" rx=".25" fill="${line}"/><rect x="15.4" y="-8.9" width="2" height=".5" rx=".25" fill="${line}"/>
  <path d="M6 -15 L6.5 -15.55 H24.8 L25.3 -15" fill="none" stroke="${PK.ink}" stroke-width=".35" stroke-linejoin="round"/>
  <path d="M14.2 -15.55 L14.6 -17.2 C14.7 -17.5 14.9 -17.6 15.2 -17.6 H19.8 C20.1 -17.6 20.3 -17.5 20.4 -17.2 L20.8 -15.55 Z" fill="#fff" stroke="${line}" stroke-width=".15"/>
  <text x="17.5" y="-16.08" text-anchor="middle" font-family="Readex, sans-serif" font-weight="600" font-size="1.3" letter-spacing=".12" fill="${PK.ink}">TAXI</text>
  <path d="M32.6 -10.4 C32.8 -11.1 33.4 -11.4 34 -11.35 L34.4 -11.2 C34.5 -10.8 34.3 -10.5 33.9 -10.35 Z" fill="${c[1]}" stroke="${line}" stroke-width=".15"/>
  <path d="M44 -8.85 L46.3 -8.55 C46.75 -8.25 46.95 -7.8 47 -7.3 L44.6 -7.6 C44.2 -7.8 44 -8.3 44 -8.85 Z" fill="${PK.lamp}" stroke="${line}" stroke-width=".12"/>
  <path d="M0.3 -10.2 C0.8 -10.4 1.3 -10.4 1.7 -10.2 L1.5 -6.8 H0.2 Z" fill="${PK.red}"/>
  <path d="M44.6 -3.5 H47 V-3 C46.9 -2.5 46.4 -2.1 45.4 -2.1 H44.6 Z M0.05 -3.5 H2.4 V-2.1 H1.6 C0.6 -2.1 0.05 -2.6 0.05 -3.2 Z" fill="${PK.ink}" opacity=".3"/>
  ${pkArch(10.6, 3.2, -2.1)}${pkArch(38.4, 3.2, -2.1)}${pkContact(10.6, 3.2)}${pkContact(38.4, 3.2)}${pkWheel(id, 10.6, 3.2)}${pkWheel(id, 38.4, 3.2)}`,
  };
}

// Moped AM: a step-through scooter in the teal of page 1.
function pkMoped(id) {
  const c = ['#86d8cb', '#45b3a4', '#2a8c80'];
  return {
    vb: '-0.8 -12.6 18.6 13.6',
    svg: `${pkDefs(id, c)}${pkShadow(id, 0.6, 17.1)}
  ${pkContact(3.6, 2.5)}${pkContact(14.6, 2.5)}
  ${pkWheelMoto(id, 3.6, 2.5)}
  <path d="M4.6 -3.6 L8.2 -3.9 L7.8 -2.3 L3.9 -2.1 Z" fill="#3b4656"/>
  <path d="M1.5 -3.75 L5.9 -4.15 C6.45 -4 6.55 -3.2 6 -3 L2 -2.7 C1.35 -2.8 1.15 -3.55 1.5 -3.75 Z" fill="url(#${id}m)" stroke="#8a96a6" stroke-width=".1"/>
  ${pkWheelMoto(id, 14.6, 2.5)}
  <path d="M13.95 -6.4 L14.6 -2.5" stroke="#3b4656" stroke-width=".6" stroke-linecap="round"/>
  <path d="M12.3 -4.3 C13 -5.95 16.2 -5.95 16.9 -4.3 L16.4 -4.1 C15.7 -5.3 13.5 -5.3 12.8 -4.1 Z" fill="url(#${id}b)"/>
  <path d="M0.6 -5.6 C0.2 -6.3 0.4 -7.3 1.6 -7.5 L8.6 -7.6 C9.4 -7.6 9.8 -7.1 9.6 -6.4 C9.2 -5.2 8.6 -4.4 7.6 -3.9 L6.8 -3.9 C5.6 -4 4.6 -5.2 3.6 -5.4 Z" fill="url(#${id}b)"/>
  <path d="M1.3 -6.3 C3.4 -6.6 6.4 -6.7 8.8 -6.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".18"/>
  <path d="M7 -3.95 H11.4 L11.2 -3.2 H7.2 Z" fill="url(#${id}b)"/>
  <path d="M7.1 -3.95 H11.3" stroke="${PK.ink}" stroke-opacity=".55" stroke-width=".22"/>
  <path d="M10.4 -3.9 C11.4 -4.4 11.8 -6.4 11.9 -9.2 L13 -9.4 C13.4 -7.2 14 -5.6 14.6 -4.8 L13.4 -3.9 Z" fill="url(#${id}b)"/>
  <path d="M12.6 -9.1 C12.9 -7.3 13.4 -6 14 -5" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".18"/>
  <path d="M1.2 -7.5 C1.2 -8.2 1.9 -8.5 3 -8.4 C4.6 -8.3 5.4 -8 6.2 -8.1 C7.4 -8.3 8.6 -8.7 9.2 -8.1 C9.5 -7.8 9.4 -7.5 9.2 -7.5 Z" fill="#2b3a4f"/>
  <path d="M2 -8.2 C3.5 -8.25 5 -8 6.2 -7.95" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".15"/>
  <path d="M11.5 -9.5 C11.7 -10.3 12.6 -10.75 13.6 -10.6 C14.3 -10.5 14.65 -10 14.45 -9.55 Z" fill="url(#${id}b)"/>
  <path d="M13.95 -10.3 C14.45 -10.25 14.72 -9.95 14.6 -9.6 L13.95 -9.6 Z" fill="${PK.lamp}"/>
  <path d="M11.9 -10.3 L10.7 -10.7" stroke="${PK.ink}" stroke-width=".45" stroke-linecap="round"/>
  <path d="M12.5 -10.6 L12.1 -11.8" stroke="${PK.ink}" stroke-width=".16"/><ellipse cx="11.95" cy="-12" rx=".55" ry=".32" fill="${PK.ink}"/>
  <path d="M0.35 -6.4 C0.3 -6.9 0.5 -7.2 0.9 -7.3 L1.1 -6.5 Z" fill="${PK.red}"/>`,
  };
}

// Motorcycle A: a roadster in the orange of page 1.
function pkMC(id) {
  const c = ['#f7a868', '#ec7a35', '#c75a1c'];
  return {
    vb: '0 -12.6 22.4 13.6',
    svg: `${pkDefs(id, c)}${pkShadow(id, 0.9, 21.5)}
  ${pkContact(4, 3.1)}${pkContact(18.4, 3.1)}
  ${pkWheelMoto(id, 4, 3.1)}
  <path d="M1.4 -4.7 C1.8 -6.2 3 -6.9 4.4 -6.9 C5.4 -6.9 6.2 -6.5 6.8 -5.9" fill="none" stroke="#2b3442" stroke-width=".5" stroke-linecap="round"/>
  <path d="M9.6 -4.9 L4 -3.55 L4 -2.65 L9.6 -3.9 Z" fill="#2b3442"/>
  ${pkWheelMoto(id, 18.4, 3.1)}
  <path d="M16.1 -9.4 L17.5 -5.3" stroke="#cfd6df" stroke-width=".75" stroke-linecap="round"/>
  <path d="M17.5 -5.3 L18.4 -3.1" stroke="#3b4656" stroke-width=".85" stroke-linecap="round"/>
  <path d="M16.5 -5.2 C17.3 -6.6 19.7 -6.7 20.5 -5.3 L20.1 -5 C19.3 -6 17.5 -6 16.9 -5 Z" fill="url(#${id}b)"/>
  <path d="M16 -9.6 L11.6 -7.4 L9.4 -4.6" fill="none" stroke="#2b3442" stroke-width=".65" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M8.8 -5.8 L10.4 -7.3 L13.8 -7.1 L14.8 -5.2 L14 -2.9 L10.6 -2.5 L9 -3.4 Z" fill="#3d4858"/>
  <path d="M12.6 -6.5 H14.2 M12.4 -5.9 H14.5 M12.3 -5.3 H14.6" stroke="#5f6b7b" stroke-width=".22"/>
  <circle cx="11.3" cy="-4.4" r="1.05" fill="url(#${id}m)"/>
  <path d="M14.4 -7.1 L15.6 -7.4 L15.9 -4.9 L14.8 -4.6 Z" fill="#2b3442"/>
  <path d="M14.4 -3.6 C13.9 -2.2 11.4 -2 9.4 -2.9 L7.8 -3.6" fill="none" stroke="#b9c3cf" stroke-width=".55" stroke-linecap="round"/>
  <path d="M4.3 -5.7 L8.5 -4.5 C8.9 -4.3 8.9 -3.6 8.5 -3.5 L4.5 -4.5 C3.9 -4.7 3.8 -5.6 4.3 -5.7 Z" fill="url(#${id}m)" stroke="#8a96a6" stroke-width=".1"/>
  <path d="M3.4 -7.3 L8.4 -5.2" stroke="#2b3442" stroke-width=".45" stroke-linecap="round"/>
  <path d="M1.8 -8.9 L5.8 -8.4 L6.6 -7.1 L3 -7.3 Z" fill="url(#${id}b)"/>
  <path d="M1.8 -8.9 L2.6 -8.8 L2.9 -8.3 L2.1 -8.35 Z" fill="${PK.red}"/>
  <path d="M4.8 -8.1 C5.6 -8.7 7.6 -8.7 9.2 -8.1 L10.6 -7.5 L10.2 -7.1 L5.6 -7.3 Z" fill="#2b3a4f"/>
  <path d="M9.8 -7.5 C10.4 -9.3 12.2 -10.1 14.2 -9.95 C15.6 -9.8 16.4 -9 16.2 -8 L15 -7 L10.6 -7 Z" fill="url(#${id}b)"/>
  <path d="M11 -8.9 C12.2 -9.5 13.8 -9.6 15 -9.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".25"/>
  <circle cx="16.9" cy="-9" r=".9" fill="${PK.lamp}" stroke="#2b3442" stroke-width=".3"/>
  <path d="M16 -9.8 L15.8 -10.3 L14.4 -10.9" fill="none" stroke="${PK.ink}" stroke-width=".45" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M15.2 -10.6 L14.8 -11.8" stroke="${PK.ink}" stroke-width=".15"/><ellipse cx="14.65" cy="-12" rx=".55" ry=".3" fill="${PK.ink}"/>
  <path d="M9 -4.1 H10.2" stroke="${PK.ink}" stroke-width=".35" stroke-linecap="round"/>`,
  };
}

// Truck C: a rigid box truck with a navy cab, as on page 1.
function pkTruck(id) {
  const box = ['#ffffff', '#eef2f7', '#d5dde7'], cab = ['#4a7fbb', '#29588e', '#1d4270'];
  let ribs = '';
  for (let x = 7.5; x < 60; x += 7.5) ribs += `M${x} -36.3 V-12.7 `;
  return {
    vb: '-1 -38.6 89.4 40',
    svg: `${pkDefs(id, box)}
  <defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cab[0]}"/><stop offset=".55" stop-color="${cab[1]}"/><stop offset="1" stop-color="${cab[2]}"/></linearGradient></defs>
  ${pkShadow(id, 0, 85)}
  <rect x="2" y="-11" width="80" height="2.2" fill="${PK.ink}"/>
  <rect x="0" y="-37" width="60" height="25" rx=".8" fill="url(#${id}b)"/>
  <path d="${ribs}" stroke="#d2dae4" stroke-width=".3"/>
  <path d="M0.6 -36.5 H59.4" stroke="#fff" stroke-width=".4"/>
  <rect x="0" y="-17.4" width="60" height="1.7" fill="#8db3de"/><rect x="0" y="-15.3" width="60" height=".5" fill="#29588e"/>
  <rect x="0" y="-12.6" width="60" height="1.4" fill="#3b4656"/>
  <circle cx="12" cy="-13.4" r=".38" fill="${PK.amber}"/><circle cx="38" cy="-13.4" r=".38" fill="${PK.amber}"/><circle cx="56" cy="-13.4" r=".38" fill="${PK.amber}"/>
  <path d="M33.2 -8.4 H45.6 M33.2 -6.8 H45.6" stroke="#9aa6b5" stroke-width=".45" stroke-linecap="round"/>
  <path d="M36 -10.8 V-6.6 M42.8 -10.8 V-6.6" stroke="#7d8799" stroke-width=".3"/>
  <rect x="46.4" y="-9.8" width="10" height="3.9" rx="1" fill="url(#${id}m)" stroke="#8a96a6" stroke-width=".12"/>
  <path d="M49 -9.8 V-5.9 M53.8 -9.8 V-5.9" stroke="#8a96a6" stroke-width=".25"/>
  <rect x="0.4" y="-7.2" width="3.4" height="1" rx=".3" fill="${PK.ink}"/><path d="M2.1 -11 V-7.2" stroke="${PK.ink}" stroke-width=".4"/>
  <path d="M10.4 -8.8 C10.6 -10.9 12.6 -11.3 16.5 -11.3 H27 C30.9 -11.3 32.9 -10.9 33.1 -8.8 H32.3 C32 -10.1 30.6 -10.5 27 -10.5 H16.5 C12.9 -10.5 11.5 -10.1 11.2 -8.8 Z" fill="#2b3a4f"/>
  ${pkContact(16.5, 5)}${pkContact(27, 5)}${pkContact(72, 5)}
  ${pkWheelHeavy(id, 16.5, 5)}${pkWheelHeavy(id, 27, 5)}
  <path d="M62.4 -34.4 L64 -36.4 C64.4 -36.8 64.8 -37 65.4 -37 H75.4 C77.2 -37 78.2 -36 78.6 -34.4 Z" fill="${cab[2]}"/>
  <path d="M61 -6.2 V-33 C61 -33.8 61.6 -34.4 62.4 -34.4 H78.6 C79.8 -34.4 80.6 -33.8 80.9 -32.8 L83.4 -21 L84.2 -12 V-7.6 C84.2 -6.8 83.7 -6.2 82.9 -6.2 Z" fill="url(#${id}c)"/>
  <path d="M61.7 -33.3 H80.1" stroke="#fff" stroke-opacity=".35" stroke-width=".3"/>
  <path d="M70.8 -31.8 H79.2 C79.8 -31.8 80.2 -31.4 80.3 -30.9 L81.9 -23.4 H70.8 Z" fill="url(#${id}g)" stroke="${PK.ink}" stroke-opacity=".5" stroke-width=".2"/>
  <path d="M73.4 -31.8 H75.4 L73 -23.4 H71 Z" fill="#fff" opacity=".14"/>
  <path d="M69.8 -32.6 V-11.4 H83.6" fill="none" stroke="${cab[2]}" stroke-width=".3"/>
  <rect x="71.2" y="-20.8" width="2.2" height=".6" rx=".3" fill="${cab[2]}"/>
  <rect x="83.5" y="-20.4" width=".7" height="8" fill="${cab[2]}"/>
  <path d="M82.6 -11.2 H84.2 V-9.4 H82.4 Z" fill="${PK.lamp}"/>
  <rect x="81" y="-8.4" width="3.4" height="2.2" rx=".5" fill="${PK.ink}"/>
  <path d="M82.4 -27.6 L85.8 -27.9" stroke="${PK.ink}" stroke-width=".35"/><rect x="85.4" y="-31.2" width="1.3" height="6" rx=".5" fill="${PK.ink}"/>
  ${pkArch(72, 5, -6.2, 0.6)}${pkWheelHeavy(id, 72, 5)}`,
  };
}

// Bus D: a red city bus with two doors, as on page 1.
function pkBus(id) {
  const c = ['#ec6d67', '#d64541', '#a92e2b'];
  const body = 'M1.2 -3.2 C0.5 -3.2 0 -3.7 0 -4.4 V-28.6 C0 -30 1 -31 2.4 -31 H115.4 C117.6 -31 119.3 -29.5 119.6 -27.4 L120 -23.6 V-4.4 C120 -3.7 119.5 -3.2 118.8 -3.2 Z';
  let refl = '';
  for (const x of [9, 37, 63, 90]) refl += `M${x} -27.6 H${x + 2.2} L${x - 1.6} -17 H${x - 3.8} Z `;
  return {
    vb: '-1 -33.6 125.4 35',
    svg: `${pkDefs(id, c)}${pkShadow(id, 0, 120)}
  <rect x="38" y="-32.8" width="32" height="2" rx=".8" fill="#eef2f6"/><path d="M38.6 -31.05 H69.4" stroke="#c5ced9" stroke-width=".3"/>
  <path d="${body}" fill="url(#${id}b)"/>
  <path d="M0 -6.6 H120 V-4.4 C120 -3.7 119.5 -3.2 118.8 -3.2 H1.2 C0.5 -3.2 0 -3.7 0 -4.4 Z" fill="${PK.ink}" opacity=".16"/>
  <path d="M0.4 -16.2 H119.6" stroke="#fff" stroke-opacity=".3" stroke-width=".3"/>
  <rect x="3.6" y="-27.6" width="95.6" height="10.6" rx=".6" fill="url(#${id}g)"/>
  <path d="${refl}" fill="#fff" opacity=".12"/>
  <path d="M16.6 -27.6 V-17 M29.8 -27.6 V-17 M71 -27.6 V-17 M84.6 -27.6 V-17" stroke="${c[1]}" stroke-width="1"/>
  <rect x="45" y="-27.6" width="12.4" height="23.4" rx=".4" fill="url(#${id}g)" stroke="${PK.ink}" stroke-width=".3"/><path d="M51.2 -27.6 V-4.2" stroke="${PK.ink}" stroke-width=".3"/>
  <rect x="100.4" y="-27.6" width="11.2" height="23.4" rx=".4" fill="url(#${id}g)" stroke="${PK.ink}" stroke-width=".3"/><path d="M106 -27.6 V-4.2" stroke="${PK.ink}" stroke-width=".3"/>
  <path d="M112.6 -28.4 H117.4 C118.4 -28.4 119.2 -27.6 119.4 -26.6 L119.8 -10.4 H112.6 Z" fill="url(#${id}g)"/>
  <rect x="100.6" y="-30.4" width="11" height="1.7" rx=".3" fill="${PK.ink}"/><rect x="101.4" y="-29.85" width="6.4" height=".55" rx=".2" fill="${PK.amber}"/>
  <path d="M118.2 -8.8 H120 V-6.8 H118.4 Z" fill="${PK.lamp}"/>
  <rect x="0" y="-13.2" width="1.2" height="6.4" rx=".3" fill="${PK.ink}" opacity=".7"/><rect x=".2" y="-12.8" width=".8" height="2.6" fill="#ff5a52"/><rect x=".2" y="-9.9" width=".8" height="1.4" fill="${PK.amber}"/>
  <path d="M117.6 -29.8 C120.6 -30.6 122.2 -29.2 122.4 -26.4" fill="none" stroke="${PK.ink}" stroke-width=".5" stroke-linecap="round"/><ellipse cx="122.4" cy="-24.6" rx=".85" ry="1.9" fill="${PK.ink}"/>
  ${pkArch(33, 5, -3.2, 0.6)}${pkArch(93, 5, -3.2, 0.6)}${pkContact(33, 5)}${pkContact(93, 5)}${pkWheelHeavy(id, 33, 5)}${pkWheelHeavy(id, 93, 5)}`,
  };
}

// The packages in the order of the tour: name, licence line, drawing and whether the pilot has it (D-036).
const PACKAGES = [
  { name: 'Bil', licence: 'Körkort B', draw: pkCar, now: true },
  { name: 'Moped', licence: 'Körkort AM', draw: pkMoped },
  { name: 'MC', licence: 'Körkort A', draw: pkMC },
  { name: 'Taxi', licence: 'Taxiförarlegitimation', draw: pkTaxi },
  { name: 'Lastbil', licence: 'Körkort C', draw: pkTruck },
  { name: 'Buss', licence: 'Körkort D', draw: pkBus },
];

function pkSvg(p, id, w, h) {
  const v = p.draw(id);
  return `<svg width="${w}" height="${h}" viewBox="${v.vb}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" style="display:block">${v.svg}</svg>`;
}
