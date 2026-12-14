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
  const L = Math.max(...us, part.len), H = Math.max(...vs, part.h);
  // Höhe überhöht darstellen, damit schlanke Hölzer lesbar bleiben
  const top = 9, bot = 15, availH = h - top - bot;
  const sx = (w - 16) / L, sy = Math.min(availH / H, Math.max(sx * 1.6, sx));
  const P = ([u, v]) => [8 + u * sx, top + availH / 2 + (H / 2 - v) * sy];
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
  // Maßkette ab 0 (unten)
  const pos = [...new Set([0, L].concat(...marks.map(m => [m.von, m.bis])).map(v => Math.round(v * 10) / 10))].filter(v => v >= -0.01 && v <= L + 0.01).sort((a, b) => a - b);
  const yb = P([0, 0])[1] + 3;
  Z.polyMM([[P([0, 0])[0], yb], [P([L, 0])[0], yb]], 'mass', false);
  let lastX = -99;
  pos.forEach(u => {
    const x = P([u, 0])[0];
    Z.polyMM([[x, yb - 1.2], [x, yb + 1.2]], { ...STIL.mass, w: 0.25 }, false);
    if (x - lastX > 2.6 || u === pos[pos.length - 1]) { Z.text(x + 0.9, yb + 1.8, f1(u), { size: 2.1, rot: 90, anchor: 'end' }); lastX = x; }
  });
  Z.text(8, 5, `${part.name}  ·  ${part.stk} Stk  ·  ${part.b}/${part.h}  ·  Länge ${f1(part.len)} cm`, { size: 3, bold: true });
  return Z;
}

const api = { Zeichnung, ansicht, bauteil, STIL };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
