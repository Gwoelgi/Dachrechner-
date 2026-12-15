/* Dachrechner – Zeichnungen. Eine Zeichnung sammelt Elemente in Papier-mm
   und gibt sie als SVG (Bildschirm) oder direkt in jsPDF (Plan) aus. */
(function (root) {
'use strict';
const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

const STIL = {
  sparren: { fill: '#ead7ae', stroke: '#151515', w: 0.25 },
  pfette: { fill: '#d8b47e', stroke: '#151515', w: 0.25 },
  firstpfette: { fill: '#d8b47e', stroke: '#151515', w: 0.25 },
  steher: { fill: '#c39457', stroke: '#151515', w: 0.25 },
  schwelle: { fill: '#a97b47', stroke: '#151515', w: 0.25 },
  grat: { fill: '#dcb069', stroke: '#151515', w: 0.3 },
  bestand: { fill: '#d4d4d0', stroke: '#555', w: 0.25, dash: [1.2, 0.8] },
  wand: { fill: '#e2e0da', stroke: '#555', w: 0.25, hatch: true },
  beton: { fill: '#c9c9c4', stroke: '#555', w: 0.2 },
  dach: { fill: '#f6efe1', stroke: '#8a7a5c', w: 0.2 },
  boden: { fill: 'none', stroke: '#151515', w: 0.5 },
  achse: { fill: 'none', stroke: '#c8231b', w: 0.2, dash: [3, 1, 0.6, 1] },
  bauteil: { fill: '#ead7ae', stroke: '#151515', w: 0.3 },
  zapfen: { fill: '#f3c400', stroke: '#151515', w: 0.2 },
  loch: { fill: 'none', stroke: '#c8231b', w: 0.25, dash: [1, 0.6] },
  mass: { fill: 'none', stroke: '#3a3a36', w: 0.15 }
};

class Zeichnung {
  constructor(w, h) { this.w = w; this.h = h; this.ops = []; this.s = 1; this.ox = 0; this.oy = 0; }
  // Weltbereich in Papierbereich einpassen (y nach oben)
  einpassen(b, x, y, w, h, maxS) {
    const bw = b[2] - b[0] || 1, bh = b[3] - b[1] || 1;
    this.s = Math.min(w / bw, h / bh, maxS || 1e9);
    this.ox = x + (w - bw * this.s) / 2 - b[0] * this.s;
    this.oy = y + (h - bh * this.s) / 2 + b[3] * this.s;
    return this.s;
  }
  P(p) { return [this.ox + p[0] * this.s, this.oy - p[1] * this.s]; }
  poly(pts, st, close = true) { this.ops.push({ t: 'p', pts: pts.map(q => this.P(q)), st: typeof st === 'string' ? STIL[st] : st, close }); }
  polyMM(pts, st, close = true) { this.ops.push({ t: 'p', pts, st: typeof st === 'string' ? STIL[st] : st, close }); }
  text(x, y, s, o = {}) { this.ops.push({ t: 'x', x, y, s: String(s), size: o.size || 2.6, anchor: o.anchor || 'start', rot: o.rot || 0, bold: !!o.bold, color: o.color || '#151515' }); }
  textW(p, s, o) { const [x, y] = this.P(p); this.text(x, y, s, o); }
  // Bemaßung zwischen zwei Weltpunkten; off in mm
  mass(a, b, off, label, senk) {
    const A = this.P(a), B = this.P(b), st = STIL.mass;
    if (!senk) {
      const y = A[1] - off;
      this.polyMM([[A[0], A[1]], [A[0], y - 1]], st, false); this.polyMM([[B[0], B[1]], [B[0], y - 1]], st, false);
      this.polyMM([[A[0], y], [B[0], y]], st, false);
      [A[0], B[0]].forEach(x => this.polyMM([[x - 0.8, y + 0.8], [x + 0.8, y - 0.8]], { ...st, w: 0.3 }, false));
      this.text((A[0] + B[0]) / 2, y - 0.8, label, { anchor: 'middle', size: 2.4 });
    } else {
      const x = A[0] + off;
      this.polyMM([[A[0], A[1]], [x - 1, A[1]]], st, false); this.polyMM([[B[0], B[1]], [x - 1, B[1]]], st, false);
      this.polyMM([[x, A[1]], [x, B[1]]], st, false);
      [A[1], B[1]].forEach(y => this.polyMM([[x - 0.8, y + 0.8], [x + 0.8, y - 0.8]], { ...st, w: 0.3 }, false));
      this.text(x - 0.8, (A[1] + B[1]) / 2, label, { anchor: 'middle', size: 2.4, rot: 90 });
    }
  }
  svg(extraClass) {
    const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" class="${extraClass || ''}" font-family="Helvetica, Arial, sans-serif">`;
    out += `<defs><pattern id="sr" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="2" stroke="#8d8b84" stroke-width="0.25"/></pattern></defs>`;
    for (const o of this.ops) {
      if (o.t === 'p') {
        const d = o.pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('') + (o.close ? 'Z' : '');
        const st = o.st || {};
        const fill = o.close ? (st.hatch ? 'url(#sr)' : st.fill || 'none') : 'none';
        out += `<path d="${d}" fill="${fill}" stroke="${st.stroke || '#151515'}" stroke-width="${st.w || 0.2}"${st.dash ? ` stroke-dasharray="${st.dash.join(' ')}"` : ''} stroke-linejoin="round"/>`;
      } else {
        const anc = o.anchor === 'middle' ? 'middle' : o.anchor === 'end' ? 'end' : 'start';
        const tr = o.rot ? ` transform="rotate(${-o.rot} ${o.x.toFixed(2)} ${o.y.toFixed(2)})"` : '';
        out += `<text x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" font-size="${o.size}" text-anchor="${anc}" fill="${o.color}"${o.bold ? ' font-weight="700"' : ''}${tr}>${e(o.s)}</text>`;
      }
    }
    return out + '</svg>';
  }
  pdf(doc, dx = 0, dy = 0) {
    const hex = h => { if (!h || h[0] !== '#') return [21, 21, 21]; if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
    for (const o of this.ops) {
      if (o.t === 'p') {
        const st = o.st || {};
        const pts = o.pts.map(p => [p[0] + dx, p[1] + dy]);
        doc.setLineWidth(st.w || 0.2); doc.setDrawColor(...hex(st.stroke || '#151515'));
        if (doc.setLineDashPattern) doc.setLineDashPattern(st.dash || [], 0);
        const fill = o.close && st.fill && st.fill !== 'none' && !st.hatch;
        if (st.hatch && o.close) doc.setFillColor(226, 224, 218);
        else if (fill) doc.setFillColor(...hex(st.fill));
        const segs = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
        doc.lines(segs, pts[0][0], pts[0][1], [1, 1], o.close ? (fill || st.hatch ? 'FD' : 'S') : 'S', !!o.close);
        if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      } else {
        doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size * 2.835); doc.setTextColor(...hex(o.color));
        const opt = {};
        if (o.rot) opt.angle = o.rot;
        if (o.anchor !== 'start' && !o.rot) opt.align = o.anchor === 'middle' ? 'center' : 'right';
        let x = o.x + dx, y = o.y + dy;
        if (o.rot && o.anchor === 'middle') y += doc.getTextWidth(o.s) / 2;
        doc.text(o.s, x, y, opt);
      }
    }
    doc.setTextColor(21, 21, 21);
  }
}

function grenzen(items, extra) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  items.forEach(it => it.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
  const m = extra || 0;
  return [x0 - m, y0 - m, x1 + m, y1 + m];
}

function zeichneItems(Z, items) {
  const ord = ['boden', 'dach', 'wand', 'beton', 'holz', 'achse'];
  items.slice().sort((a, b) => ord.indexOf(a.k) - ord.indexOf(b.k)).forEach(it => {
    const st = it.k === 'holz' ? (it.cls || 'sparren') : it.k;
    Z.poly(it.pts, st, !(it.k === 'boden' || it.k === 'achse'));
  });
}

function zeichneMasse(Z, dims) {
  dims.forEach(d => {
    if (d.k === 'hoehe') Z.mass([d.y, d.z0], [d.y, d.z1], 0, d.t, true);
    else if (d.k === 'label') Z.textW(d.at, d.t, { size: 2.3, color: '#3a3a36' });
    else if (d.k === 'winkel') Z.textW(d.at, d.t, { size: 2.8, bold: true });
    else if (d.k === 'kette') { for (let i = 1; i < d.xs.length; i++) Z.mass([d.xs[i - 1], d.y], [d.xs[i], d.y], 7, f1(d.xs[i] - d.xs[i - 1])); }
    else Z.mass(d.a, d.b, Math.sign(d.off || -1) * (6 + Math.abs(d.off || 0) / 10), d.t, d.v);
  });
}

/* Ansicht in einen Bereich zeichnen: art = 'sec' | 'plan' | 'front' */
function ansicht(M, art, w, h, titel) {
  const Z = new Zeichnung(w, h);
  const items = M[art] || [];
  if (!items.length) return Z;
  const b = grenzen(items);
  const pad = Math.max(b[2] - b[0], b[3] - b[1]) * 0.04;
  Z.einpassen([b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], 14, titel ? 9 : 4, w - 28, h - (titel ? 23 : 18));
  if (titel) Z.text(2, 5, titel, { size: 3.4, bold: true });
  zeichneItems(Z, items);
  zeichneMasse(Z, (M.dims && M.dims[art]) || []);
  Z.text(w - 2, h - 2, 'M ca. 1:' + Math.round(10 / Z.s), { size: 2.2, anchor: 'end', color: '#6b6b66' });
  return Z;
}

/* Bauteilplan: Umriss in eigenen Koordinaten (u längs, v hoch), Marken ab 0 */
function bauteil(part, w, h) {
  const Z = new Zeichnung(w, h);
  const f = part.form || {};
  let outline = f.outline;
  if (f.typ === 'steher') {
    const L = part.len, hh = part.h, zu = f.zu, zo = f.zo, v0 = (hh - f.zd) / 2, v1 = (hh + f.zd) / 2;
    outline = zu ? [[0, v0], [zu, v0], [zu, 0]] : [[0, 0]];
    outline = outline.concat([[L - zo, 0], [L - zo, v0], [L, v0], [L, v1], [L - zo, v1], [L - zo, hh]]);
    outline = outline.concat(zu ? [[zu, hh], [zu, v1], [0, v1]] : [[0, hh]]);
  }
  if (!outline) outline = [[0, 0], [part.len, 0], [part.len, part.h], [0, part.h]];
  const us = outline.map(p => p[0]), vs = outline.map(p => p[1]);
  const u0 = Math.min(0, ...us), u1 = Math.max(...us, part.sparren ? part.uk : part.len), H = Math.max(...vs, part.h);
  const L = u1 - u0, oben = part.kette === 'oben';
  // Höhe überhöht darstellen, damit schlanke Hölzer lesbar bleiben
  const top = oben ? 15 : 9, bot = oben ? 9 : 15, availH = h - top - bot;
  const sx = (w - 16) / L, sy = Math.min(availH / H, Math.max(sx * 1.6, sx));
  const P = ([u, v]) => [8 + (u - u0) * sx, top + availH / 2 + (H / 2 - v) * sy];
  Z.polyMM(outline.map(P), 'bauteil');
  (f.tenons || []).forEach(t => Z.polyMM(t.map(P), 'zapfen'));
  if (f.typ === 'steher') {
    if (f.zu) Z.polyMM([[0, (part.h - f.zd) / 2], [f.zu, (part.h - f.zd) / 2], [f.zu, (part.h + f.zd) / 2], [0, (part.h + f.zd) / 2]].map(P), 'zapfen');
    Z.polyMM([[part.len - f.zo, (part.h - f.zd) / 2], [part.len, (part.h - f.zd) / 2], [part.len, (part.h + f.zd) / 2], [part.len - f.zo, (part.h + f.zd) / 2]].map(P), 'zapfen');
  }
  // Marken
  const marks = (part.marks || []).filter(m => m.bis >= m.von);
  marks.forEach(m => {
    if (/Zapfenloch|Riegel/.test(m.t)) {
      const v0 = /Riegel/.test(m.t) ? part.h * 0.08 : part.h * 0.33, v1 = /Riegel/.test(m.t) ? part.h * 0.92 : part.h * 0.67;
      Z.polyMM([[m.von, v0], [m.bis, v0], [m.bis, v1], [m.von, v1]].map(P), /Riegel/.test(m.t) ? { fill: 'none', stroke: '#2b6cff', w: 0.25, dash: [1, 0.6] } : 'loch');
    }
    if (/^Sparren \d/.test(m.t)) Z.polyMM([[m.von, part.h], [m.bis, part.h], [m.bis, part.h * 0.82], [m.von, part.h * 0.82]].map(P), { fill: '#f3c400', stroke: '#151515', w: 0.15 });
  });
  // Winkel an Kerven und Lotschnitten (aus der echten Geometrie, unverzerrt gerechnet)
  if (f.typ === 'sparren' && outline.length > 3) {
    const g = r => r * 180 / Math.PI, wst = { size: 2.2, bold: true, color: '#c8231b', anchor: 'middle' };
    const n = outline.length, hh = part.h;
    for (let i = 1; i < n - 1; i++) {
      const [pu, pv] = outline[i - 1], [cu, cv] = outline[i], [nu, nv] = outline[i + 1];
      if (cv > 0.05 && cv < hh - 0.05 && Math.abs(pv) < 0.05 && Math.abs(nv) < 0.05) {
        [[pu, cu], [nu, cu]].forEach(([bu]) => {
          const w = g(Math.atan2(cv, Math.abs(cu - bu))), dir = Math.sign(bu - cu) || 1;
          const q = P([cu, cv]); Z.text(q[0] + dir * 4.2, q[1] - 2.6, f1(w) + '°', wst);
        });
      }
    }
    // Lotschnitte: Kanten von v=0 nach v=h
    for (let i = 0; i < n; i++) {
      const A = outline[i], B = outline[(i + 1) % n];
      const lo = Math.abs(A[1]) < 0.05 && Math.abs(B[1] - hh) < 0.05 ? [A, B] : Math.abs(B[1]) < 0.05 && Math.abs(A[1] - hh) < 0.05 ? [B, A] : null;
      if (!lo || Math.abs(lo[0][0] - lo[1][0]) < 0.05) continue;
      const w = g(Math.atan2(hh, Math.abs(lo[1][0] - lo[0][0]))), dir = Math.sign(lo[1][0] - lo[0][0]);
      const q = P([lo[0][0] + (lo[1][0] - lo[0][0]) * 0.3, hh * 0.3]); Z.text(q[0] + dir * 4.5, q[1], f1(w) + '°', wst);
    }
  }
  // Maßkette ab 0 an der gewählten Kante
  const ende = part.sparren ? part.uk : part.len;
  const pos = [...new Set([0, ende].concat(...marks.map(m => [m.von, m.bis])).map(v => Math.round(v * 10) / 10))].filter(v => v >= -0.01 && v <= ende + 0.01).sort((a, b) => a - b);
  const kv = oben ? H : 0, yb = P([0, kv])[1] + (oben ? -3 : 3);
  Z.polyMM([[P([0, kv])[0], yb], [P([ende, kv])[0], yb]], 'mass', false);
  let lastX = -99;
  pos.forEach(u => {
    const x = P([u, kv])[0];
    Z.polyMM([[x, yb - 1.2], [x, yb + 1.2]], { ...STIL.mass, w: 0.25 }, false);
    if (x - lastX > 2.6 || u === pos[pos.length - 1]) { Z.text(x + 0.9, yb + (oben ? -1.8 : 1.8), f1(u), { size: 2.1, rot: 90, anchor: oben ? 'start' : 'end' }); lastX = x; }
  });
  if (part.sparren) Z.text(P([0, kv])[0], yb + (oben ? -1.8 : 1.8), '0', { size: 2.1, anchor: 'end', color: '#c8231b' });
  Z.text(8, 5, `${part.name}  ·  ${part.stk} Stk  ·  ${part.b}/${part.h}  ·  Länge ${f1(part.len)} cm`, { size: 3, bold: true });
  return Z;
}

/* ---------- Verbindungsdetails mit Bemaßung ---------- */
function rahmen(Z, pts, w, h, titel) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const px = (x1 - x0) * 0.08, py = (y1 - y0) * 0.08;
  Z.einpassen([x0 - px, y0 - py, x1 + px, y1 + py], 16, 11, w - 30, h - 22);
  Z.text(3, 6, titel, { size: 3.2, bold: true });
}
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const LOCH = { fill: 'none', stroke: '#c8231b', w: 0.3, dash: [1.2, 0.7] };
const TEIL2 = { fill: '#c9a46c', stroke: '#151515', w: 0.25 };

function details(M, W = 130, H = 88) {
  const G = M.geo, p = M.p; if (!G) return [];
  const out = [], al = G.al, tn = Math.tan(al), cs = Math.cos(al), S = G.S;
  const deg = r => r * 180 / Math.PI;

  // 1) Kerven
  const sups = (G.sups || []).filter(s => s.seite !== 'R' && s.t > 0);
  sups.forEach(s => {
    const Z = new Zeichnung(W, H), t = s.t, b = s.b, hP = s.h, sE = t / tn, first = !!s.first, aD = deg(al);
    // Sparren liegend (UK unten) wie beim Anreißen, Kerve vergrößert
    const vc = t * cs, a1 = vc * tn, a2 = vc / tn, kUK = a1 + a2;   // Lotfläche-Fuß -> Ecke -> Sitzfläche-Ende
    const e = Math.max(kUK * 1.0, 4), hv = Math.min(S.h, Math.max(vc * 1.9, 5)), x0 = -e, x1 = kUK + e;
    const band = [[x0, 0], [0, 0], [a1, vc], [kUK, 0], [x1, 0], [x1, hv], [x0, hv]];
    rahmen(Z, band, W, H, 'Kerve ' + s.name.replace(/ links$/, '') + ' – am Sparren (liegend, UK unten)');
    Z.poly(band, 'sparren');
    // abgebundener Teil gestrichelt
    Z.poly([[0, 0], [a1, vc], [kUK, 0]], { fill: 'none', stroke: '#c8231b', w: 0.7 }, false);
    Z.poly([[0, 0], [kUK, 0]], { fill: 'none', stroke: '#c8231b', w: 0.25, dash: [1, 0.6] }, false);
    const brk = (xx) => { const zz = []; for (let q = 0; q <= 8; q++) zz.push([xx + (q % 2 ? 1 : -1) * hv * 0.04, hv * q / 8]); Z.poly(zz, { fill: 'none', stroke: '#151515', w: 0.3 }, false); };
    brk(x0); brk(x1);
    Z.textW([x0 + e * 0.12, hv * 0.72], `Sparren ${S.b}/${S.h}` + (hv < S.h ? ' (Höhe gekürzt)' : ''), { size: 2.1, color: '#6b6b66' });
    Z.textW([x0 + e * 0.12, 1 / Z.s], 'UK', { size: 2.1, color: '#6b6b66' });
    Z.textW([x0, -3.5 / Z.s], 'Fußseite', { size: 2.1, color: '#6b6b66' });
    Z.textW([x1, -3.5 / Z.s], 'Kopfseite', { size: 2.1, color: '#6b6b66', anchor: 'end' });
    const bogen = (c, r, d0, d1, lab, lr) => {
      const pp = []; for (let q = 0; q <= 16; q++) { const d = (d0 + (d1 - d0) * q / 16) * Math.PI / 180; pp.push([c[0] + r * Math.cos(d), c[1] + r * Math.sin(d)]); }
      Z.poly(pp, { fill: 'none', stroke: '#c8231b', w: 0.3 }, false);
      const dm = ((d0 + d1) / 2) * Math.PI / 180, R2 = r * (lr || 1.5);
      if (lab) Z.textW([c[0] + R2 * Math.cos(dm), c[1] + R2 * Math.sin(dm) - vc * 0.06], lab, { size: 2.6, bold: true, color: '#c8231b', anchor: 'middle' });
    };
    const rr = Math.min(a1, a2, vc) * 0.6;
    const eng1 = a1 < kUK * 0.3 || 90 - aD < 25, eng2 = a2 < kUK * 0.3 || aD < 25, rb = Math.max(rr, kUK * 0.12), wst = { size: 2.6, bold: true, color: '#c8231b' };
    bogen([0, 0], eng1 ? Math.min(rb, vc * 0.5) : rb, 0, 90 - aD, eng1 ? '' : f1(90 - aD) + '°', 1.9);
    bogen([kUK, 0], eng2 ? Math.min(rb, vc * 0.5) : rb, 180 - aD, 180, eng2 ? '' : f1(aD) + '°', 1.9);
    if (eng1) Z.textW([-1.2 / Z.s, vc * 0.12], f1(90 - aD) + '°', { ...wst, anchor: 'end' });
    if (eng2) Z.textW([kUK + 1.2 / Z.s, vc * 0.12], f1(aD) + '°', wst);
    // rechter Winkel an der Ecke
    const qd = vc * 0.16, u1 = [Math.sin(al), -Math.cos(al)], u2 = [Math.cos(al), Math.sin(al)]; // Richtung Lotfläche (runter) / Sitzfläche (runter)
    const E = [a1, vc], dl = [-a1, -vc].map(v => v / Math.hypot(a1, vc)), ds = [a2, -vc].map(v => v / Math.hypot(a2, vc));
    Z.poly([[E[0] + dl[0] * qd, E[1] + dl[1] * qd], [E[0] + (dl[0] + ds[0]) * qd, E[1] + (dl[1] + ds[1]) * qd], [E[0] + ds[0] * qd, E[1] + ds[1] * qd]], { fill: 'none', stroke: '#c8231b', w: 0.25 }, false);
    Z.textW([a1, vc + vc * 0.18], '90°', { size: 2.2, color: '#c8231b', anchor: 'middle' });
    // Flächen beschriften
    Z.textW([a1 * 0.5 - 2.2 / Z.s, vc * (eng1 ? 0.8 : 0.55)], 'Lot ' + f1(t), { size: 2.2, anchor: 'end' });
    Z.textW([a1 + a2 * 0.5 + 1.5 / Z.s, vc * (eng2 ? 0.8 : 0.55)], 'Sitz ' + f1(sE), { size: 2.2 });
    // Maße an der UK
    Z.mass([0, 0], [kUK, 0], -9.5, 'an der UK ' + f1(kUK));
    Z.mass([0, 0], [a1, 0], -4.5, f1(a1));
    Z.mass([a1, 0], [kUK, 0], -4.5, f1(a2));
    Z.mass([a1, 0], [a1, vc], -2, f1(vc), true);
    const sp = (M.parts || []).find(q2 => q2.sparren && !/Grat|Schifter/.test(q2.name) && q2.marks.some(m => m.t === 'Kerve ' + s.name));
    const mk = sp && sp.marks.find(m => m.t === 'Kerve ' + s.name);
    const lage = mk ? `Am Sparren (UK ab Fuß): von ${f1(mk.von)} bis ${f1(mk.bis)}, Ecke bei ${f1(mk.ecke)}` : '';
    if (mk) { const st = { size: 2.1, color: '#2b6cff', anchor: 'middle', bold: true }; Z.textW([0, hv + 2 / Z.s], 'ab Fuß ' + f1(mk.von), st); Z.textW([kUK, hv + 2 / Z.s], f1(mk.bis), st); Z.textW([a1, hv + (Math.min(a1, a2) * Z.s < 14 ? 5.2 : 2) / Z.s], 'Ecke ' + f1(mk.ecke), { ...st, color: '#6b6b66' }); [0, a1, kUK].forEach(u => Z.poly([[u, hv], [u, hv + 0.8 / Z.s]], { fill: 'none', stroke: '#2b6cff', w: 0.3 }, false)); }
    out.push({ titel: 'Kerve ' + s.name.replace(/ links$/, ''), Z, info: [
      `Tiefe lotrecht ${f1(t)} cm, rechtwinklig zur UK ${f1(t * cs)} cm · Sparren ${S.b}/${S.h}, Pfette ${b}/${hP}`,
      `Lotfläche ${f1(t)} lang, ${f1(90 - aD)}° zur Sparren-UK (Schmiege ${f1(aD)}° aus dem Winkel) – liegt an der Pfettenkante`,
      `Sitzfläche ${f1(sE)} lang (waagrecht), ${f1(aD)}° zur Sparren-UK · Lot- zu Sitzfläche 90°`,
      `Kerve an der UK ${f1(kUK)} lang` + (lage ? ' · ' + lage : '')] });
  });

  // 2) Zapfen und Zapfenloch
  if (G.zap && G.reihen && G.reihen.length) {
    const Z = new Zeichnung(W, H), { z, zd, zb, sx, sy } = G.zap, P = p.holz.pfette;
    const dx = Math.max(sx, P.b) * 1.6 + 22, hs = 32;
    const L = [...R(-sx / 2, -hs, sx / 2, 0), ...R(-sx * 1.2, 0, sx * 1.2, P.h), ...R(dx - sy / 2, -hs, dx + sy / 2, 0), ...R(dx - P.b / 2, 0, dx + P.b / 2, P.h)];
    rahmen(Z, L, W, H, 'Zapfen und Zapfenloch');
    // Ansicht längs
    Z.poly(R(-sx * 1.2, 0, sx * 1.2, P.h), 'pfette');
    Z.poly(R(-zb / 2, 0, zb / 2, z + 1), LOCH);
    Z.poly(R(-sx / 2, -hs, sx / 2, 0), 'steher');
    Z.poly(R(-zb / 2, 0, zb / 2, z), 'zapfen');
    Z.mass([-zb / 2, -hs], [zb / 2, -hs], 6, f1(zb));
    Z.mass([-sx / 2, -hs], [sx / 2, -hs], 12, f1(sx));
    Z.mass([sx * 1.2, 0], [sx * 1.2, z], 4, f1(z), true);
    Z.textW([-sx * 1.2, P.h + 3], 'längs', { size: 2.4, color: '#555' });
    // Ansicht quer
    Z.poly(R(dx - P.b / 2, 0, dx + P.b / 2, P.h), 'pfette');
    Z.poly(R(dx - zd / 2, 0, dx + zd / 2, z + 1), LOCH);
    Z.poly(R(dx - sy / 2, -hs, dx + sy / 2, 0), 'steher');
    Z.poly(R(dx - zd / 2, 0, dx + zd / 2, z), 'zapfen');
    Z.mass([dx - zd / 2, -hs], [dx + zd / 2, -hs], 6, f1(zd));
    Z.mass([dx - P.b / 2, P.h], [dx + P.b / 2, P.h], -5, f1(P.b));
    Z.mass([dx + P.b / 2, 0], [dx + P.b / 2, z + 1], 4, f1(z + 1), true);
    Z.textW([dx - P.b / 2, P.h + 3], 'quer', { size: 2.4, color: '#555' });
    out.push({ titel: 'Zapfen und Zapfenloch', Z, info: [`Zapfen ${zd} dick, ${zb} breit, ${z} lang (Brüstung je 1 cm)`, `Zapfenloch ${zd} breit, ${zb} lang, ${z + 1} tief (1 cm Luft)`, p.opt.schwelle ? 'Fuß gleich in die Schwelle gezapft' : `Fuß ohne Zapfen auf Pfostenträger (${f1(p.opt.fuss)} cm)`] });
  }

  // 3) Blattstoß
  const stoss = (M.parts || []).find(q => q.marks.some(m => /Stoß/.test(m.info || '')));
  if (stoss) {
    const Z = new Zeichnung(W, H), lb = p.opt.blatt, h = stoss.h, L = lb / 2 + 45, sx = G.zap ? G.zap.sx : 12;
    const A = [[-L, 0], [lb / 2, 0], [lb / 2, h / 2], [-lb / 2, h / 2], [-lb / 2, h], [-L, h]];
    const B = [[-lb / 2, h / 2], [lb / 2, h / 2], [lb / 2, 0], [L, 0], [L, h], [-lb / 2, h]];
    rahmen(Z, A.concat(B, R(-sx / 2, -30, sx / 2, 0)), W, H, 'Blattstoß über dem Steher');
    Z.poly(R(-sx / 2, -30, sx / 2, 0), 'steher');
    Z.poly(A, 'pfette'); Z.poly(B, TEIL2);
    Z.mass([-lb / 2, h], [lb / 2, h], -6, f1(lb));
    Z.mass([L, h / 2], [L, h], 5, f1(h / 2), true);
    Z.textW([-L + 3, h / 2], 'Teil 1', { size: 2.4 }); Z.textW([L - 14, h / 2], 'Teil 2', { size: 2.4 });
    out.push({ titel: 'Blattstoß', Z, info: [`Gerades Blatt ${f1(lb)} lang, je halbe Höhe (${f1(h / 2)}) ausblatten`, 'Teil 1: obere Hälfte weg, Teil 2: untere Hälfte weg', 'Stoß mittig über dem Steher, Zapfen geht durch beide Teile'] });
  }
  // Eckblatt
  const eck = (M.parts || []).find(q => q.marks.some(m => /Eckblatt/.test(m.info || '')));
  if (eck) {
    const Z = new Zeichnung(W, H), b = eck.b, h = eck.h, L = b * 3.2;
    const dx = L + 30;
    const pts = R(0, 0, L, b).concat(R(0, 0, b, L), R(dx, 0, dx + L, h), R(dx, h, dx + b, h));
    rahmen(Z, pts, W, H, 'Eckblatt (Ecke)');
    Z.poly(R(0, 0, b, L), TEIL2); Z.poly(R(0, 0, L, b), 'pfette');
    Z.poly(R(0, 0, b, b), { fill: 'none', stroke: '#c8231b', w: 0.4, dash: [1, 0.6] });
    Z.mass([0, 0], [b, 0], 6, f1(b)); Z.mass([L, 0], [L, b], 4, f1(b), true);
    Z.textW([L * 0.45, b + 2], 'Grundriss', { size: 2.4, color: '#555' });
    Z.poly([[dx + b, 0], [dx + L, 0], [dx + L, h], [dx, h], [dx, h / 2], [dx + b, h / 2]], 'pfette');
    Z.poly(R(dx, 0, dx + b, h / 2), TEIL2);
    Z.mass([dx + L, 0], [dx + L, h / 2], 4, f1(h / 2), true);
    Z.textW([dx, h + 3], 'Ansicht', { size: 2.4, color: '#555' });
    out.push({ titel: 'Eckblatt', Z, info: [`Überblattung ${b} × ${b}, je halbe Höhe (${f1(h / 2)})`, 'lange Seite liegt oben (untere Hälfte weg)', 'Walmseite liegt unten (obere Hälfte weg)'] });
  }

  // 4) Kopfband
  if (G.kb) {
    const kb = G.kb, Z = new Zeichnung(W, H), K = p.holz.kopfband, P = p.holz.pfette, sx = G.zap.sx, th = kb.th * Math.PI / 180;
    const A = [kb.a, 0], B0 = [0, -kb.bv], Ai = [kb.a - kb.lenP, 0], Bi = [0, -kb.bv + kb.lenS];
    const pts = [[-sx, -kb.bv - 25], [kb.a + 25, P.h], A, B0];
    rahmen(Z, pts, W, H, 'Kopfband');
    Z.poly(R(-sx, -kb.bv - 25, 0, 0), 'steher');
    Z.poly(R(-sx, 0, kb.a + 25, P.h), 'pfette');
    Z.poly([A, Ai, Bi, B0], 'sparren');
    const zt = [0.2, 0.8].map(f => [Ai[0] + (A[0] - Ai[0]) * f, 0]);
    Z.poly([zt[0], zt[1], [zt[1][0] + p.opt.zapfen * Math.cos(th), p.opt.zapfen * Math.sin(th)], [zt[0][0] + p.opt.zapfen * Math.cos(th), p.opt.zapfen * Math.sin(th)]], 'zapfen');
    Z.poly(R(Ai[0], 0, A[0], p.opt.zapfen + 1), LOCH);
    Z.poly(R(-p.opt.zapfen - 1, B0[1], 0, Bi[1]), LOCH);
    Z.mass([0, P.h], [kb.a, P.h], -6, f1(kb.a));
    Z.mass([-sx, -kb.bv], [-sx, 0], -6, f1(kb.bv), true);
    Z.textW([kb.a * 0.55 + 2, -kb.bv * 0.55], 'lang ' + f1(kb.Lout), { size: 2.4, rot: -deg(th) });
    Z.textW([kb.a - 12, -4], f1(kb.th) + '°', { size: 2.5, bold: true });
    Z.textW([2, -kb.bv + 8], f1(90 - kb.th) + '°', { size: 2.5, bold: true });
    out.push({ titel: 'Kopfband', Z, info: [`Kopfband ${K.b}/${K.h}: lange Kante ${f1(kb.Lout)}, kurze Kante ${f1(kb.Lin)}`, `Ausladung ${f1(kb.a)} waagrecht, ${f1(kb.bv)} senkrecht, Winkel ${f1(kb.th)}° / ${f1(90 - kb.th)}°`, `Zapfen je ${p.opt.zapfen} lang, ${Math.round(K.b / 3)} dick · Zapfenloch in Pfette und Steher je ${f1(kb.lenP)} lang`] });
  }

  // 5) Gratklaue
  if (G.typ === 'walm' && G.gr && G.gr.kerven[0] && !G.gr.kerven[0].fehlt) {
    const Gd = p.holz.grat, P = p.holz.pfette, k = G.gr.kerven[0], be = G.be, tl = k.vc / Math.cos(be), sE = tl / Math.tan(be);
    const Z = new Zeichnung(W, H), Lp = 60, w2 = Gd.b / 2;
    const d = [Math.SQRT1_2, Math.SQRT1_2], n = [-Math.SQRT1_2, Math.SQRT1_2];
    const hip = s0 => [[s0[0] + n[0] * w2, s0[1] + n[1] * w2], [s0[0] + d[0] * 70 + n[0] * w2, s0[1] + d[1] * 70 + n[1] * w2], [s0[0] + d[0] * 70 - n[0] * w2, s0[1] + d[1] * 70 - n[1] * w2], [s0[0] - n[0] * w2, s0[1] - n[1] * w2]];
    const hp = hip([-25, -25]);
    const dx = 95, zr = 0;
    const sec = [[dx - 20, -P.h], [dx + 60, 20]];
    rahmen(Z, R(-28, -28, Lp, Lp).concat(sec), W, H, 'Gratklaue über der Pfettenecke');
    Z.poly(R(0, 0, P.b, Lp), TEIL2); Z.poly(R(0, 0, Lp, P.b), 'pfette');
    Z.poly(hp, { ...STIL.grat, fill: 'rgba(220,176,105,0.75)' });
    Z.poly([[0, -w2 * 1.42], [0, 0], [-w2 * 1.42, 0]], { fill: 'none', stroke: '#c8231b', w: 0.5 }, false);
    Z.textW([-26, Lp - 4], 'Grundriss', { size: 2.4, color: '#555' });
    // Seitenansicht entlang Grat
    const zU = s => -tl + s * Math.tan(be);
    const gr = [[dx - 20, zU(-20)], [dx, zU(0)], [dx, 0], [dx + sE, 0], [dx + 55, zU(55)], [dx + 55, zU(55) + Gd.h / Math.cos(be)], [dx - 20, zU(-20) + Gd.h / Math.cos(be)]];
    Z.poly(R(dx, -P.h, dx + 40, 0), 'pfette');
    Z.poly(gr, 'grat');
    Z.mass([dx, -tl], [dx, 0], -8, f1(tl), true);
    Z.mass([dx, -P.h], [dx + sE, -P.h], 6, f1(sE));
    Z.textW([dx - 20, zr - P.h - 4], 'Schnitt längs Grat', { size: 2.4, color: '#555' });
    Z.textW([dx + 3, -tl * 0.5], f1(90 - deg(be)) + '°', { size: 2.3, bold: true, color: '#c8231b' });
    Z.textW([dx + sE * 0.55, 2.5], f1(deg(be)) + '°', { size: 2.3, bold: true, color: '#c8231b', anchor: 'middle' });
    out.push({ titel: 'Gratklaue', Z, info: [`Klauentiefe lotrecht ${f1(tl)}, rechtwinklig ${f1(k.vc)} cm, Auflage waagrecht ${f1(sE)} cm`, `Lotflächen an beiden Pfetten-Außenkanten (V-förmig), in den Seitenflächen ${f1(w2)} cm weiter zum Kopf`, `Gratneigung ${f1(deg(be))}°: Lotfläche ${f1(90 - deg(be))}°, Sitzfläche ${f1(deg(be))}° zur Grat-UK`, `Abgratung ${f1(G.delta)}° (${f1(G.abgratLot)} lotrecht)`] });
  }
  return out;
}

const api = { Zeichnung, ansicht, bauteil, details, STIL };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
