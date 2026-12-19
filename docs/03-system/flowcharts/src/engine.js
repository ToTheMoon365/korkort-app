// Lays out a flowchart spec (window.SPEC) in the browser, measuring every label
// with Readex Pro as draw.io renders it, and writes a draw.io file into
// document.body.dataset.xml as base64. build.sh exports it with draw.io.
/* global SPEC */
(function () {
  const PAGE = 1640;
  const M = 60; // page margin
  const FONT = 'Readex Pro';
  const FONT_SOURCE = encodeURIComponent('https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;600');
  const C = {
    bg: '#faf7f2', text: '#1e2a3b', muted: '#4a5568', faint: '#5b6678', line: '#b9c3cf', accent: '#29588e',
    accentSoft: '#e8f0f9', wave: '#8db3de', green: '#166534', sand: '#fbf1dc', sandLine: '#c9a253',
    group: '#f1ece3', rose: '#fcefed', roseLine: '#d39a91', okFill: '#eaf6ee', okLine: '#8cc5a0',
    step: '#f1f4f8', stepLine: '#c5cdd8', external: '#eef1f4', externalLine: '#98a3b3', back: '#7d8799',
    problem: '#b4675c',
  };
  const PAD = { l: 16, r: 16, t: 12, b: 12 };
  const base = `html=1;whiteSpace=wrap;fontFamily=${FONT};fontSource=${FONT_SOURCE};fontSize=14;fontColor=${C.muted};spacing=0;`;
  const box = `${base}rounded=1;absoluteArcSize=1;arcSize=22;align=left;verticalAlign=top;spacingLeft=${PAD.l};spacingRight=${PAD.r};spacingTop=${PAD.t};spacingBottom=${PAD.b};`;
  const BORDER = {
    built: `strokeColor=${C.line};strokeWidth=1.5;`,
    partly: `strokeColor=${C.sandLine};strokeWidth=2;`,
    missing: `strokeColor=${C.roseLine};strokeWidth=2;dashed=1;dashPattern=6 4;`,
    launch: `strokeColor=${C.externalLine};strokeWidth=2;dashed=1;dashPattern=6 4;`,
  };
  const KIND = {
    screen: (n) => `${box}fillColor=#ffffff;${BORDER[n.code ?? 'built']}`,
    subsystem: (n) => `${box}fillColor=#ffffff;${BORDER[n.code ?? 'built']}`,
    state: () => `${box}fillColor=${C.rose};strokeColor=${C.roseLine};strokeWidth=1.5;`,
    ok: () => `${box}fillColor=${C.okFill};strokeColor=${C.okLine};strokeWidth=1.5;`,
    step: (n) => `${box}fillColor=${C.step};${n.code === 'missing' ? BORDER.missing : n.code === 'launch' ? BORDER.launch : `strokeColor=${C.stepLine};strokeWidth=1.5;`}`,
    external: () => `${box}fillColor=${C.external};strokeColor=${C.externalLine};strokeWidth=1.5;dashed=1;dashPattern=6 4;`,
    decision: () => `${base}rhombus;fillColor=${C.sand};strokeColor=${C.sandLine};strokeWidth=2;fontStyle=1;fontColor=${C.text};spacingLeft=30;spacingRight=30;align=center;verticalAlign=middle;`,
    start: () => `${base}rounded=1;arcSize=50;fillColor=${C.text};strokeColor=none;fontColor=#ffffff;fontStyle=1;fontSize=14;spacingLeft=16;spacingRight=16;align=center;verticalAlign=middle;`,
    connector: () => `${base}rounded=1;arcSize=50;fillColor=${C.accentSoft};strokeColor=${C.accent};strokeWidth=1.8;fontColor=${C.accent};fontStyle=1;spacingLeft=16;spacingRight=16;align=center;verticalAlign=middle;`,
    note: () => `${base}shape=partialRectangle;top=0;right=0;bottom=0;left=1;fillColor=none;strokeColor=${C.wave};strokeWidth=3;align=left;verticalAlign=top;spacingLeft=14;spacingTop=2;fontSize=13;`,
    gap: () => `${base}shape=partialRectangle;top=0;right=0;bottom=0;left=1;fillColor=none;strokeColor=${C.roseLine};strokeWidth=3;align=left;verticalAlign=top;spacingLeft=14;spacingTop=2;fontSize=13;`,
    // A screen of the app as a picture. shot() draws the picture; this frame stands for it in the legend.
    shot: () => `rounded=1;absoluteArcSize=1;arcSize=8;html=1;fillColor=#ffffff;strokeColor=${C.stepLine};strokeWidth=1.5;`,
  };
  // Where the learner taps on the picture of a screen.
  const HOT = `rounded=1;absoluteArcSize=1;arcSize=14;html=1;fillColor=${C.accent};fillOpacity=14;strokeColor=${C.accent};strokeWidth=2;`;
  const EDGE = `edgeStyle=orthogonalEdgeStyle;rounded=1;arcSize=14;html=1;endArrow=block;endFill=1;endSize=7;orthogonalLoop=1;fontFamily=${FONT};fontSource=${FONT_SOURCE};fontSize=12.5;fontColor=${C.muted};`;
  const ESTYLE = {
    main: `strokeColor=${C.text};strokeWidth=1.8;`,
    back: `strokeColor=${C.back};strokeWidth=1.6;dashed=1;dashPattern=6 5;`,
    problem: `strokeColor=${C.problem};strokeWidth=1.8;`,
    green: `strokeColor=${C.green};strokeWidth=2.2;`,
    missing: `strokeColor=${C.roseLine};strokeWidth=2;dashed=1;dashPattern=6 4;`,
    data: `strokeColor=${C.accent};strokeWidth=1.6;dashed=1;dashPattern=2 4;startArrow=block;startFill=1;startSize=6;`,
    twoWay: `strokeColor=${C.text};strokeWidth=1.8;startArrow=block;startFill=1;startSize=7;`,
  };
  const PILL = {
    built: ['Built', C.okFill, C.green], partly: ['Partly built', C.sand, '#6f4b00'],
    missing: ['Not built', C.rose, '#9b2c1f'], launch: ['Launch', C.external, C.muted],
    designed: ['Designed', C.accentSoft, C.accent], described: ['Described', C.external, C.muted],
    none: ['No UX', C.rose, '#9b2c1f'],
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;');
  const pill = (key) => {
    const [t, bg, fg] = PILL[key];
    return `<span style="display:inline-block;background:${bg};color:${fg};border-radius:9px;padding:0 8px;margin-right:6px;font-size:11.5px;font-weight:600;line-height:20px;">${t}</span>`;
  };

  // An ID such as SWR-APP-152 or D-134 never breaks at its hyphens.
  const keepIds = (t) => String(t).replace(/\b(?:(?:SWR|TC)-[A-Z]+-\d+|(?:BG|STK|SYS|WP|EP|D|ADR|PD)-\d+)\b/g, (m) => `<span style="white-space:nowrap;">${m}</span>`);

  function labelHtml(n) {
    if (n.kind === 'decision' || n.kind === 'start' || n.kind === 'connector') return keepIds(n.html ?? n.title);
    let s = '';
    if (n.title !== undefined) s += `<div style="font-size:${n.kind === 'subsystem' ? 17 : n.kind === 'note' || n.kind === 'gap' ? 13.5 : 15.5}px;font-weight:600;color:${C.text};line-height:1.3;">${keepIds(n.title)}</div>`;
    for (const p of n.text ?? []) s += `<div style="margin-top:5px;line-height:1.4;">${keepIds(p)}</div>`;
    if (n.items) s += `<div style="margin-top:4px;line-height:1.4;">${n.items.map((i) => `<div style="padding-left:13px;text-indent:-13px;margin-top:2px;">•&nbsp;${keepIds(i)}</div>`).join('')}</div>`;
    const showCode = n.code && (n.kind !== 'step' || n.code !== 'built');
    const pills = (showCode ? pill(n.code) : '') + (n.ux ? pill(n.ux) : '');
    const ids = (n.ids ?? '').split(', ').filter(Boolean).map((i) => `<span style="white-space:nowrap;">${i}</span>`).join(', ');
    if (pills || ids) s += `<div style="margin-top:9px;font-size:12px;line-height:20px;color:${C.faint};">${pills}${ids}</div>`;
    return s + (n.html ?? '');
  }

  const measurer = document.createElement('div');
  document.body.appendChild(measurer);
  function measureHtml(html, width, size = 14, weight = 'normal') {
    measurer.style.cssText = `position:absolute;left:-30000px;top:0;display:inline-block;font-family:'${FONT}';font-size:${size}px;font-weight:${weight};line-height:1.2;color:${C.muted};white-space:normal;overflow-wrap:normal;width:${width}px;`;
    measurer.innerHTML = html;
    return measurer.offsetHeight;
  }
  function measureWidth(html, size = 14, weight = 'normal') {
    measurer.style.cssText = `position:absolute;left:-30000px;top:0;display:inline-block;font-family:'${FONT}';font-size:${size}px;font-weight:${weight};line-height:1.2;white-space:nowrap;`;
    measurer.innerHTML = html;
    return measurer.offsetWidth;
  }

  const IMG = {}; // the pictures of the screens, loaded before the layout
  function measure(n) {
    if (n.kind === 'shot') return Math.round((n.w * IMG[n.src].naturalHeight) / IMG[n.src].naturalWidth);
    if (n.kind === 'start' || n.kind === 'connector') return Math.max(44, measureHtml(labelHtml(n), n.w - 34, 14, 'bold') + 22);
    if (n.kind === 'note' || n.kind === 'gap') return measureHtml(labelHtml(n), n.w - 16, 13) + 8;
    if (n.kind === 'decision') return 110;
    return measureHtml(labelHtml(n), n.w - PAD.l - PAD.r - 2) + PAD.t + PAD.b + 4;
  }

  const N = {};
  function place(nodes) {
    for (const n of nodes) {
      n.h = n.h ?? measure(n);
      if (n.cx !== undefined) n.x = (typeof n.cx === 'function' ? n.cx(N) : n.cx) - n.w / 2;
      if (n.rightOf !== undefined) n.x = N[n.rightOf].x + N[n.rightOf].w + (n.gapX ?? 60);
      if (typeof n.x === 'function') n.x = n.x(N);
      let y;
      if (typeof n.y === 'function') y = n.y(N);
      else if (n.y !== undefined) y = n.y;
      else if (n.below !== undefined) y = Math.max(...[].concat(n.below).map((id) => N[id].y + N[id].h)) + n.gap;
      else if (n.alignMid !== undefined) y = N[n.alignMid].y + N[n.alignMid].h / 2 - n.h / 2;
      else if (n.alignTop !== undefined) y = N[n.alignTop].y + (n.dy ?? 0);
      if (n.minY !== undefined) y = Math.max(y, n.minY(N));
      n.y = Math.round(y);
      n.x = Math.round(n.x);
      N[n.id] = n;
      // A place to tap on a picture is given as parts of the picture, and edges may start or end at it.
      for (const s of n.hot ?? []) N[s.id] = { x: Math.round(n.x + s.x * n.w), y: Math.round(n.y + s.y * n.h), w: Math.round(s.w * n.w), h: Math.round(s.h * n.h) };
    }
  }

  function anchor(n, side, at = 0.5) {
    if (side === 't') return { x: n.x + n.w * at, y: n.y };
    if (side === 'b') return { x: n.x + n.w * at, y: n.y + n.h };
    if (side === 'l') return { x: n.x, y: n.y + n.h * at };
    return { x: n.x + n.w, y: n.y + n.h * at };
  }
  const constraint = (side, at = 0.5) => ({ t: [at, 0], b: [at, 1], l: [0, at], r: [1, at] })[side];

  function route(e) {
    const B = anchor(N[e.to], e.ts, e.ta);
    // A straight edge leaves its source at the height of the target's anchor.
    if (e.straight) { const src = N[e.from]; e.fa = (e.fs === 'l' || e.fs === 'r') ? (B.y - src.y) / src.h : (B.x - src.x) / src.w; }
    const A = anchor(N[e.from], e.fs, e.fa);
    const pts = [A];
    let cur = A;
    for (const v of e.via ?? []) {
      const nx = typeof v.x === 'function' ? v.x(N) : v.x;
      const ny = typeof v.y === 'function' ? v.y(N) : v.y;
      cur = { x: Math.round(nx ?? cur.x), y: Math.round(ny ?? cur.y) };
      pts.push(cur);
    }
    if (Math.abs(cur.x - B.x) < 2) B.x = cur.x;
    if (Math.abs(cur.y - B.y) < 2) B.y = cur.y;
    if (cur.x !== B.x && cur.y !== B.y) pts.push(e.ts === 't' || e.ts === 'b' ? { x: B.x, y: cur.y } : { x: cur.x, y: B.y });
    pts.push(B);
    const clean = [];
    for (const p of pts) {
      const last = clean[clean.length - 1];
      if (last && last.x === p.x && last.y === p.y) continue;
      clean.push(p);
    }
    for (let i = clean.length - 2; i > 0; i--) {
      const a = clean[i - 1], b = clean[i], c = clean[i + 1];
      if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) clean.splice(i, 1);
    }
    return clean;
  }

  function pointAt(pts, seg, t) {
    const lens = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lens.push(l);
      total += l;
    }
    const s = Math.min(seg, lens.length - 1);
    let d = 0;
    for (let i = 0; i < s; i++) d += lens[i];
    d += lens[s] * t;
    const p = { x: pts[s].x + (pts[s + 1].x - pts[s].x) * t, y: pts[s].y + (pts[s + 1].y - pts[s].y) * t };
    return { rel: total === 0 ? 0 : (d / total) * 2 - 1, p };
  }

  const GROUPS = [];
  function bgAt(p) {
    for (const g of GROUPS) if (p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h) return C.group;
    return C.bg;
  }

  function edgeLabel(l, bg) {
    const t = l.text;
    switch (l.kind ?? 'cond') {
      case 'button':
        return { html: `<span style="display:inline-block;background:${C.accent};color:#ffffff;border-radius:11px;padding:1px 10px;font-weight:600;line-height:20px;white-space:nowrap;">${t}</span>`, style: 'labelBackgroundColor=none;' };
      case 'link':
        return { html: `<span style="color:${C.accent};font-weight:600;">${t}</span>`, style: `labelBackgroundColor=${bg};` };
      case 'green':
        return { html: `<span style="color:${C.green};font-weight:600;">${t}</span>`, style: `labelBackgroundColor=${bg};` };
      case 'problem':
        return { html: `<span style="color:#9b4a40;">${t}</span>`, style: `labelBackgroundColor=${bg};` };
      default:
        return { html: `<span style="color:${C.muted};font-style:italic;">${t}</span>`, style: `labelBackgroundColor=${bg};` };
    }
  }

  const cells = [];
  let nextId = 1;
  const id = () => `k${nextId++}`;

  function vertex(cid, value, style, x, y, w, h, link) {
    const geo = `<mxGeometry x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" as="geometry"/>`;
    if (link) cells.push(`<UserObject label="${esc(value)}" link="${esc(link)}" id="${cid}"><mxCell style="${style}" vertex="1" parent="1">${geo}</mxCell></UserObject>`);
    else cells.push(`<mxCell id="${cid}" value="${esc(value)}" style="${style}" vertex="1" parent="1">${geo}</mxCell>`);
  }

  // A screen of the app as a picture: its corners rounded on the colour behind it, a frame, and the places to tap.
  function shot(n) {
    const k = 2; // the picture keeps twice its size on the page, so that the screen stays sharp
    const r = Math.round(n.w * 0.08);
    const canvas = document.createElement('canvas');
    canvas.width = n.w * k;
    canvas.height = n.h * k;
    const g = canvas.getContext('2d');
    g.fillStyle = bgAt({ x: n.x + 1, y: n.y + 1 });
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.beginPath();
    g.roundRect(0, 0, canvas.width, canvas.height, r * k);
    g.clip();
    g.imageSmoothingQuality = 'high';
    g.drawImage(IMG[n.src], 0, 0, canvas.width, canvas.height);
    // A style value ends at a semicolon, so draw.io takes a data URI without ";base64".
    const data = canvas.toDataURL('image/webp', 0.82).replace(';base64,', ',');
    vertex(n.id, '', `shape=image;html=1;imageAspect=0;strokeColor=none;image=${data};`, n.x, n.y, n.w, n.h, n.link);
    vertex(id(), '', `rounded=1;absoluteArcSize=1;arcSize=${2 * r};html=1;fillColor=none;strokeColor=${C.stepLine};strokeWidth=1.5;`, n.x, n.y, n.w, n.h);
    for (const s of n.hot ?? []) vertex(s.id, '', HOT, N[s.id].x, N[s.id].y, N[s.id].w, N[s.id].h);
  }

  function legend(S, top) {
    const used = new Set(S.nodes.map((n) => n.kind));
    const L = {
      screen: 'A screen', subsystem: 'A subsystem, with its own chart', step: 'What the app or a server does',
      state: 'A message or a problem', ok: 'A success', decision: 'A choice', start: 'Where the flow starts or ends',
      connector: 'Another chart', external: 'A service outside Kortklar', note: 'A note', gap: 'A gap between the code and the UX specification',
      shot: 'A screen as the app shows it',
    };
    const items = [];
    for (const k of ['shot', 'screen', 'subsystem', 'step', 'state', 'ok', 'decision', 'start', 'connector', 'external', 'note', 'gap']) if (used.has(k)) items.push({ k, label: L[k] });
    if (S.nodes.some((n) => n.hot)) items.splice(used.has('shot') ? 1 : 0, 0, { hs: true, label: 'Where the learner taps' });
    const eused = new Set(S.edges.map((e) => e.style ?? 'main'));
    const EL = { main: 'The way', twoWay: 'There and back', back: 'Back', problem: 'A problem', green: 'Without an account', missing: 'A way not built yet', data: 'Data between parts' };
    for (const k of ['main', 'twoWay', 'back', 'problem', 'green', 'missing', 'data']) if (eused.has(k)) items.push({ e: k, label: EL[k] });
    if (S.edges.some((e) => e.label && e.label.kind === 'button')) items.push({ b: true, label: 'A button, with its Swedish text' });
    if (S.edges.some((e) => e.label && e.label.kind === 'link')) items.push({ l: true, label: 'A link, with its Swedish text' });
    let x = M, y = top;
    for (const it of items) {
      const tw = measureWidth(it.label, 13.5) + 8;
      const sw = it.b ? 78 : it.l ? 64 : it.hs ? 34 : it.k === 'note' || it.k === 'gap' || it.k === 'shot' ? 16 : 46;
      const w = sw + 10 + tw;
      if (x + w > PAGE - M) { x = M; y += 38; }
      if (it.k) {
        const n = { kind: it.k, code: 'built' };
        const sh = it.k === 'decision' || it.k === 'shot' ? 26 : it.k === 'note' || it.k === 'gap' ? 22 : 24;
        vertex(id(), '', KIND[it.k](n), x, y + (26 - sh) / 2, sw, sh);
      } else if (it.hs) {
        vertex(id(), '', HOT, x, y + 5, sw, 16);
      } else if (it.e) {
        cells.push(`<mxCell id="${id()}" value="" style="${EDGE}${ESTYLE[it.e]}endSize=6;startSize=6;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${x}" y="${y + 13}" as="sourcePoint"/><mxPoint x="${x + sw}" y="${y + 13}" as="targetPoint"/></mxGeometry></mxCell>`);
      } else if (it.b) {
        vertex(id(), edgeLabel({ text: 'Fortsätt', kind: 'button' }).html, `text;${base}align=center;verticalAlign=middle;fontSize=12.5;`, x, y, sw, 26);
      } else {
        vertex(id(), edgeLabel({ text: 'Tillbaka', kind: 'link' }, C.bg).html, `text;${base}align=center;verticalAlign=middle;fontSize=12.5;`, x, y, sw, 26);
      }
      vertex(id(), it.label, `text;${base}align=left;verticalAlign=middle;fontSize=13.5;`, x + sw + 10, y, tw + 4, 26);
      x += w + 28;
    }
    y += 44;
    // The status of each box: in the code and in the UX specification.
    const boxes = [...S.nodes, ...(S.groups ?? [])];
    const codeUsed = ['built', 'partly', 'missing', 'launch'].filter((k) => boxes.some((n) => n.code === k && (n.kind !== 'step' || k !== 'built')));
    const uxUsed = ['designed', 'described', 'none'].filter((k) => boxes.some((n) => n.ux === k));
    const EXPLAIN = {
      built: 'in the app today', partly: 'in the app, without all that the UX specification asks', missing: 'not in the app yet',
      launch: 'for the launch, after the pilot', designed: 'drawn and approved in docs/06-ux/mockups',
      described: 'described in the UX specification, not drawn yet', none: 'not in the UX specification',
    };
    for (const group of [codeUsed, uxUsed]) {
      if (group.length === 0) continue;
      x = M;
      for (const k of group) {
        const html = `${pill(k)}<span style="font-size:13.5px;color:${C.muted};">${EXPLAIN[k]}</span>`;
        const tw = measureWidth(html, 13.5) + 8;
        if (x + tw > PAGE - M) { x = M; y += 32; }
        vertex(id(), html, `text;${base}align=left;verticalAlign=middle;fontSize=13.5;`, x, y, tw + 4, 26);
        x += tw + 30;
      }
      y += 34;
    }
    return y;
  }

  function build() {
    const S = SPEC;
    cells.push('');
    vertex(id(), S.title, `text;${base}align=left;verticalAlign=top;fontSize=28;fontStyle=1;fontColor=${C.text};`, M, 44, PAGE - 2 * M, 40);
    const sh = measureHtml(S.subtitle, 1180, 15) + 8;
    vertex(id(), S.subtitle, `text;${base}align=left;verticalAlign=top;fontSize=15;`, M, 92, 1180, sh);
    const top = 92 + sh + 56;
    for (const n of S.nodes) if (typeof n.y === 'number') n.y += top;
    place(S.nodes);
    for (const g of S.groups ?? []) {
      const gx = typeof g.x === 'function' ? g.x(N) : g.x;
      const gx2 = typeof g.x2 === 'function' ? g.x2(N) : g.x2;
      const gt = g.top(N), gb = g.bottom(N);
      GROUPS.push({ x: gx, y: gt, w: gx2 - gx, h: gb - gt });
      if (g.id) N[g.id] = { x: gx, y: gt, w: gx2 - gx, h: gb - gt };
      // A group with a title is labelled like a screen, with its status and IDs.
      const titled = g.title !== undefined;
      const label = titled ? labelHtml({ kind: 'screen', title: g.title, text: g.text, code: g.code, ux: g.ux, ids: g.ids }) : g.label;
      vertex(g.id ?? id(), label, `${base}rounded=1;absoluteArcSize=1;arcSize=36;fillColor=${C.group};strokeColor=none;align=left;verticalAlign=top;spacingLeft=20;spacingRight=20;spacingTop=${titled ? 16 : 12};fontStyle=${titled ? 0 : 1};fontSize=13.5;fontColor=${C.muted};`, gx, gt, gx2 - gx, gb - gt);
    }
    // An edge from or to a place to tap is drawn over the pictures, so that it visibly starts at the place.
    const hot = new Set(S.nodes.flatMap((n) => (n.hot ?? []).map((s) => s.id)));
    const over = [];
    for (const e of S.edges) {
      const pts = route(e);
      const [ex, ey] = constraint(e.fs, e.fa);
      const [nx, ny] = constraint(e.ts, e.ta);
      let value = '', lstyle = '', rel = 0;
      if (e.label) {
        const at = pointAt(pts, e.label.seg ?? 0, e.label.t ?? 0.5);
        rel = at.rel;
        const lab = edgeLabel(e.label, bgAt(at.p));
        value = lab.html;
        lstyle = lab.style;
      }
      const style = `${EDGE}${ESTYLE[e.style ?? 'main']}${lstyle}exitX=${ex};exitY=${ey};exitDx=0;exitDy=0;entryX=${nx};entryY=${ny};entryDx=0;entryDy=0;`;
      const inner = pts.slice(1, -1).map((p) => `<mxPoint x="${Math.round(p.x)}" y="${Math.round(p.y)}"/>`).join('');
      const cell = `<mxCell id="${id()}" value="${esc(value)}" style="${style}" edge="1" parent="1" source="${e.from}" target="${e.to}"><mxGeometry x="${rel.toFixed(3)}" relative="1" as="geometry">${inner ? `<Array as="points">${inner}</Array>` : ''}<mxPoint as="offset"/></mxGeometry></mxCell>`;
      (hot.has(e.from) || hot.has(e.to) ? over : cells).push(cell);
    }
    for (const n of S.nodes) {
      if (n.kind === 'shot') shot(n);
      else vertex(n.id, labelHtml(n), KIND[n.kind](n), n.x, n.y, n.w, n.h, n.link);
    }
    cells.push(...over);
    const bottom = Math.max(...S.nodes.map((n) => n.y + n.h), ...GROUPS.map((g) => g.y + g.h));
    vertex(id(), '', 'line;strokeColor=#e2dacd;strokeWidth=1;html=1;', M, bottom + 56, PAGE - 2 * M, 2);
    const end = legend(S, bottom + 84) + 30;
    cells[0] = `<mxCell id="page" value="" style="rounded=0;fillColor=none;strokeColor=none;html=1;" vertex="1" parent="1"><mxGeometry x="0" y="0" width="${PAGE}" height="${end}" as="geometry"/></mxCell>`;
    const xml = `<mxfile host="Kortklar" type="device"><diagram id="${S.id}" name="${esc(S.name)}"><mxGraphModel grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="${PAGE}" pageHeight="${end}" background="${C.bg}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram></mxfile>`;
    document.body.dataset.xml = btoa(unescape(encodeURIComponent(xml)));
    document.body.dataset.done = 'yes';
  }

  // The pictures load first, as the layout needs their sizes. A missing picture stops the chart.
  const pictures = SPEC.nodes.filter((n) => n.kind === 'shot').map((n) => new Promise((done) => {
    const img = new Image();
    img.onload = () => { IMG[n.src] = img; done(); };
    img.onerror = () => { document.body.dataset.error = `No picture at ${n.src}`; };
    img.src = n.src;
  }));
  Promise.all([document.fonts.load(`14px '${FONT}'`), document.fonts.load(`600 14px '${FONT}'`), ...pictures]).then(build);
})();
