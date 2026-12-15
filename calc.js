/* Dachrechner – Berechnungskern.
   Alle Maße in cm, Winkel in Grad. Höhen über ±0 = Boden / OK Gelände.
   Koordinaten: x = Länge (Traufseite), y = Breite (quer, steigt zum First), z = Höhe. */
(function (root) {
'use strict';
const D = Math.PI / 180, R2 = Math.SQRT2;
const r1 = v => Math.round(v * 10) / 10;
const fl05 = v => Math.floor(v * 2 + 1e-9) / 2;
const deg = r => r / D;
const clone = o => JSON.parse(JSON.stringify(o));

const TYPEN = {
  pult: 'Pultdach freistehend',
  anbau: 'Pultdach-Anbau an Bestand',
  sattel: 'Satteldach',
  walm: 'Walmdach'
};

/* Ziegelkatalog: Lattweite (Decklänge) und Deckbreite in cm laut Herstellerangaben (ca.-Werte).
   lw kann von der Dachneigung abhängen (Dachsteine). rdn = Regeldachneigung in Grad. */
const ZIEGEL = [
  { id: 'erlus-e58', h: 'Erlus', n: 'Ergoldsbacher E 58', lw: [33.8, 34.3], db: 20.2, rdn: 22 },
  { id: 'erlus-e58s', h: 'Erlus', n: 'Ergoldsbacher E 58 S', lw: [33.5, 35.5], db: 20.2, rdn: 22 },
  { id: 'erlus-e58sl', h: 'Erlus', n: 'Ergoldsbacher E 58 SL', lw: [32.5, 35.5], db: 24.3, rdn: 20 },
  { id: 'erlus-e58rs', h: 'Erlus', n: 'Ergoldsbacher E 58 RS', lw: [36.0, 36.6], db: 21.9, rdn: 16 },
  { id: 'erlus-e58max', h: 'Erlus', n: 'Ergoldsbacher E 58 MAX', lw: [38.1, 38.8], db: 22.7, rdn: 20 },
  { id: 'jung-fdp', h: 'Jungmeier', n: 'Flachdachpfanne (älteres Modell)', lw: [34.0, 34.6], db: 20.2, rdn: 0 },
  { id: 'jung-plano11', h: 'Jungmeier / Koramic', n: 'Plano 11 (Werk Straubing)', lw: [36.0, 38.0], db: 24.0, rdn: 22 },
  { id: 'jung-universo10', h: 'Jungmeier / Koramic', n: 'Universo 10 (Werk Straubing)', lw: [37.0, 39.0], db: 25.0, rdn: 22 },
  { id: 'creaton-futura', h: 'Creaton', n: 'Futura', lw: [36.0, 38.8], db: 23.8, rdn: 14 },
  { id: 'creaton-magnum', h: 'Creaton', n: 'Magnum', lw: [39.0, 41.1], db: 29.6, rdn: 16 },
  { id: 'creaton-domino', h: 'Creaton', n: 'Domino', lw: [34.3, 35.4], db: 22.5, rdn: 18 },
  { id: 'creaton-visio', h: 'Creaton', n: 'Visio', lw: [35.0, 38.0], db: 22.1, rdn: 18 },
  { id: 'nelskamp-f12', h: 'Nelskamp', n: 'F 12 Ü Süd', lw: [32.7, 36.3], db: 23.5, rdn: 22 },
  { id: 'nelskamp-f10pro', h: 'Nelskamp', n: 'F 10 PRO', lw: [38.0, 41.0], db: 25.4, rdn: 22 },
  { id: 'nelskamp-h10', h: 'Nelskamp', n: 'H 10 Hohlfalz', lw: [36.9, 39.9], db: 25.0, rdn: 22 },
  { id: 'braas-frankfurter', h: 'Braas (Dachstein)', n: 'Frankfurter Pfanne', lw: n => [31.2, n < 22 ? 32.0 : n <= 30 ? 33.5 : 34.5], db: 30.0, rdn: 22 },
  { id: 'braas-harzer7', h: 'Braas (Dachstein)', n: 'Harzer Pfanne 7', lw: [37.2, 40.5], db: 33.0, rdn: 22 },
  { id: 'braas-tegalit', h: 'Braas (Dachstein)', n: 'Tegalit', lw: n => [31.2, n < 25 ? 31.5 : n <= 35 ? 32.5 : 34.0], db: 30.0, rdn: 25 }
];
const ziegelWerte = (id, neigung) => {
  const z = ZIEGEL.find(q => q.id === id); if (!z) return null;
  const lw = typeof z.lw === 'function' ? z.lw(neigung) : z.lw;
  return { ...z, lwMin: lw[0], lwMax: lw[1] };
};

function vorlage(typ) {
  const p = {
    v: 1, id: '', typ,
    info: { name: '', kunde: '', ort: '', zeichner: '', firma: '', planNr: '', datum: '' },
    geo: { L: 600, B: 400, neigung: 10, hoehe: 230, ueTraufe: 40, ueOrt: 30, ueHoch: 30, ueOben: 30, wand: 'bestand', mauer: 36, sockel: 0 },
    holz: {
      sparren: { b: 8, h: 16 }, pfette: { b: 14, h: 16 }, firstpfette: { b: 14, h: 20 }, wandpfette: { b: 14, h: 16 },
      steher: { b: 12, h: 12 }, schwelle: { b: 12, h: 12 }, kopfband: { b: 10, h: 10 }, grat: { b: 10, h: 20 },
      riegel: { b: 6, h: 12 }, staender: { b: 10, h: 10 }
    },
    opt: { eMax: 80, stMax: 300, mittel: 0, firstSteher: true, steherLage: 'mittig', schwelle: false, fuss: 10, kerve: 0,
      zapfen: 6, kb: true, kbA: 60, kbW: 45, maxHolz: 600, blatt: 50, runden: 10, zugabe: 0, sparrenMax: 450 },
    anr: { kante: 'UK', start: 'traufe' },
    latt: { aktiv: true, ziegel: 'jung-fdp', lwMin: 34, lwMax: 34.6, erste: 34, letzte: 4, deckbreite: 20.2, firstDeck: 40, ortgang: true,
      latte: { b: 5, h: 3 }, konter: { b: 5, h: 3 } },
    verk: { vorne: false, hinten: false, links: false, rechts: false, tuerSeite: '', tuerB: 100, tuerH: 200, tuerPos: 0,
      brett: 14, deckel: 7, ueberl: 1.5, dicke: 2.4, riegelAbst: 80, staenderMax: 150 },
    preis: { holz: 550, latte: 0.9, konter: 0.9, schalung: 28, ziegel: 1.3, first: 4.5, klein: 0, mwst: 19 }
  };
  if (typ === 'anbau') Object.assign(p.geo, { L: 600, B: 170, neigung: 13, hoehe: 271, ueTraufe: 30, ueOrt: 30 }),
    Object.assign(p.holz.sparren, { b: 10, h: 16 }), Object.assign(p.opt, { steherLage: 'aussen', schwelle: true });
  if (typ === 'sattel') Object.assign(p.geo, { L: 800, B: 600, neigung: 30, hoehe: 250, ueTraufe: 50, ueOrt: 40 }),
    Object.assign(p.holz.sparren, { b: 8, h: 18 });
  if (typ === 'walm') Object.assign(p.geo, { L: 800, B: 600, neigung: 30, hoehe: 250, ueTraufe: 50 }),
    Object.assign(p.holz.sparren, { b: 8, h: 18 }), Object.assign(p.holz.grat, { b: 10, h: 22 });
  return p;
}

/* Achsen gleichmäßig verteilen, äußere Teile bündig mit 0 und L */
function verteile(L, b, max) {
  if (L <= b + 1e-6) return { n: 1, e: 0, xs: [L / 2] };
  const n = Math.max(2, Math.ceil((L - b) / max - 1e-9) + 1), e = (L - b) / (n - 1);
  return { n, e, xs: Array.from({ length: n }, (_, i) => b / 2 + i * e) };
}

/* ---------- Bauteil-Bausteine ---------- */

// Sparren / Grat / Schifter: Lotschnitte an beiden Enden, Kerven an Auflagern.
// o: {a (rad), yL, yH (Grundriss), zU(y) Unterkante, h, sup:[{yE, zTop, name}]}
function sparrenTeil(o) {
  const tn = Math.tan(o.a), cs = Math.cos(o.a), sn = Math.sin(o.a);
  const P0 = [o.yL, o.zU(o.yL)];
  const uk = (o.yH - o.yL) / cs, off = o.h * tn, len = uk + off;
  const aD = deg(o.a), wL = `Schnitt ${f1(90 - aD)}° zur UK (Schmiege ${f1(aD)}° aus dem Winkel)`;
  const marks = [{ t: 'Fuß: Lotschnitt', von: 0, bis: off, info: `UK bei 0, OK bei ${f1(off)} · ${wL}` }];
  const kerven = [];
  for (const s of o.sup || []) {
    const d0 = s.yE - P0[0], d1 = s.zTop - P0[1];
    const uc = d0 * cs + d1 * sn, vc = -d0 * sn + d1 * cs;
    if (vc <= 0.05) { kerven.push({ name: s.name, fehlt: true, vc }); continue; }
    const uP = uc - vc * tn, uS = uc + vc / tn;
    if (uS > uk + 0.01 || uP < -0.01) { kerven.push({ name: s.name, fehlt: true, vc }); continue; }
    kerven.push({ name: s.name, uP, uc, uS, vc, tl: vc / cs });
    marks.push({ t: 'Kerve ' + s.name, von: uP, bis: uS, ecke: uc, info: `Ecke bei ${f1(uc)}, Tiefe ${f1(vc)} rechtwinklig (${f1(vc / cs)} lotrecht) · Lotfläche ${f1(vc / cs)} lang, ${f1(90 - aD)}° zur UK · Sitzfläche ${f1(vc / cs / tn)} lang, ${f1(aD)}° zur UK · an der UK ${f1(uS - uP)} lang · Lot- zu Sitzfläche 90°` });
  }
  marks.push({ t: 'Kopf: Lotschnitt', von: uk, bis: uk + off, info: `UK bei ${f1(uk)}, OK bei ${f1(uk + off)} · ${wL}` });
  const outline = [[0, 0]];
  kerven.filter(k => !k.fehlt).sort((a, b) => a.uP - b.uP).forEach(k => outline.push([k.uP, 0], [k.uc, k.vc], [k.uS, 0]));
  outline.push([uk, 0], [uk + off, o.h], [off, o.h]);
  // Welt-Umriss (Schnitt) aus lokalen Koordinaten
  const toW = ([u, v]) => [P0[0] + u * cs - v * sn, P0[1] + u * sn + v * cs];
  return { uk, off, len, marks, kerven, outline, welt: outline.map(toW), tn, cs };
}

// Gerades Holz (Pfette, Schwelle, Steher liegend): Umriss mit Blatt an den Enden
function balkenUmriss(len, h, bl, br) {
  const botL = bl && bl.weg === 'unten' ? h / 2 : 0, topL = bl && bl.weg === 'oben' ? h / 2 : h;
  const botR = br && br.weg === 'unten' ? h / 2 : 0, topR = br && br.weg === 'oben' ? h / 2 : h;
  const lbL = bl ? bl.l : 0, lbR = br ? br.l : 0, pts = [[0, botL]];
  if (botL > 0) pts.push([lbL, botL], [lbL, 0]);
  pts.push([botR > 0 ? len - lbR : len, 0]);
  if (botR > 0) pts.push([len - lbR, botR], [len, botR]);
  pts.push([len, topR]);
  if (topR < h) pts.push([len - lbR, topR], [len - lbR, h]);
  pts.push([topL < h ? lbL : 0, h]);
  if (topL < h) pts.push([lbL, topL]);
  pts.push([0, topL]);
  return pts;
}

// Kopfband: lange Kante liegt außen; th = Neigung zur Waagrechten
function kopfband(a, th, hK, z) {
  const t = th * D, Lout = a / Math.cos(t), bv = a * Math.tan(t);
  const Lin = Lout - hK / (Math.sin(t) * Math.cos(t));
  return { Lout, Lin, bv, a, th, lenP: hK / Math.sin(t), lenS: hK / Math.cos(t), len: Lout + 2 * z };
}

/* Pfette in Stücke teilen (Blattstoß), Stöße möglichst über Stützen */
function teile(len, maxL, blatt, stuetzen) {
  if (len <= maxL + 1e-6) return [{ x0: 0, x1: len, l: null, r: null }];
  for (let m = 2; m < 12; m++) {
    const ideal = Array.from({ length: m - 1 }, (_, i) => (i + 1) * len / m);
    const st = ideal.map(j => {
      const c = (stuetzen || []).filter(x => x > blatt && x < len - blatt).sort((a, b) => Math.abs(a - j) - Math.abs(b - j))[0];
      return c !== undefined && Math.abs(c - j) < len / m * 0.35 ? c : j;
    });
    const js = [...new Set(st.map(r1))].sort((a, b) => a - b);
    const ps = [];
    let prev = 0;
    js.forEach((j, i) => { ps.push({ x0: prev, x1: j + blatt / 2, l: i === 0 ? null : { l: blatt, weg: 'unten' }, r: { l: blatt, weg: 'oben' } }); prev = j - blatt / 2; });
    ps.push({ x0: prev, x1: len, l: js.length ? { l: blatt, weg: 'unten' } : null, r: null });
    if (ps.every(q => q.x1 - q.x0 <= maxL + 1e-6)) return ps;
  }
  return [{ x0: 0, x1: len, l: null, r: null, zuLang: true }];
}

const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

/* ---------- Hauptberechnung ---------- */
function rechne(pIn) {
  const p = clone(pIn);
  const M = { p, typ: p.typ, warn: [], fakten: [], sec: [], plan: [], front: [], parts: [], dims: { sec: [], plan: [], front: [] } };
  try {
    if (p.typ === 'walm') walm(p, M); else linear(p, M);
    if (M.geo && M.geo.sups.some(s => s.neu !== false && s.t !== undefined && s.t < 1)) M.warn.push('Kerven sind bei dieser Neigung sehr flach – Sparren zusätzlich mit Sparrenpfettenankern befestigen.');
    verkleidung(p, M);
    bauteile(p, M);
    lattung(p, M);
    kosten(p, M);
    M.warn = [...new Set(M.warn)];
  } catch (e) {
    M.fehler = e.message || String(e);
    if (typeof console !== 'undefined') console.error(e);
  }
  return M;
}

/* Gemeinsame Teile: Steherreihen, Kopfbänder, Pfettenmarken */
function steherReihe(M, o) {
  // o: {name, yc, x0, len, zFuss, zKopf, sx, sy, pfette, richtung:'x'|'y', schwelle}
  const v = verteile(o.len, o.sx, M.p.opt.stMax);
  return v.xs.map((x, i) => ({ ...o, s: o.x0 + x, i, n: v.n, e: v.e, marks: [] }));
}

function linear(p, M) {
  const g = p.geo, o = p.opt, H = p.holz, typ = p.typ;
  const al = g.neigung * D, tn = Math.tan(al), cs = Math.cos(al);
  const S = H.sparren, P = H.pfette, FP = H.firstpfette, WP = H.wandpfette, ST = H.steher;
  const L = g.L, B = g.B;
  if (!(L > 0 && B > 0 && g.neigung > 0 && g.neigung < 75)) throw new Error('Bitte Länge, Breite und Neigung (1–74°) prüfen.');
  const kmax = (b, half) => fl05(Math.min(o.kerve > 0 ? o.kerve : S.h / 4, S.h / 3, (half ? b / 2 : b) * tn));
  const sups = [];
  let zU, yL = -g.ueTraufe, yH;
  if (typ === 'pult') {
    const F = { key: 'F', name: 'Fußpfette', y0: 0, y1: P.b, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true, aussen: -1 };
    sups.push(F);
    const m = Math.max(0, Math.min(3, o.mittel | 0));
    for (let i = 1; i <= m; i++) {
      const yc = P.b / 2 + i * (B - P.b) / (m + 1);
      sups.push({ key: 'M' + i, name: m > 1 ? 'Mittelpfette ' + i : 'Mittelpfette', y0: yc - P.b / 2, y1: yc + P.b / 2, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true });
    }
    sups.push({ key: 'H', name: 'Firstpfette', y0: B - P.b, y1: B, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true, aussen: 1 });
    sups.forEach(s => s.yE = s.y0);
    zU = y => g.hoehe - F.t + y * tn;
    yH = B + g.ueHoch;
  } else if (typ === 'anbau') {
    const F = { key: 'F', name: 'Fußpfette', y0: 0, y1: P.b, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true, aussen: -1 };
    let W;
    if (g.wand === 'neu') W = { key: 'W', name: 'Wandpfette', y0: B - WP.b, y1: B, b: WP.b, h: WP.h, t: kmax(WP.b), neu: true, steher: false };
    else { const yc = B + g.mauer / 2; W = { key: 'W', name: 'Bestandspfette', y0: yc - WP.b / 2, y1: yc + WP.b / 2, b: WP.b, h: WP.h, t: kmax(WP.b), neu: false, steher: false }; }
    sups.push(F, W);
    sups.forEach(s => s.yE = s.y0);
    zU = y => g.hoehe - W.t + (y - W.yE) * tn;
    yH = g.wand === 'neu' ? B : W.y1 + g.ueOben;
  } else {
    const F = { key: 'F', name: 'Fußpfette', y0: 0, y1: P.b, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true, aussen: -1 };
    sups.push(F);
    if ((o.mittel | 0) > 0) { const yc = (P.b / 2 + B / 2) / 2; sups.push({ key: 'M', name: 'Mittelpfette', y0: yc - P.b / 2, y1: yc + P.b / 2, b: P.b, h: P.h, t: kmax(P.b), neu: true, steher: true }); }
    sups.push({ key: 'FP', name: 'Firstpfette', y0: B / 2 - FP.b / 2, y1: B / 2 + FP.b / 2, b: FP.b, h: FP.h, t: kmax(FP.b, true), neu: true, steher: !!o.firstSteher, first: true });
    sups.forEach(s => s.yE = s.y0);
    zU = y => g.hoehe - F.t + y * tn;
    yH = B / 2;
  }
  sups.forEach(s => { s.zTop = (typ === 'anbau' && s.key === 'W') ? g.hoehe : zU(s.yE) + s.t; });
  // Sattel: rechte Seite spiegeln
  const alle = sups.map(s => ({ ...s, seite: 'L' }));
  if (typ === 'sattel') sups.filter(s => !s.first).forEach(s => alle.push({ ...s, key: s.key + 'R', name: s.name + ' rechts', y0: B - s.y1, y1: B - s.y0, yE: B - s.yE, aussen: s.aussen ? 1 : undefined, seite: 'R' }));
  if (typ === 'sattel') alle.filter(s => s.seite === 'L' && !s.first).forEach(s => s.name = s.name + ' links');

  // Sparren
  const sp = sparrenTeil({ a: al, yL, yH, zU, h: S.h, sup: sups.map(s => ({ yE: s.yE, zTop: s.zTop, name: s.name.replace(/ links$/, '') })) });
  const Lg = L + 2 * g.ueOrt;
  const sv = verteile(Lg, S.b, o.eMax);
  const sxs = sv.xs.map(x => x - g.ueOrt);
  const nS = sxs.length * (typ === 'sattel' ? 2 : 1);
  sp.kerven.filter(k => k.fehlt).forEach(k => M.warn.push(`Sparren erreicht ${k.name} nicht – Höhe oder Kerventiefe prüfen.`));
  // Stützweiten-Kontrolle
  const ed = sups.map(s => s.yE).sort((a, b) => a - b);
  for (let i = 1; i < ed.length; i++) if ((ed[i] - ed[i - 1]) / cs > o.sparrenMax) M.warn.push(`Freie Sparrenlänge ${f1((ed[i] - ed[i - 1]) / cs)} cm ist größer als ${o.sparrenMax} cm – Mittelpfette oder stärkere Sparren prüfen (keine Statik!).`);

  const zFuss = o.schwelle ? g.sockel + H.schwelle.h : g.sockel + o.fuss;
  // Steherreihen
  const reihen = [];
  alle.filter(s => s.steher && s.neu).forEach(s => {
    let yc = (s.y0 + s.y1) / 2;
    if (o.steherLage === 'aussen' && s.aussen === -1) yc = s.y0 + ST.h / 2;
    if (o.steherLage === 'aussen' && s.aussen === 1) yc = s.y1 - ST.h / 2;
    const zKopf = s.zTop - s.h;
    if (zKopf - zFuss < 30) M.warn.push(`Steher unter ${s.name} wären nur ${f1(zKopf - zFuss)} cm hoch.`);
    reihen.push({ sup: s, yc, st: steherReihe(M, { name: 'Steher ' + ohneSeite(s.name).replace('Firstpfette', 'First').replace('pfette', ''), yc, x0: 0, len: L, zFuss, zKopf, sx: ST.b, sy: ST.h, richtung: 'x' }) });
  });

  M.geo = { typ, L, B, al, tn, cs, zU, yL, yH, sups: alle, sp, sxs, sv, reihen, zFuss, Lg, xPf0: -g.ueOrt, S, ST };

  // Fakten
  const Fp = alle[0];
  M.fakten.push(['Dachform', TYPEN[typ]], ['Neigung', f1(g.neigung) + '°'], ['Sparren', `${nS} Stk ${S.b}/${S.h}, Abstand ${f1(sv.e)} cm`],
    ['Sparrenlänge', f1(sp.len) + ' cm'], ['OK ' + Fp.name.replace(' links', ''), f1(Fp.zTop) + ' cm']);
  alle.filter(s => s.seite === 'L' && s !== Fp).forEach(s => M.fakten.push(['OK ' + s.name.replace(' links', ''), f1(s.zTop) + ' cm']));
  const zOk = y => zU(y) + S.h / cs;
  M.fakten.push([typ === 'sattel' ? 'Firsthöhe (OK Sparren)' : 'Höchster Punkt (OK Sparren)', f1(zOk(yH)) + ' cm'],
    ['Traufe (UK Sparren am Ende)', f1(zU(yL)) + ' cm']);
  M.fakten.push(['Kerventiefe', alle.filter(s => s.seite === 'L').map(s => `${s.name.replace(' links', '')} ${f1(s.t)}`).join(', ') + ' cm lotrecht']);

  // ---- Zeichnungsdaten Schnitt (y,z)
  const sec = M.sec;
  sec.push({ k: 'boden', pts: [[yL - 60, 0], [Math.max(yH, B) + 80, 0]] });
  const spSec = (pts, seite) => sec.push({ k: 'holz', cls: 'sparren', pts: seite === 'R' ? pts.map(([y, z]) => [B - y, z]) : pts });
  spSec(sp.welt, 'L'); if (typ === 'sattel') spSec(sp.welt, 'R');
  alle.forEach(s => sec.push({ k: 'holz', cls: s.neu ? 'pfette' : 'bestand', pts: rect(s.y0, s.zTop - s.h, s.y1, s.zTop), name: s.name }));
  reihen.forEach(r => {
    sec.push({ k: 'holz', cls: 'steher', pts: rect(r.yc - ST.h / 2, zFuss, r.yc + ST.h / 2, r.sup.zTop - r.sup.h) });
    if (o.schwelle) sec.push({ k: 'holz', cls: 'schwelle', pts: rect(r.yc - H.schwelle.b / 2, g.sockel, r.yc + H.schwelle.b / 2, g.sockel + H.schwelle.h) });
  });
  if (g.sockel > 0) reihen.forEach(r => sec.push({ k: 'beton', pts: rect(r.yc - 15, 0, r.yc + 15, g.sockel) }));
  if (typ === 'anbau') {
    const W = alle.find(s => s.key === 'W');
    if (g.wand === 'neu') sec.push({ k: 'wand', pts: rect(B, 0, B + 36, zOk(yH) + 60) });
    else sec.push({ k: 'wand', pts: rect(B, 0, B + g.mauer, W.zTop - W.h) });
  }
  M.dims.sec.push({ a: [0, 0], b: [B, 0], off: -45, t: f1(B) }, { a: [yL, 0], b: [0, 0], off: -45, t: f1(g.ueTraufe) });
  M.dims.sec.push({ k: 'hoehe', y: yL - 25, z0: 0, z1: zU(yL), t: f1(zU(yL)) });
  M.dims.sec.push({ k: 'hoehe', y: (typ === 'sattel' ? B / 2 : yH) + 30, z0: 0, z1: zOk(yH), t: f1(zOk(yH)) });
  alle.filter(s => s.seite === 'L').forEach(s => M.dims.sec.push({ k: 'label', at: [s.y1 + 3, s.zTop - s.h / 2], t: 'OK ' + f1(s.zTop) }));
  M.dims.sec.push({ k: 'winkel', at: [yL + (yH - yL) * 0.35, zU(yL + (yH - yL) * 0.35) + S.h / cs + 12], t: f1(g.neigung) + '°' });

  // ---- Draufsicht (x,y)
  const pl = M.plan, yMax = typ === 'sattel' ? B + g.ueTraufe : yH;
  pl.push({ k: 'dach', pts: rect(-g.ueOrt, yL, L + g.ueOrt, yMax) });
  if (typ === 'anbau') pl.push({ k: 'wand', pts: rect(-g.ueOrt - 40, B, L + g.ueOrt + 40, B + (g.wand === 'neu' ? 36 : g.mauer)) });
  alle.forEach(s => pl.push({ k: 'holz', cls: s.neu ? 'pfette' : 'bestand', pts: rect(-g.ueOrt, s.y0, L + g.ueOrt, s.y1) }));
  sxs.forEach(x => {
    pl.push({ k: 'holz', cls: 'sparren', pts: rect(x - S.b / 2, yL, x + S.b / 2, yH) });
    if (typ === 'sattel') pl.push({ k: 'holz', cls: 'sparren', pts: rect(x - S.b / 2, B - yH, x + S.b / 2, B - yL) });
  });
  reihen.forEach(r => r.st.forEach(s => pl.push({ k: 'holz', cls: 'steher', pts: rect(s.s - ST.b / 2, r.yc - ST.h / 2, s.s + ST.b / 2, r.yc + ST.h / 2) })));
  if (typ === 'sattel') pl.push({ k: 'achse', pts: [[-g.ueOrt - 20, B / 2], [L + g.ueOrt + 20, B / 2]] });
  M.dims.plan.push({ a: [0, yL], b: [L, yL], off: -40, t: f1(L) }, { a: [-g.ueOrt, yL], b: [L + g.ueOrt, yL], off: -75, t: f1(Lg) });
  M.dims.plan.push({ a: [-g.ueOrt, 0], b: [-g.ueOrt, B], off: -40, t: f1(B), v: true });
  if (sxs.length > 1) M.dims.plan.push({ a: [sxs[0], yMax], b: [sxs[1], yMax], off: 30, t: 'e = ' + f1(sv.e) });
  if (reihen[0] && reihen[0].st.length > 1) { const st = reihen[0].st; M.dims.plan.push({ k: 'kette', y: reihen[0].yc, xs: st.map(s => s.s), off: 0, t: 'Steher' }); }

  // ---- Ansicht von vorn (x,z)
  const fr = M.front, r0 = reihen[0], F0 = alle[0];
  const zTopRoof = typ === 'sattel' ? zOk(B / 2) : zOk(yH);
  fr.push({ k: 'boden', pts: [[-g.ueOrt - 60, 0], [L + g.ueOrt + 60, 0]] });
  fr.push({ k: 'dach', pts: rect(-g.ueOrt, zU(yL), L + g.ueOrt, zTopRoof) });
  sxs.forEach(x => fr.push({ k: 'holz', cls: 'sparren', pts: rect(x - S.b / 2, zU(yL), x + S.b / 2, zU(yL) + S.h / cs) }));
  fr.push({ k: 'holz', cls: 'pfette', pts: rect(-g.ueOrt, F0.zTop - F0.h, L + g.ueOrt, F0.zTop) });
  if (r0) {
    r0.st.forEach(s => fr.push({ k: 'holz', cls: 'steher', pts: rect(s.s - ST.b / 2, zFuss, s.s + ST.b / 2, r0.sup.zTop - r0.sup.h) }));
    if (o.schwelle) fr.push({ k: 'holz', cls: 'schwelle', pts: rect(0, g.sockel, L, g.sockel + H.schwelle.h) });
  }
  M.dims.front.push({ a: [0, 0], b: [L, 0], off: -35, t: f1(L) });
}

function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }

/* ---------- Walmdach ---------- */
function walm(p, M) {
  const g = p.geo, o = p.opt, H = p.holz;
  let L = g.L, B = g.B;
  if (!(L > 0 && B > 0 && g.neigung > 0 && g.neigung < 75)) throw new Error('Bitte Länge, Breite und Neigung (1–74°) prüfen.');
  if (B > L) { [L, B] = [B, L]; M.warn.push('Breite war größer als Länge – die Werte wurden getauscht.'); }
  const al = g.neigung * D, tn = Math.tan(al), cs = Math.cos(al);
  const be = Math.atan(tn / R2), tb = Math.tan(be), cb = Math.cos(be);
  const S = H.sparren, P = H.pfette, FP = H.firstpfette, G = H.grat, ST = H.steher, ue = g.ueTraufe;
  const kmax = (b, half) => fl05(Math.min(o.kerve > 0 ? o.kerve : S.h / 4, S.h / 3, (half ? b / 2 : b) * tn));
  const tF = kmax(P.b), tFP = kmax(FP.b, true);
  const zU = y => g.hoehe - tF + y * tn, zOk = y => zU(y) + S.h / cs;
  const zTopFP = zU(B / 2 - FP.b / 2) + tFP;
  const c = B / 2 - S.b / 2, xA = B / 2, xB = L - B / 2;
  const F = { key: 'F', name: 'Fußpfette', y0: 0, y1: P.b, yE: 0, zTop: g.hoehe, b: P.b, h: P.h, t: tF };
  const FPs = { key: 'FP', name: 'Firstpfette', y0: B / 2 - FP.b / 2, y1: B / 2 + FP.b / 2, yE: B / 2 - FP.b / 2, zTop: zTopFP, b: FP.b, h: FP.h, t: tFP, first: true };

  // Normalsparren (lange Seiten)
  const sp = sparrenTeil({ a: al, yL: -ue, yH: B / 2, zU, h: S.h, sup: [F, FPs] });
  let common, e;
  if (xB - xA < S.b) { common = [xA]; e = o.eMax; }
  else { const n = Math.ceil((xB - xA) / o.eMax - 1e-9) + 1; e = (xB - xA) / (n - 1); common = Array.from({ length: n }, (_, i) => xA + i * e); }
  // Schifter
  const schifter = [];
  for (let k = 1; k < 200; k++) {
    const x = xA - k * e, head = x - G.b / R2;
    if (head + ue < 12) break;
    const sup = head > tF / tn + 0.5 ? [F] : [];
    const t = sparrenTeil({ a: al, yL: -ue, yH: head, zU, h: S.h, sup });
    t.k = k; t.x = x; t.auflage = sup.length > 0;
    schifter.push(t);
  }
  // Walm-Mittelsparren
  const wm = sparrenTeil({ a: al, yL: -ue, yH: c, zU, h: S.h, sup: [F] });
  // Gratsparren (Grundriss-Achse s ab Fußspitze)
  const sC = R2 * ue, sH = R2 * (c + ue);
  const zG = s => zOk(-ue + s / R2), zGU = s => zG(s) - G.h / cb;
  const gr = sparrenTeil({ a: be, yL: 0, yH: sH, zU: zGU, h: G.h, sup: [{ yE: sC, zTop: g.hoehe, name: 'Pfettenecke (Klaue)' }] });
  const abgratLot = (G.b / 2) * tn * Math.SQRT1_2;
  const delta = deg(Math.atan(tn * Math.SQRT1_2 * cb));
  const kl = gr.kerven[0];
  if (!kl || kl.fehlt) M.warn.push(`Gratsparren liegt nicht auf der Pfettenecke auf – Gratsparren höher wählen (mind. ${f1(S.h * cb / cs + 2)} cm).`);
  else if (kl.vc > G.h / 2.5) M.warn.push(`Klaue am Gratsparren ist ${f1(kl.vc)} cm tief – Gratsparren niedriger wählen.`);

  const zFuss = o.schwelle ? g.sockel + H.schwelle.h : g.sockel + o.fuss;
  const zKopf = g.hoehe - P.h;
  // Steher: Kranz + Firststeher
  const reihen = [];
  const lageY = o.steherLage === 'aussen' ? ST.h / 2 : P.b / 2;
  const vorn = steherReihe(M, { name: 'Steher Fuß', yc: lageY, x0: 0, len: L, zFuss, zKopf, sx: ST.b, sy: ST.h, richtung: 'x' });
  const hint = steherReihe(M, { name: 'Steher Fuß', yc: B - lageY, x0: 0, len: L, zFuss, zKopf, sx: ST.b, sy: ST.h, richtung: 'x' });
  const lks = steherReihe(M, { name: 'Steher Fuß', yc: lageY, x0: 0, len: B, zFuss, zKopf, sx: ST.h, sy: ST.b, richtung: 'y' }).slice(1, -1);
  const rts = steherReihe(M, { name: 'Steher Fuß', yc: L - lageY, x0: 0, len: B, zFuss, zKopf, sx: ST.h, sy: ST.b, richtung: 'y' }).slice(1, -1);
  reihen.push({ key: 'vorne', sup: F, yc: lageY, st: vorn }, { key: 'hinten', sup: F, yc: B - lageY, st: hint }, { key: 'links', sup: F, quer: true, yc: lageY, st: lks }, { key: 'rechts', sup: F, quer: true, yc: L - lageY, st: rts });
  if (o.firstSteher) {
    const fl = L - 2 * c;
    const fst = steherReihe(M, { name: 'Steher First', yc: B / 2, x0: c, len: fl, zFuss, zKopf: zTopFP - FP.h, sx: ST.b, sy: ST.h, richtung: 'x' });
    reihen.push({ key: 'first', sup: FPs, yc: B / 2, st: fst });
  }
  M.geo = { typ: 'walm', L, B, al, tn, cs, be, zU, yL: -ue, yH: B / 2, sups: [F, FPs], sp, common, e, schifter, wm, gr, c, xA, xB, sC, sH, abgratLot, delta, reihen, zFuss, zTopFP, S, ST, G };

  const nS = common.length * 2;
  M.fakten.push(['Dachform', TYPEN.walm], ['Neigung', f1(g.neigung) + '° (Grat ' + f1(deg(be)) + '°)'],
    ['Sparren', `${nS} Normalsparren ${S.b}/${S.h}, Abstand ${f1(e)} cm`], ['Schifter', `${schifter.length * 8} Stk, Walm-Mittelsparren 2 Stk`],
    ['Gratsparren', `4 Stk ${G.b}/${G.h}, Länge ${f1(gr.len)} cm`], ['Abgratung', `${f1(delta)}° bzw. ${f1(abgratLot)} cm lotrecht`],
    ['OK Fußpfette', f1(g.hoehe) + ' cm'], ['OK Firstpfette', f1(zTopFP) + ' cm'], ['Firsthöhe (OK Sparren)', f1(zOk(B / 2)) + ' cm'],
    ['Firstlänge', f1(Math.max(0, xB - xA)) + ' cm'], ['Kerventiefe', `Fuß ${f1(tF)}, First ${f1(tFP)} cm lotrecht`]);

  // Schnitt (Mitte)
  const sec = M.sec;
  sec.push({ k: 'boden', pts: [[-ue - 60, 0], [B + ue + 60, 0]] });
  sec.push({ k: 'holz', cls: 'sparren', pts: sp.welt }, { k: 'holz', cls: 'sparren', pts: sp.welt.map(([y, z]) => [B - y, z]) });
  [F, { ...F, y0: B - P.b, y1: B }, FPs].forEach(s => sec.push({ k: 'holz', cls: 'pfette', pts: rect(s.y0, s.zTop - s.h, s.y1, s.zTop) }));
  [vorn[0], hint[0]].forEach(s => sec.push({ k: 'holz', cls: 'steher', pts: rect(s.yc - ST.h / 2, zFuss, s.yc + ST.h / 2, zKopf) }));
  if (o.firstSteher) sec.push({ k: 'holz', cls: 'steher', pts: rect(B / 2 - ST.h / 2, zFuss, B / 2 + ST.h / 2, zTopFP - FP.h) });
  if (o.schwelle) [lageY, B - lageY].forEach(y => sec.push({ k: 'holz', cls: 'schwelle', pts: rect(y - H.schwelle.b / 2, g.sockel, y + H.schwelle.b / 2, g.sockel + H.schwelle.h) }));
  M.dims.sec.push({ a: [0, 0], b: [B, 0], off: -45, t: f1(B) }, { a: [-ue, 0], b: [0, 0], off: -45, t: f1(ue) });
  M.dims.sec.push({ k: 'hoehe', y: -ue - 25, z0: 0, z1: zU(-ue), t: f1(zU(-ue)) }, { k: 'hoehe', y: B / 2 + 25, z0: 0, z1: zOk(B / 2), t: f1(zOk(B / 2)) });
  M.dims.sec.push({ k: 'label', at: [P.b + 3, g.hoehe - P.h / 2], t: 'OK ' + f1(g.hoehe) }, { k: 'label', at: [B / 2 + FP.b / 2 + 3, zTopFP - FP.h / 2], t: 'OK ' + f1(zTopFP) });
  M.dims.sec.push({ k: 'winkel', at: [B * 0.2, zU(B * 0.2) + S.h / cs + 12], t: f1(g.neigung) + '°' });

  // Draufsicht
  const pl = M.plan;
  pl.push({ k: 'dach', pts: rect(-ue, -ue, L + ue, B + ue) });
  [[0, 0, L, P.b], [0, B - P.b, L, B], [0, 0, P.b, B], [L - P.b, 0, L, B]].forEach(r => pl.push({ k: 'holz', cls: 'pfette', pts: rect(...r) }));
  pl.push({ k: 'holz', cls: 'pfette', pts: rect(c, B / 2 - FP.b / 2, L - c, B / 2 + FP.b / 2) });
  const sparrenPlan = (x, y0, y1) => rect(x - S.b / 2, y0, x + S.b / 2, y1);
  common.forEach(x => { pl.push({ k: 'holz', cls: 'sparren', pts: sparrenPlan(x, -ue, B / 2) }, { k: 'holz', cls: 'sparren', pts: sparrenPlan(x, B / 2, B + ue) }); });
  schifter.forEach(t => {
    const x = t.x, hd = x - G.b / R2, xr = L - x;
    pl.push({ k: 'holz', cls: 'sparren', pts: sparrenPlan(x, -ue, hd) }, { k: 'holz', cls: 'sparren', pts: sparrenPlan(xr, -ue, hd) },
      { k: 'holz', cls: 'sparren', pts: sparrenPlan(x, B + ue - (hd + ue), B + ue) }, { k: 'holz', cls: 'sparren', pts: sparrenPlan(xr, B + ue - (hd + ue), B + ue) });
    const y = B / 2 - t.k * e, yr = B - y;
    [[-ue, hd], [L - hd, L + ue]].forEach(([a, b]) => { pl.push({ k: 'holz', cls: 'sparren', pts: rect(a, y - S.b / 2, b, y + S.b / 2) }, { k: 'holz', cls: 'sparren', pts: rect(a, yr - S.b / 2, b, yr + S.b / 2) }); });
  });
  pl.push({ k: 'holz', cls: 'sparren', pts: rect(-ue, B / 2 - S.b / 2, c, B / 2 + S.b / 2) }, { k: 'holz', cls: 'sparren', pts: rect(L - c, B / 2 - S.b / 2, L + ue, B / 2 + S.b / 2) });
  // Grate als gedrehte Rechtecke
  const gratPoly = (x0, y0, x1, y1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * G.b / 2, ny = dx / l * G.b / 2;
    return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
  };
  [[-ue, -ue, c, c], [L + ue, -ue, L - c, c], [-ue, B + ue, c, B - c], [L + ue, B + ue, L - c, B - c]].forEach(a => pl.push({ k: 'holz', cls: 'grat', pts: gratPoly(...a) }));
  if (xB > xA) pl.push({ k: 'achse', pts: [[xA, B / 2], [xB, B / 2]] });
  reihen.forEach(r => r.st.forEach(s => {
    const [x, y] = r.quer ? [r.yc, s.s] : [s.s, r.yc];
    const [w, h] = r.quer ? [ST.h, ST.b] : [ST.b, ST.h];
    pl.push({ k: 'holz', cls: 'steher', pts: rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2) });
  }));
  M.dims.plan.push({ a: [0, -ue], b: [L, -ue], off: -40, t: f1(L) }, { a: [-ue, -ue], b: [L + ue, -ue], off: -75, t: f1(L + 2 * ue) });
  M.dims.plan.push({ a: [-ue, 0], b: [-ue, B], off: -40, t: f1(B), v: true });
  if (common.length > 1) M.dims.plan.push({ a: [common[0], B + ue], b: [common[1], B + ue], off: 30, t: 'e = ' + f1(e) });

  // Ansicht von vorn
  const fr = M.front, zE = zU(-ue), zR = zOk(B / 2);
  fr.push({ k: 'boden', pts: [[-ue - 60, 0], [L + ue + 60, 0]] });
  fr.push({ k: 'dach', pts: [[-ue, zE], [L + ue, zE], [L - B / 2, zR], [B / 2, zR]] });
  fr.push({ k: 'holz', cls: 'pfette', pts: rect(0, g.hoehe - P.h, L, g.hoehe) });
  vorn.forEach(s => fr.push({ k: 'holz', cls: 'steher', pts: rect(s.s - ST.b / 2, zFuss, s.s + ST.b / 2, zKopf) }));
  if (o.schwelle) fr.push({ k: 'holz', cls: 'schwelle', pts: rect(0, g.sockel, L, g.sockel + H.schwelle.h) });
  M.dims.front.push({ a: [0, 0], b: [L, 0], off: -35, t: f1(L) });
}

/* ---------- Verkleidung (Boden-Deckel-Schalung, Riegel, Ständer) ---------- */
function verkleidung(p, M) {
  const v = p.verk, o = p.opt, H = p.holz, g = p.geo, G = M.geo;
  M.verk = { seiten: [], teile: [] };
  const seiten = [];
  const zB = G.zFuss, zClad = g.sockel > 3 ? g.sockel - 2 : g.sockel + 2;
  const reiheBei = key => G.reihen.find(r => r.key === key);
  if (G.typ === 'walm') {
    const top = () => G.zU(0), ft = () => g.hoehe - H.pfette.h;
    const posts = r => r ? r.st.map(s => ({ s: s.s, w: r.quer ? H.steher.h : H.steher.b, ref: s })) : [];
    const ecken = (len, quer) => [{ s: (quer ? H.steher.b : H.steher.b) / 2, w: H.steher.b, ecke: true }, { s: len - H.steher.b / 2, w: H.steher.b, ecke: true }];
    seiten.push({ key: 'vorne', name: 'Traufseite vorne', len: G.L, posts: posts(reiheBei('vorne')), top, ftop: ft });
    seiten.push({ key: 'hinten', name: 'Traufseite hinten', len: G.L, posts: posts(reiheBei('hinten')), top, ftop: ft });
    seiten.push({ key: 'links', name: 'Walmseite links', len: G.B, posts: posts(reiheBei('links')).concat(ecken(G.B)), top, ftop: ft });
    seiten.push({ key: 'rechts', name: 'Walmseite rechts', len: G.B, posts: posts(reiheBei('rechts')).concat(ecken(G.B)), top, ftop: ft });
  } else {
    const F = G.sups[0];
    const frontRow = G.reihen.find(r => r.sup.key === 'F');
    seiten.push({ key: 'vorne', name: 'Traufseite vorne', len: G.L, posts: frontRow ? frontRow.st.map(s => ({ s: s.s, w: H.steher.b, ref: s })) : [], top: () => G.zU(0), ftop: () => F.zTop - F.h });
    if (G.typ !== 'anbau') {
      const back = G.reihen.find(r => r.sup.key === (G.typ === 'pult' ? 'H' : 'FR'));
      const yb = G.B, zb = G.typ === 'pult' ? G.zU(G.B) : G.zU(0), bs = back ? back.sup : F;
      if (back) seiten.push({ key: 'hinten', name: G.typ === 'pult' ? 'Hohe Seite hinten' : 'Traufseite hinten', len: G.L, posts: back.st.map(s => ({ s: s.s, w: H.steher.b, ref: s })), top: () => zb, ftop: () => bs.zTop - bs.h, yb });
    }
    // Giebel: Steher der ersten bzw. letzten Stelle jeder Reihe
    const roofTop = y => G.typ === 'sattel' ? G.zU(Math.min(y, G.B - y)) : G.zU(y);
    const gLen = G.B;
    ['links', 'rechts'].forEach(k => {
      const posts = G.reihen.map(r => ({ s: r.yc, w: H.steher.h, ref: k === 'links' ? r.st[0] : r.st[r.st.length - 1] }));
      if (G.typ === 'anbau') posts.push({ s: gLen, w: 0, wand: true });
      const pf = G.sups.filter(s => s.neu).map(s => [s.y0, s.y1]);
      seiten.push({ key: k, name: 'Giebelseite ' + k, len: gLen, posts, top: roofTop, ftop: s => roofTop(s) - H.riegel.h / G.cs, giebel: true, pf });
    });
  }
  const nTeile = { wand: [], riegel: [], sturz: [], giebel: [], schwelle: [] };
  const zBoard = [];
  for (const sd of seiten) {
    if (!v[sd.key]) continue;
    const out = { key: sd.key, name: sd.name, len: sd.len, bretter: [], deckel: [], flaeche: 0, staender: [], riegel: [], tuer: null };
    let posts = sd.posts.map(q => ({ ...q })).sort((a, b) => a.s - b.s);
    // Tür
    if (v.tuerSeite === sd.key) {
      const mc = sd.len / 2 + (+v.tuerPos || 0), d0 = mc - v.tuerB / 2, d1 = mc + v.tuerB / 2;
      out.tuer = { d0, d1, h: v.tuerH };
      if (posts.some(q => q.ref && q.s + q.w / 2 > d0 && q.s - q.w / 2 < d1)) M.warn.push(`In der Türöffnung auf der ${sd.name} steht ein Steher – Tür verschieben.`);
      posts = posts.filter(q => q.wand || q.s + q.w / 2 < d0 - 2 || q.s - q.w / 2 > d1 + 2 || q.ref);
      posts.push({ s: d0 - H.staender.b / 2, w: H.staender.b, neu: 'Türständer' }, { s: d1 + H.staender.b / 2, w: H.staender.b, neu: 'Türständer' });
      posts.sort((a, b) => a.s - b.s);
      if (zB + v.tuerH > sd.ftop(mc) - 5) M.warn.push(`Tür auf der ${sd.name} ist höher als die Wand.`);
    }
    // Ränder sicherstellen
    if (!posts.length || posts[0].s - posts[0].w / 2 > 15) posts.unshift({ s: H.staender.b / 2, w: H.staender.b, neu: 'Wandständer' });
    const last = posts[posts.length - 1];
    if (!last.wand && last.s + last.w / 2 < sd.len - 15) posts.push({ s: sd.len - H.staender.b / 2, w: H.staender.b, neu: 'Wandständer' });
    // Lücken füllen
    const filled = [posts[0]];
    for (let i = 1; i < posts.length; i++) {
      const a = filled[filled.length - 1], b = posts[i];
      const gap = (b.s - b.w / 2) - (a.s + a.w / 2);
      const inDoor = out.tuer && a.neu === 'Türständer' && b.neu === 'Türständer';
      if (gap > v.staenderMax && !inDoor) {
        const n = Math.ceil(gap / v.staenderMax) - 1, step = (b.s - a.s) / (n + 1);
        for (let j = 1; j <= n; j++) {
          const s = a.s + j * step;
          if (out.tuer && s > out.tuer.d0 - 5 && s < out.tuer.d1 + 5) continue;
          filled.push({ s, w: H.staender.b, neu: 'Wandständer' });
        }
      }
      filled.push(b);
    }
    posts = filled;
    posts.filter(q => q.neu).forEach(q => {
      const hi = Math.max(sd.ftop(q.s - q.w / 2), sd.ftop(q.s + q.w / 2));
      out.staender.push({ name: q.neu, len: hi - zB, s: q.s, schraeg: sd.giebel && G.typ !== 'walm' });
    });
    // Riegel
    for (let i = 1; i < posts.length; i++) {
      const a = posts[i - 1], b = posts[i];
      const s0 = a.s + a.w / 2, s1 = b.s - b.w / 2, l = s1 - s0;
      if (l < 5) continue;
      const topMin = Math.min(sd.ftop(s0), sd.ftop(s1));
      const tuerFeld = out.tuer && s0 >= out.tuer.d0 - 1 && s1 <= out.tuer.d1 + 1;
      for (let z = zB + v.riegelAbst; z + H.riegel.h < topMin - 8; z += v.riegelAbst) {
        if (tuerFeld && z < zB + v.tuerH + 10) continue;
        out.riegel.push({ len: l, z, s0, s1 });
        [a, b].forEach(q => q.ref && q.ref.marks && q.ref.marks.push({ t: 'Riegel ' + sd.name, z }));
      }
      if (tuerFeld) out.riegel.push({ len: l, z: zB + v.tuerH, s0, s1, sturz: true });
    }
    // Giebelriegel (schräg) zwischen Pfetten
    if (sd.giebel && G.typ !== 'walm') {
      const ivs = sd.pf.slice().sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < ivs.length; i++) {
        const y0 = ivs[i - 1][1], y1 = ivs[i][0];
        if (y1 - y0 < 10) continue;
        const ridge = G.typ === 'sattel' && y0 < G.B / 2 && y1 > G.B / 2;
        if (ridge) { out.riegel.push({ len: (G.B / 2 - y0) / G.cs, giebel: true }, { len: (y1 - G.B / 2) / G.cs, giebel: true }); }
        else out.riegel.push({ len: (y1 - y0) / G.cs, giebel: true });
      }
      if (G.typ === 'anbau') {
        const W = G.sups.find(s => s.key === 'W'), F = G.sups[0];
        if (W && !W.neu && G.B - F.y1 > 10) out.riegel.push({ len: (G.B - F.y1) / G.cs, giebel: true, bisWand: true });
      }
    }
    // Schwelle quer (Giebel) bei Schwelle
    if (o.schwelle && sd.giebel) {
      const rs = posts.filter(q => q.ref || q.wand);
      for (let i = 1; i < rs.length; i++) {
        const l = (rs[i].s - rs[i].w / 2) - (rs[i - 1].s + rs[i - 1].w / 2);
        if (l > 10) nTeile.schwelle.push(l);
      }
    }
    // Bretter
    const gap = v.deckel - 2 * v.ueberl;
    if (gap <= 0) M.warn.push('Deckleiste ist zu schmal für die Überlappung.');
    const pitch = v.brett + Math.max(gap, 0.5);
    const n = Math.ceil((sd.len + gap) / pitch);
    let flaeche = 0;
    for (let i = 0; i < n; i++) {
      const s0 = i * pitch, s1 = Math.min(s0 + v.brett, sd.len);
      if (s1 - s0 < 3) continue;
      const top = Math.max(sd.top(s0), sd.top(s1));
      let bot = zClad;
      if (out.tuer && s0 >= out.tuer.d0 && s1 <= out.tuer.d1) bot = zB + v.tuerH;
      const l = top - bot;
      if (l > 5) out.bretter.push(l);
      if (i < n - 1) {
        const t0 = s1, t1 = Math.min(s1 + Math.max(gap, 0.5), sd.len);
        if (t1 - t0 > 0.4) {
          const dtop = Math.max(sd.top(t0 - v.ueberl), sd.top(Math.min(t1 + v.ueberl, sd.len)));
          const dbot = out.tuer && t0 >= out.tuer.d0 && t1 <= out.tuer.d1 ? zB + v.tuerH : zClad;
          if (dtop - dbot > 5) out.deckel.push(dtop - dbot);
        }
      }
    }
    for (let i = 0; i < 200; i++) { const s = (i + 0.5) * sd.len / 200; flaeche += (sd.top(s) - zClad) * sd.len / 200; }
    if (out.tuer) flaeche -= v.tuerB * (zB + v.tuerH - zClad);
    out.flaeche = flaeche / 10000;
    M.verk.seiten.push(out);
    out.staender.forEach(q => nTeile.wand.push(q));
    out.riegel.forEach(q => (q.giebel ? nTeile.giebel : q.sturz ? nTeile.sturz : nTeile.riegel).push(q.len));
  }
  M.verk.n = nTeile;
  M.verk.flaeche = M.verk.seiten.reduce((a, s) => a + s.flaeche, 0);
}

/* ---------- Bauteile & Abbundpläne ---------- */
function bauteile(p, M) {
  const g = p.geo, o = p.opt, H = p.holz, G = M.geo, parts = M.parts;
  const z = o.zapfen, S = H.sparren, ST = H.steher, P = H.pfette, K = H.kopfband;
  const zd = Math.max(2, Math.round(Math.min(ST.b, ST.h) / 3)), zb = Math.max(4, ST.b - 2);
  const add = (q) => { parts.push(q); return q; };

  // Kopfbänder
  let kb = null;
  if (o.kb) {
    let a = o.kbA;
    const eMin = Math.min(...G.reihen.filter(r => r.st.length > 1).map(r => r.st[0].e).concat([1e9]));
    if (2 * a + ST.b > eMin - 10) { a = Math.max(20, (eMin - ST.b - 10) / 2); M.warn.push(`Kopfbänder auf ${f1(a)} cm Ausladung gekürzt (Steher zu eng).`); }
    kb = kopfband(a, o.kbW, K.h, z);
  }
  G.kb = kb; G.zap = { z, zd, zb, sx: ST.b, sy: ST.h };
  const kbList = [];
  G.reihen.forEach(r => r.st.forEach((s, i) => {
    if (!kb) return;
    const dirs = [];
    if (r.quer) { dirs.push(-1, 1); }
    else { if (i > 0) dirs.push(-1); if (i < r.st.length - 1) dirs.push(1); }
    if (G.typ === 'walm' && !r.quer && r.key !== 'first' && (i === 0 || i === r.st.length - 1)) s.eckeKb = true;
    dirs.forEach(d => { kbList.push({ r, s, d }); s.marks.push({ t: 'Kopfband', kb: true, d }); });
    if (s.eckeKb) { kbList.push({ r, s, d: 0, quer: true }); s.marks.push({ t: 'Kopfband quer', kb: true, d: 0 }); }
  }));

  // Kopfbänder in der Ansicht von vorn
  if (kb) {
    const fr = G.typ === 'walm' ? G.reihen.find(r => r.key === 'vorne') : G.reihen[0];
    kbList.filter(k => fr && k.r === fr && !k.quer).forEach(k => {
      const xf = k.s.s + k.d * ST.b / 2, zk = k.s.zKopf;
      M.front.push({ k: 'holz', cls: 'steher', pts: [[xf + k.d * kb.a, zk], [xf + k.d * (kb.a - kb.lenP), zk], [xf, zk - kb.bv + kb.lenS], [xf, zk - kb.bv]] });
    });
  }

  // ---- Sparren
  if (G.typ === 'walm') {
    sparrenPart(add, 'Normalsparren', G.common.length * 2, S, G.sp, M, 'lange Seiten, inkl. Anfallsparren');
    sparrenPart(add, 'Walm-Mittelsparren', 2, S, G.wm, M, 'Kopf lotrecht gegen die Anfallsparren');
    const ths = deg(Math.atan(G.cs));
    G.schifter.forEach(t => {
      const d = (S.b / 2) / G.cs;
      const q = sparrenPart(add, 'Schifter ' + t.k, 8, S, t, M, `4× links, 4× rechts geschmiegt · Kopf: Lot + Backenschmiege ${f1(ths)}° aus dem Winkel, kurze und lange Spitze siehe Backenschmiege` + (t.auflage ? '' : ' · liegt nicht auf der Pfette, am Grat befestigen'));
      q.marks.push({ t: 'Backenschmiege Kopf', von: t.uk - d, bis: t.uk + d, info: `${f1(ths)}° aus dem Winkel auf der Oberseite` });
    });
    const gr = G.gr, thg = deg(Math.atan(Math.cos(G.be)));
    const q = sparrenPart(add, 'Gratsparren', 4, H.grat, gr, M, `Neigung ${f1(deg(G.be))}° · Fuß und Kopf mit Doppelschmiege ${f1(thg)}° aus dem Winkel · Abgratung ${f1(G.delta)}° (${f1(G.abgratLot)} cm lotrecht)`);
    const kl = gr.kerven[0];
    if (kl && !kl.fehlt) q.marks.push({ t: 'Klaue Seitenflächen', von: kl.uP + (H.grat.b / 2) / Math.cos(G.be), bis: kl.uS, info: 'Lotfläche in den Seitenflächen weiter zum Kopf' });
  } else {
    sparrenPart(add, 'Sparren', G.sxs.length * (G.typ === 'sattel' ? 2 : 1), S, G.sp, M, G.typ === 'sattel' ? 'beide Dachseiten gleich' : '');
  }

  // ---- Pfetten
  const pfettenMarks = (x0, len, rowSt, spX, along) => {
    const mk = [];
    (spX || []).forEach((x, i) => { const u = x - x0; if (u > -S.b && u < len + S.b) mk.push({ t: 'Sparren ' + (i + 1), von: Math.max(0, u - S.b / 2), bis: Math.min(len, u + S.b / 2), info: 'Lage auf der Pfette', tick: true }); });
    (rowSt || []).forEach((s, i) => {
      const u = s.s - x0, w = along === 'y' ? ST.h : ST.b, zbw = Math.max(4, w - 2);
      mk.push({ t: 'Zapfenloch Steher ' + (i + 1), von: u - zbw / 2, bis: u + zbw / 2, info: `${zd} breit, ${z + 1} tief` });
    });
    kbList.filter(k => rowSt && rowSt.includes(k.s) && !k.quer).forEach(k => {
      const u = k.s.s - x0, w = along === 'y' ? ST.h : ST.b, f = u + k.d * w / 2;
      const a0 = f + k.d * (kb.a - kb.lenP), a1 = f + k.d * kb.a;
      mk.push({ t: 'Zapfenloch Kopfband', von: Math.min(a0, a1), bis: Math.max(a0, a1), info: `${Math.round(K.b / 3)} breit, ${z + 1} tief, schräg` });
    });
    return mk.sort((a, b) => a.von - b.von);
  };
  const pfetteParts = (name, dims, len, marks, count, extra) => {
    const st = marks.filter(m => /Steher/.test(m.t)).map(m => (m.von + m.bis) / 2);
    const ps = teile(len, o.maxHolz, o.blatt, st);
    if (extra && extra.ecke) { ps[0].l = extra.ecke.l; ps[ps.length - 1].r = extra.ecke.r; ps[0].eckL = true; ps[ps.length - 1].eckR = true; }
    if (ps.some(q => q.zuLang)) M.warn.push(`${name}: ${f1(len)} cm ist länger als die max. Holzlänge.`);
    ps.forEach((q, i) => {
      const l = q.x1 - q.x0, mk = [];
      if (q.l) mk.push({ t: q.l.weg === 'unten' ? 'Blatt (untere Hälfte weg)' : 'Blatt (obere Hälfte weg)', von: 0, bis: q.l.l, info: `${f1(dims.h / 2)} tief` + (q.eckL ? ' – Eckblatt' : ' – Stoß') });
      marks.forEach(m => { if (m.bis > q.x0 + 0.01 && m.von < q.x1 - 0.01) mk.push({ ...m, von: Math.max(0, m.von - q.x0), bis: Math.min(l, m.bis - q.x0) }); });
      if (q.r) mk.push({ t: q.r.weg === 'unten' ? 'Blatt (untere Hälfte weg)' : 'Blatt (obere Hälfte weg)', von: l - q.r.l, bis: l, info: `${f1(dims.h / 2)} tief` + (q.eckR ? ' – Eckblatt' : ' – Stoß') });
      add({ gruppe: 'Pfetten', name: ps.length > 1 ? `${name} Teil ${i + 1}` : name, stk: count || 1, b: dims.b, h: dims.h, len: l, marks: mk.sort((a, b) => a.von - b.von),
        form: { typ: 'balken', outline: balkenUmriss(l, dims.h, q.l, q.r) }, hinweis: 'Maße ab Pfettenanfang (0), Sparrenlage auf der Oberseite anreißen' });
    });
  };
  if (G.typ === 'walm') {
    const vorn = G.reihen.find(r => r.key === 'vorne'), lks = G.reihen.find(r => r.key === 'links');
    const spLong = G.common.concat(G.schifter.map(t => t.x), G.schifter.map(t => G.L - t.x)).sort((a, b) => a - b);
    const spEnd = [G.B / 2].concat(G.schifter.map(t => G.B / 2 - t.k * G.e), G.schifter.map(t => G.B / 2 + t.k * G.e)).sort((a, b) => a - b);
    const eck = { l: P.b };
    pfetteParts('Fußpfette lang', P, G.L, pfettenMarks(0, G.L, vorn.st, spLong, 'x'), 2, { ecke: { l: { l: eck.l, weg: 'unten' }, r: { l: eck.l, weg: 'unten' } } });
    const endSt = [{ s: ST.b / 2, marks: [] }].concat(lks.st, [{ s: G.B - ST.b / 2, marks: [] }]);
    const mkEnd = pfettenMarks(0, G.B, endSt, spEnd, 'y');
    if (kb && kbList.some(k => k.quer)) {
      const f0 = vorn.yc + ST.h / 2, f1b = G.B - vorn.yc - ST.h / 2;
      mkEnd.push({ t: 'Zapfenloch Kopfband', von: f0 + kb.a - kb.lenP, bis: f0 + kb.a, info: `${Math.round(K.b / 3)} breit, ${z + 1} tief, schräg` },
        { t: 'Zapfenloch Kopfband', von: f1b - kb.a, bis: f1b - kb.a + kb.lenP, info: `${Math.round(K.b / 3)} breit, ${z + 1} tief, schräg` });
      mkEnd.sort((a, b) => a.von - b.von);
    }
    pfetteParts('Fußpfette Walmseite', P, G.B, mkEnd, 2, { ecke: { l: { l: eck.l, weg: 'oben' }, r: { l: eck.l, weg: 'oben' } } });
    const fr = G.reihen.find(r => r.key === 'first');
    pfetteParts(G.L - 2 * G.c < 40 ? 'Firstklotz (Zeltdach-Spitze)' : 'Firstpfette', H.firstpfette, G.L - 2 * G.c, pfettenMarks(G.c, G.L - 2 * G.c, fr ? fr.st : [], G.common, 'x'), 1);
  } else {
    const Lp = g.L + 2 * g.ueOrt;
    G.sups.filter(s => s.neu).forEach(s => {
      const row = G.reihen.find(r => r.sup === s);
      const dims = s.first ? H.firstpfette : s.key === 'W' ? H.wandpfette : P;
      pfetteParts(ohneSeite(s.name), dims, Lp, pfettenMarks(G.xPf0, Lp, row ? row.st : [], G.sxs, 'x'), 1);
    });
  }

  // ---- Steher
  const stGroups = [];
  G.reihen.forEach(r => r.st.forEach(s => {
    const zFuss = s.zFuss, zKopf = s.zKopf, net = zKopf - zFuss, zu = o.schwelle ? z : 0, len = net + z + zu;
    const mk = [];
    if (zu) mk.push({ t: 'Zapfen Fuß', von: 0, bis: zu, info: `${zd} dick, ${Math.max(4, s.sx - 2)} breit` });
    else mk.push({ t: 'Fuß: Pfostenträger', von: 0, bis: 0, info: `Unterkante auf ${f1(zFuss)} über ±0` });
    const toU = zz => zz - zFuss + zu;
    s.marks.filter(m => m.kb).forEach(m => {
      if (!kb) return;
      const u1 = toU(zKopf - kb.bv), u0 = u1 + kb.lenS;
      mk.push({ t: m.d === 0 ? 'Zapfenloch Kopfband (quer)' : 'Zapfenloch Kopfband', von: Math.min(u0, u1), bis: Math.max(u0, u1), info: `${Math.round(K.b / 3)} breit, ${z + 1} tief, schräg` });
    });
    s.marks.filter(m => m.z !== undefined).forEach(m => mk.push({ t: m.t, von: toU(m.z), bis: toU(m.z + H.riegel.h), info: 'Riegel anschließen' }));
    mk.push({ t: 'Zapfen Kopf', von: len - z, bis: len, info: `${zd} dick, ${Math.max(4, s.sx - 2)} breit` });
    mk.sort((a, b) => a.von - b.von);
    stGroups.push({ gruppe: 'Steher', name: s.name, stk: 1, b: ST.b, h: ST.h, len, marks: mk, form: { typ: 'steher', zu, zo: z, zd }, hinweis: 'Maße ab Fuß (0)' });
  }));
  gruppiere(stGroups).forEach(add);

  // ---- Kopfbänder
  if (kb && kbList.length) {
    const t = o.kbW * D, sh1 = K.h / Math.tan(t), sh2 = K.h * Math.tan(t), Lo = kb.Lout;
    const out = [[z, 0], [z + Lo, 0], [z + Lo - sh2, K.h], [z + sh1, K.h]];
    const ten = (x0, x1, dir) => [0.18, 0.82].map(f => [x0 + (x1 - x0) * f, K.h * f]).concat([0.82, 0.18].map(f => [x0 + (x1 - x0) * f + dir * z, K.h * f]));
    add({ gruppe: 'Kopfbänder', name: 'Kopfband', stk: kbList.length, b: K.b, h: K.h, len: Lo + 2 * z, marks: [
      { t: 'Zapfen Pfettenseite', von: 0, bis: z, info: `${Math.round(K.b / 3)} dick` },
      { t: 'Schulter Pfettenseite', von: z, bis: z + sh1, info: `lange Kante bei ${f1(z)}, kurze bei ${f1(z + sh1)} · ${f1(o.kbW)}° zur Achse` },
      { t: 'Schulter Steherseite', von: z + Lo - sh2, bis: z + Lo, info: `kurze Kante bei ${f1(z + Lo - sh2)}, lange bei ${f1(z + Lo)} · ${f1(90 - o.kbW)}° zur Achse` },
      { t: 'Zapfen Steherseite', von: z + Lo, bis: 2 * z + Lo, info: `${Math.round(K.b / 3)} dick` }],
      form: { typ: 'kopfband', outline: out, tenons: [ten(z, z + sh1, -1), ten(z + Lo, z + Lo - sh2, 1)] },
      hinweis: `Lange Kante ${f1(Lo)}, kurze Kante ${f1(kb.Lin)} (Schulter bis Schulter) · Ausladung ${f1(kb.a)} waagrecht, ${f1(kb.bv)} senkrecht` });
  }

  // ---- Schwellen
  if (o.schwelle) {
    const SW = H.schwelle;
    if (G.typ === 'walm') {
      const vorn = G.reihen.find(r => r.key === 'vorne'), lks = G.reihen.find(r => r.key === 'links');
      const mkL = vorn.st.map((s, i) => ({ t: 'Zapfenloch Steher ' + (i + 1), von: s.s - zb / 2, bis: s.s + zb / 2, info: `${zd} breit, ${z + 1} tief` }));
      const endSt = [{ s: ST.b / 2 }].concat(lks.st, [{ s: G.B - ST.b / 2 }]);
      const mkE = endSt.map((s, i) => ({ t: 'Zapfenloch Steher ' + (i + 1), von: s.s - zb / 2, bis: s.s + zb / 2, info: `${zd} breit, ${z + 1} tief` }));
      pfetteParts('Schwelle lang', SW, G.L, mkL, 2, { ecke: { l: { l: SW.b, weg: 'oben' }, r: { l: SW.b, weg: 'oben' } } });
      pfetteParts('Schwelle Walmseite', SW, G.B, mkE, 2, { ecke: { l: { l: SW.b, weg: 'unten' }, r: { l: SW.b, weg: 'unten' } } });
      M.parts.filter(q => /^Schwelle/.test(q.name)).forEach(q => q.gruppe = 'Schwellen');
    } else {
      G.reihen.forEach(r => {
        const mk = r.st.map((s, i) => ({ t: 'Zapfenloch Steher ' + (i + 1), von: s.s - zb / 2, bis: s.s + zb / 2, info: `${zd} breit, ${z + 1} tief` }));
        pfetteParts('Schwelle ' + ohneSeite(r.sup.name).replace('Firstpfette', 'First').replace('pfette', ''), SW, g.L, mk, 1);
      });
      M.parts.filter(q => /^Schwelle/.test(q.name)).forEach(q => { q.gruppe = 'Schwellen'; q.hinweis = 'Maße ab Schwellenanfang (0), Schwellenanker ca. alle 1 m'; });
    }
    const qs = (M.verk.n.schwelle || []);
    if (qs.length) gruppiereLaengen(qs).forEach(([l, n]) => add({ gruppe: 'Schwellen', name: 'Schwelle Giebel (zwischen Stehern)', stk: n, b: SW.b, h: SW.h, len: l, marks: [], form: { typ: 'balken', outline: balkenUmriss(l, SW.h) } }));
  }

  // ---- Verkleidungs-Unterkonstruktion
  const vn = M.verk.n, R = H.riegel, SD = H.staender;
  const einfach = (gr, name, list, d, note) => gruppiereLaengen(list).forEach(([l, n]) => add({ gruppe: gr, name, stk: n, b: d.b, h: d.h, len: l, marks: [], form: { typ: 'balken', outline: balkenUmriss(l, d.h) }, hinweis: note || '' }));
  einfach('Verkleidung', 'Riegel', vn.riegel, R, 'lichtes Maß zwischen den Stehern');
  einfach('Verkleidung', 'Türsturz', vn.sturz, R, 'über der Türöffnung');
  einfach('Verkleidung', 'Giebelriegel schräg', vn.giebel, R, `oben unter den Sparren, Enden lotrecht (${f1(g.neigung)}°)`);
  const ws = {};
  vn.wand.forEach(q => { (ws[q.name] = ws[q.name] || []).push(q.len); });
  Object.keys(ws).forEach(k => einfach('Verkleidung', k, ws[k], SD, k === 'Wandständer' ? 'von Schwelle/Fußpunkt bis Pfette bzw. Giebelriegel' : 'seitlich der Türöffnung'));
  M.parts = gruppiere(M.parts);
}

const ohneSeite = n => n.replace(/ (links|rechts)$/, '');

function sparrenPart(add, name, stk, d, t, M, note) {
  return add({ gruppe: /Grat/.test(name) ? 'Gratsparren' : 'Sparren', name, stk, b: d.b, h: d.h, len: t.len, uk: t.uk, off: t.off, sparren: true, marks: t.marks.slice(), form: { typ: 'sparren', outline: t.outline }, hinweis: 'Maße an der Unterkante (UK) ab Sparrenfuß (0)' + (note ? ' · ' + note : '') });
}

function gruppiere(list) {
  const map = new Map();
  list.forEach(q => {
    const key = q.name + '|' + q.b + '|' + q.h + '|' + r1(q.len) + '|' + q.marks.map(m => m.t + r1(m.von) + r1(m.bis)).join(',');
    if (map.has(key)) map.get(key).stk += q.stk; else map.set(key, { ...q });
  });
  return [...map.values()];
}
function gruppiereLaengen(list) {
  const m = new Map();
  list.forEach(l => { const k = Math.ceil(l * 10 - 1e-6) / 10; m.set(k, (m.get(k) || 0) + 1); });
  return [...m.entries()].sort((a, b) => b[0] - a[0]);
}

/* ---------- Lattung & Ziegel ---------- */
function lattung(p, M) {
  const l = p.latt, g = p.geo, G = M.geo;
  if (!l.aktiv || !G) { M.latt = null; return; }
  const cs = G.cs, flaechen = [];
  const zg = ziegelWerte(l.ziegel, g.neigung);
  if (zg && zg.rdn && g.neigung < zg.rdn - 1e-9) M.warn.push(`Dachneigung ${f1(g.neigung)}° liegt unter der Regeldachneigung ${zg.rdn}° von ${zg.n} – Zusatzmaßnahmen nach Herstellerangabe nötig (z. B. Unterdeckung).`);
  if (G.typ === 'walm') {
    const ok = (G.B / 2 + g.ueTraufe) / cs;
    flaechen.push({ name: 'Traufseiten (lange Seiten)', stk: 2, ok, reihe: s => (G.L + 2 * g.ueTraufe) - 2 * s * cs, oben: 'First' });
    flaechen.push({ name: 'Walmseiten', stk: 2, ok, reihe: s => (G.B + 2 * g.ueTraufe) - 2 * s * cs, oben: 'Spitze' });
  } else {
    const okLen = (G.yH - G.yL) / cs, Lr = g.L + 2 * g.ueOrt;
    flaechen.push({ name: G.typ === 'sattel' ? 'Dachseiten' : 'Dachfläche', stk: G.typ === 'sattel' ? 2 : 1, ok: okLen, reihe: () => Lr, oben: G.typ === 'sattel' ? 'First' : G.typ === 'anbau' ? 'Anschluss' : 'Pultabschluss' });
  }
  const res = { flaechen: [], latteLfm: 0, ziegel: 0, first: 0, grat: 0, pult: 0, ortgang: 0, konterLfm: 0 };
  flaechen.forEach(f => {
    const rest = f.ok - l.erste - l.letzte;
    const o = { name: f.name, stk: f.stk, ok: f.ok, oben: f.oben };
    if (rest <= 0) { M.warn.push('Dachfläche zu kurz für die Lattung.'); res.flaechen.push(o); return; }
    let n = Math.max(1, Math.ceil(rest / l.lwMax - 1e-9)), lw = rest / n;
    o.passt = lw >= l.lwMin - 1e-9;
    if (!o.passt) {
      const plus = n * l.lwMin - rest, minus = rest - (n - 1) * l.lwMax;
      o.vorschlag = { plus, plusH: plus * cs, minus, minusH: minus * cs, n };
      M.warn.push(`Lattweite passt nicht genau (${f1(lw)} cm): Traufüberstand um ${f1(plus * cs)} cm verlängern oder um ${f1(minus * cs)} cm kürzen.`);
    }
    o.n = n; o.lw = lw; o.reihen = [];
    for (let k = 0; k <= n; k++) { const s = l.erste + k * lw; o.reihen.push({ s, len: f.reihe(s) }); }
    o.latteLfm = o.reihen.reduce((a, r) => a + Math.max(0, r.len), 0) / 100 * f.stk;
    o.ziegel = o.reihen.reduce((a, r) => a + Math.max(0, Math.ceil(r.len / l.deckbreite)), 0) * f.stk;
    res.latteLfm += o.latteLfm; res.ziegel += o.ziegel;
    if (G.typ !== 'walm' && l.ortgang) res.ortgang += (n + 1) * 2 * f.stk;
    res.flaechen.push(o);
  });
  if (G.typ === 'sattel') res.first = Math.ceil((g.L + 2 * g.ueOrt) / l.firstDeck);
  if (G.typ === 'pult') res.pult = Math.ceil((g.L + 2 * g.ueOrt) / l.deckbreite);
  if (G.typ === 'walm') {
    res.first = Math.ceil(Math.max(0, G.xB - G.xA) / l.firstDeck);
    const gratOk = R2 * (G.B / 2 + g.ueTraufe) / Math.cos(G.be);
    res.grat = 4 * Math.ceil(gratOk / l.firstDeck);
  }
  // Konterlatten: Summe der Sparrenlängen
  res.konterLfm = M.parts.filter(q => q.gruppe === 'Sparren').reduce((a, q) => a + (q.uk || q.len) * q.stk, 0) / 100;
  M.latt = res;
}

/* ---------- Holzliste & Kosten ---------- */
function kosten(p, M) {
  const o = p.opt, pr = p.preis, v = p.verk;
  const rund = Math.max(1, +o.runden || 1);
  const reihenfolge = ['Sparren', 'Gratsparren', 'Pfetten', 'Steher', 'Kopfbänder', 'Schwellen', 'Verkleidung'];
  M.parts.sort((a, b) => reihenfolge.indexOf(a.gruppe) - reihenfolge.indexOf(b.gruppe));
  M.parts.forEach((q, i) => { q.pos = i + 1; q.bestell = Math.ceil((q.len + (+o.zugabe || 0)) / rund - 1e-9) * rund; q.m3 = q.b * q.h * q.bestell * q.stk / 1e6; q.lfm = q.bestell * q.stk / 100; });
  const m3 = M.parts.reduce((a, q) => a + q.m3, 0);
  const k = { posten: [] };
  const post = (t, menge, einheit, preis) => { if (menge > 0) k.posten.push({ t, menge, einheit, preis, summe: menge * preis }); };
  post('Konstruktionsholz', m3, 'm³', pr.holz);
  if (M.latt) {
    post('Dachlatten ' + p.latt.latte.h + '/' + p.latt.latte.b, M.latt.latteLfm * 1.05, 'lfm', pr.latte);
    post('Konterlatten ' + p.latt.konter.h + '/' + p.latt.konter.b, M.latt.konterLfm * 1.05, 'lfm', pr.konter);
    post('Dachziegel', M.latt.ziegel, 'Stk', pr.ziegel);
    post('First-/Gratziegel', M.latt.first + M.latt.grat, 'Stk', pr.first);
    post('Pultabschlussziegel', M.latt.pult, 'Stk', pr.first);
    post('Ortgangziegel', M.latt.ortgang, 'Stk', pr.first);
  }
  if (M.verk.flaeche > 0) post('Boden-Deckel-Schalung', M.verk.flaeche * 1.1, 'm²', pr.schalung);
  if (pr.klein > 0) post('Verbindungsmittel / Kleinteile', 1, 'pauschal', pr.klein);
  k.netto = k.posten.reduce((a, x) => a + x.summe, 0);
  k.mwst = k.netto * (pr.mwst || 0) / 100; k.brutto = k.netto + k.mwst; k.m3 = m3;
  // Schalung Stückliste
  const br = [], dl = [];
  M.verk.seiten.forEach(s => { br.push(...s.bretter); dl.push(...s.deckel); });
  M.verk.bretter = gruppiereLaengen(br); M.verk.deckel = gruppiereLaengen(dl);
  M.kosten = k;
}

/* Anreißplan umrechnen: Bezugskante UK/OK und Anfang Traufe/First (nur Sparren-Bauteile).
   Intern liegen alle Marken an der UK ab Sparrenfuß. */
function anreiss(part, kante, start) {
  if (!part.sparren || (kante === 'UK' && start === 'traufe')) return part;
  const uk = part.uk, off = part.off, ok = kante === 'OK';
  const pos = u => start === 'traufe' ? u - (ok ? off : 0) : (ok ? uk + off : uk) - u;
  const marks = part.marks.map(m => {
    if (/Lotschnitt/.test(m.t)) {
      const fuss = /^Fuß/.test(m.t), uE = ok ? (fuss ? off : uk + off) : (fuss ? 0 : uk), uG = ok ? (fuss ? 0 : uk) : (fuss ? off : uk + off);
      const p0 = pos(uE), pG = pos(uG), w = (m.info.match(/· (.*)$/) || [])[1];
      const andere = (ok ? 'UK' : 'OK') + (pG < -0.05 ? `-Ecke steht ${f1(-pG)} über den Nullpunkt hinaus` : `-Ecke bei ${f1(pG)}`);
      return { ...m, von: p0, bis: p0, info: `an ${kante} bei ${f1(p0)} · ${andere}` + (w ? ' · ' + w : '') };
    }
    const a = pos(m.von), b = pos(m.bis);
    const info = m.ecke !== undefined ? m.info.replace(/Ecke bei [-\d,]+/, 'Ecke bei ' + f1(pos(m.ecke))) : m.info;
    return { ...m, von: Math.min(a, b), bis: Math.max(a, b), info };
  }).sort((x, y) => x.von - y.von);
  const outline = part.form.outline.map(([u, v]) => [pos(u), v]);
  const was = `Maße an der ${ok ? 'Oberkante (OK)' : 'Unterkante (UK)'} ab ${start === 'traufe' ? 'Traufe/Sparrenfuß' : 'First/Sparrenkopf'} (0)`;
  return { ...part, marks, form: { ...part.form, outline }, kette: ok ? 'oben' : 'unten', hinweis: part.hinweis.replace(/^Maße an der Unterkante \(UK\) ab Sparrenfuß \(0\)/, was) };
}

const api = { TYPEN, ZIEGEL, ziegelWerte, vorlage, rechne, anreiss, verteile, kopfband, teile, f1, r1, balkenUmriss };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dach = api;
})(typeof window !== 'undefined' ? window : globalThis);
