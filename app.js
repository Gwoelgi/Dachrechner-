/* Dachrechner – Oberfläche, Projekte, PDF */
{
const KEY = 'dachrechner.v1';
const EMBED = false;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fdate = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
const fz = (v, d = 1) => (Math.round((+v || 0) * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const eur = v => (Math.round(v * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const num = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
const get = (o, k) => k.split('.').reduce((a, x) => (a == null ? a : a[x]), o);
const setK = (o, k, v) => { const ks = k.split('.'); let a = o; ks.slice(0, -1).forEach(x => { a = a[x] = a[x] || {}; }); a[ks[ks.length - 1]] = v; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { TYPEN } = Dach;

/* ---------- Speicher ---------- */
function mergeDeep(base, o) {
  for (const k in o) {
    if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && base[k] && typeof base[k] === 'object') mergeDeep(base[k], o[k]);
    else base[k] = o[k];
  }
  return base;
}
const fuellen = p => { const neu = !(p.latt && 'ziegel' in p.latt); const q = mergeDeep(Dach.vorlage(p.typ in TYPEN ? p.typ : 'sattel'), p); if (neu) q.latt.ziegel = ''; return q; };
function laden() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.projekte)) return d; } catch (e) {} return null; }
function speichern() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
let DB = laden() || { projekte: [], aktiv: '' };
DB.projekte = DB.projekte.map(fuellen);
function neuesProjekt(typ, name) {
  const p = Dach.vorlage(typ);
  p.id = uid(); p.info.datum = ds(new Date()); p.info.name = name || ''; p.geaendert = Date.now();
  DB.projekte.push(p); DB.aktiv = p.id; speichern();
  return p;
}
if (!DB.projekte.length) neuesProjekt('anbau', 'Beispiel Überdachung');
let P = DB.projekte.find(p => p.id === DB.aktiv) || DB.projekte[0];
DB.aktiv = P.id;
let M = Dach.rechne(P);
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

/* ---------- Symbole für Dachformen ---------- */
const ICON = {
  pult: '<svg viewBox="0 0 120 52"><path d="M10 26 110 10v6L10 32z" fill="currentColor"/><path d="M18 31v19M102 18v32" stroke="currentColor" stroke-width="4"/><path d="M4 50h112" stroke="currentColor" stroke-width="2"/></svg>',
  anbau: '<svg viewBox="0 0 120 52"><rect x="88" y="2" width="22" height="48" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M10 30 92 14v6L10 36z" fill="currentColor"/><path d="M18 35v15" stroke="currentColor" stroke-width="4"/><path d="M4 50h112" stroke="currentColor" stroke-width="2"/></svg>',
  sattel: '<svg viewBox="0 0 120 52"><path d="M8 30 60 4l52 26-4 4-48-24-48 24z" fill="currentColor"/><path d="M20 30v20M100 30v20" stroke="currentColor" stroke-width="4"/><path d="M4 50h112" stroke="currentColor" stroke-width="2"/></svg>',
  walm: '<svg viewBox="0 0 120 52"><path d="M6 32 38 6h44l32 26z" fill="currentColor"/><path d="M18 32v18M102 32v18" stroke="currentColor" stroke-width="4"/><path d="M4 50h112" stroke="currentColor" stroke-width="2"/></svg>'
};

/* ---------- Eingabefelder ---------- */
const seitenName = (p, k) => {
  if (p.typ === 'walm') return { vorne: 'Traufseite vorne', hinten: 'Traufseite hinten', links: 'Walmseite links', rechts: 'Walmseite rechts' }[k];
  if (k === 'vorne') return 'Traufseite vorne';
  if (k === 'hinten') return p.typ === 'pult' ? 'Hohe Seite hinten' : 'Traufseite hinten';
  return 'Giebelseite ' + k;
};
const seitenKeys = p => ['vorne', 'hinten', 'links', 'rechts'].filter(k => !(p.typ === 'anbau' && k === 'hinten'));
const anyVerk = p => seitenKeys(p).some(k => p.verk[k]);
const tuer = p => anyVerk(p) && !!p.verk.tuerSeite;
const la = p => !!p.latt.aktiv;
const SEK = [
  { id: 'proj', t: 'Projekt & Schriftfeld', f: [
    { k: 'info.name', l: 'Bauvorhaben / Projektname', t: 'text' }, { k: 'info.kunde', l: 'Kunde', t: 'text' }, { k: 'info.ort', l: 'Ort / Adresse', t: 'text' },
    { k: 'info.zeichner', l: 'Zeichner', t: 'text' }, { k: 'info.firma', l: 'Firma', t: 'text' }, { k: 'info.planNr', l: 'Plan-Nr.', t: 'text' }, { k: 'info.datum', l: 'Datum', t: 'date' }] },
  { id: 'mass', t: 'Hauptmaße', f: [
    { k: 'geo.L', l: 'Länge (Traufseite)', u: 'cm', h: p => p.typ === 'walm' ? 'Außenkante bis Außenkante Fußpfetten' : 'Außenkante erster bis letzter Steher' },
    { k: 'geo.B', l: 'Breite', u: 'cm', h: p => p.typ === 'anbau' ? 'Außenkante Mauer bis Außenkante Pfette/Schwelle' : 'Außenkante bis Außenkante Pfetten' },
    { k: 'geo.neigung', l: 'Dachneigung', u: '°' },
    { k: 'geo.hoehe', l: p => p.typ === 'anbau' ? (p.geo.wand === 'neu' ? 'OK Wandpfette' : 'OK Bestandspfette') : 'OK Fußpfette', u: 'cm', h: () => 'über Boden ±0' },
    { k: 'geo.sockel', l: 'OK Sockel / Fundament', u: 'cm', h: () => 'über Boden ±0' },
    { k: 'geo.wand', l: 'Oberes Auflager', t: 'sel', o: () => [['bestand', 'Vorhandene Pfette auf der Mauer'], ['neu', 'Neue Wandpfette an der Wand']], if: p => p.typ === 'anbau' },
    { k: 'geo.mauer', l: 'Mauerdicke', u: 'cm', if: p => p.typ === 'anbau' && p.geo.wand === 'bestand', h: () => 'Pfette liegt mittig auf der Mauer' }] },
  { id: 'ueb', t: 'Überstände', f: [
    { k: 'geo.ueTraufe', l: 'Traufüberstand', u: 'cm', h: () => 'waagrecht ab Außenkante Pfette' },
    { k: 'geo.ueOrt', l: 'Ortgangüberstand', u: 'cm', if: p => p.typ !== 'walm', h: () => 'je Giebelseite bis Außenkante Sparren' },
    { k: 'geo.ueHoch', l: 'Überstand hohe Seite', u: 'cm', if: p => p.typ === 'pult' },
    { k: 'geo.ueOben', l: 'Sparren über Bestandspfette hinaus', u: 'cm', if: p => p.typ === 'anbau' && p.geo.wand === 'bestand', h: () => 'ab Hinterkante Pfette, zum Verschrauben' }] },
  { id: 'holz', t: 'Hölzer (Breite / Höhe in cm)', f: [
    { k: 'holz.sparren', l: 'Sparren', t: 'bh' },
    { k: 'holz.pfette', l: p => p.typ === 'pult' ? 'Pfetten' : 'Fuß- und Mittelpfette', t: 'bh' },
    { k: 'holz.firstpfette', l: 'Firstpfette', t: 'bh', if: p => p.typ === 'sattel' || p.typ === 'walm' },
    { k: 'holz.wandpfette', l: p => p.geo.wand === 'neu' ? 'Wandpfette' : 'Bestandspfette', t: 'bh', if: p => p.typ === 'anbau' },
    { k: 'holz.grat', l: 'Gratsparren', t: 'bh', if: p => p.typ === 'walm' },
    { k: 'holz.steher', l: 'Steher', t: 'bh' },
    { k: 'holz.schwelle', l: 'Schwelle', t: 'bh', if: p => p.opt.schwelle },
    { k: 'holz.kopfband', l: 'Kopfbänder', t: 'bh', if: p => p.opt.kb },
    { k: 'holz.riegel', l: 'Riegel (Verkleidung)', t: 'bh', if: anyVerk },
    { k: 'holz.staender', l: 'Wand- und Türständer', t: 'bh', if: anyVerk }] },
  { id: 'kon', t: 'Konstruktion', f: [
    { k: 'opt.eMax', l: 'Sparrenabstand max.', u: 'cm' },
    { k: 'opt.stMax', l: 'Steherabstand max.', u: 'cm', h: () => 'Achse bis Achse' },
    { k: 'opt.mittel', l: p => p.typ === 'pult' ? 'Mittelpfetten' : 'Mittelpfette je Seite', t: 'sel', o: p => p.typ === 'pult' ? [[0, 'keine'], [1, '1'], [2, '2'], [3, '3']] : [[0, 'keine'], [1, 'ja']], if: p => p.typ === 'pult' || p.typ === 'sattel', n: true },
    { k: 'opt.firstSteher', l: 'Firstpfette auf Stehern', t: 'chk', if: p => p.typ === 'sattel' || p.typ === 'walm' },
    { k: 'opt.steherLage', l: 'Lage der Außensteher', t: 'sel', o: () => [['mittig', 'mittig unter der Pfette'], ['aussen', 'außenbündig mit der Pfette']] },
    { k: 'opt.schwelle', l: 'Schwelle (Fußholz) unter den Stehern', t: 'chk' },
    { k: 'opt.fuss', l: 'Steherfuß über Sockel (Pfostenträger)', u: 'cm', if: p => !p.opt.schwelle },
    { k: 'opt.kerve', l: 'Kerventiefe lotrecht', u: 'cm', h: () => '0 = automatisch, höchstens ¼ der Sparrenhöhe' },
    { k: 'opt.zapfen', l: 'Zapfenlänge', u: 'cm' },
    { k: 'opt.kb', l: 'Kopfbänder an den Stehern', t: 'chk' },
    { k: 'opt.kbA', l: 'Kopfband-Ausladung', u: 'cm', if: p => p.opt.kb, h: () => 'waagrecht ab Steher, lange Kante' },
    { k: 'opt.kbW', l: 'Kopfband-Winkel', u: '°', if: p => p.opt.kb },
    { k: 'opt.maxHolz', l: 'Max. Holzlänge', u: 'cm', h: () => 'längere Pfetten bekommen einen Blattstoß über einem Steher' },
    { k: 'opt.blatt', l: 'Blattlänge am Stoß', u: 'cm' },
    { k: 'opt.sparrenMax', l: 'Hinweis ab freier Sparrenlänge', u: 'cm' },
    { k: 'opt.runden', l: 'Bestelllänge aufrunden auf', u: 'cm' },
    { k: 'opt.zugabe', l: 'Zugabe je Stück', u: 'cm' }] },
  { id: 'latt', t: 'Lattung & Ziegel', f: [
    { k: 'latt.aktiv', l: 'Lattung und Ziegel berechnen', t: 'chk' },
    { k: 'latt.ziegel', l: 'Ziegel', t: 'sel', if: la, o: p => [['', 'Eigene Werte eingeben']].concat(Dach.ZIEGEL.map(z => { const w = Dach.ziegelWerte(z.id, p.geo.neigung); return [z.id, `${z.h} – ${z.n} (${fz(w.lwMin)}–${fz(w.lwMax)} / ${fz(z.db)})`]; })), h: () => 'Lattweite und Deckbreite laut Hersteller (ca.) – an den gelieferten Ziegeln prüfen' },
    { k: 'latt.lwMin', l: 'Lattweite min.', u: 'cm', if: la }, { k: 'latt.lwMax', l: 'Lattweite max.', u: 'cm', if: la },
    { k: 'latt.erste', l: 'Sparrenende bis OK 1. Latte', u: 'cm', if: la, h: () => 'entlang der Dachfläche, laut Ziegelhersteller' },
    { k: 'latt.letzte', l: p => p.typ === 'sattel' || p.typ === 'walm' ? 'OK letzte Latte bis First' : 'OK letzte Latte bis Sparrenende oben', u: 'cm', if: la },
    { k: 'latt.deckbreite', l: 'Ziegel-Deckbreite', u: 'cm', if: la },
    { k: 'latt.firstDeck', l: 'First-/Gratziegel Deckmaß', u: 'cm', if: la },
    { k: 'latt.latte', l: 'Dachlatte', t: 'bh', if: la }, { k: 'latt.konter', l: 'Konterlatte', t: 'bh', if: la },
    { k: 'latt.ortgang', l: 'Ortgangziegel mitzählen', t: 'chk', if: p => la(p) && p.typ !== 'walm' }] },
  { id: 'verk', t: 'Verkleidung', f: [
    { k: 'verk.vorne', l: p => seitenName(p, 'vorne') + ' verkleiden', t: 'chk' },
    { k: 'verk.hinten', l: p => seitenName(p, 'hinten') + ' verkleiden', t: 'chk', if: p => p.typ !== 'anbau' },
    { k: 'verk.links', l: p => seitenName(p, 'links') + ' verkleiden', t: 'chk' },
    { k: 'verk.rechts', l: p => seitenName(p, 'rechts') + ' verkleiden', t: 'chk' },
    { k: 'verk.tuerSeite', l: 'Tür', t: 'sel', o: p => [['', 'keine Tür']].concat(seitenKeys(p).filter(k => p.verk[k]).map(k => [k, 'in ' + seitenName(p, k)])), if: anyVerk },
    { k: 'verk.tuerB', l: 'Türöffnung Breite', u: 'cm', if: tuer }, { k: 'verk.tuerH', l: 'Türöffnung Höhe', u: 'cm', if: tuer, h: () => 'ab Schwelle bzw. Steherfuß' },
    { k: 'verk.tuerPos', l: 'Tür aus der Mitte verschoben', u: 'cm', if: tuer, h: () => '+ nach rechts, − nach links' },
    { k: 'verk.brett', l: 'Bodenbrett Breite', u: 'cm', if: anyVerk }, { k: 'verk.deckel', l: 'Deckleiste Breite', u: 'cm', if: anyVerk },
    { k: 'verk.ueberl', l: 'Überdeckung je Seite', u: 'cm', if: anyVerk }, { k: 'verk.dicke', l: 'Brettstärke', u: 'cm', if: anyVerk },
    { k: 'verk.riegelAbst', l: 'Riegelabstand senkrecht', u: 'cm', if: anyVerk }, { k: 'verk.staenderMax', l: 'Ständerabstand max.', u: 'cm', if: anyVerk }] },
  { id: 'preis', t: 'Preise', f: [
    { k: 'preis.holz', l: 'Konstruktionsholz', u: '€/m³' }, { k: 'preis.latte', l: 'Dachlatten', u: '€/lfm' }, { k: 'preis.konter', l: 'Konterlatten', u: '€/lfm' },
    { k: 'preis.schalung', l: 'Schalung', u: '€/m²' }, { k: 'preis.ziegel', l: 'Dachziegel', u: '€/Stk' }, { k: 'preis.first', l: 'First-, Grat-, Ortgangziegel', u: '€/Stk' },
    { k: 'preis.klein', l: 'Kleinteile pauschal', u: '€' }, { k: 'preis.mwst', l: 'MwSt.', u: '%' }] }
];
const offen = new Set(['mass']);
const lbl = (f, p) => typeof f.l === 'function' ? f.l(p) : f.l;
const zahl = v => (typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : esc(v));

function renderForm() {
  const p = P, idOf = k => 'f_' + k.replace(/\./g, '_');
  $('#eForm').innerHTML = SEK.map(s => {
    const fs = s.f.filter(f => !f.if || f.if(p));
    if (!fs.length) return '';
    return `<details class="sec" data-s="${s.id}"${offen.has(s.id) ? ' open' : ''}><summary>${esc(s.t)}</summary><div class="fg">` + fs.map(f => {
      const v = get(p, f.k), id = idOf(f.k), h = f.h ? `<small>${esc(f.h(p))}</small>` : '';
      if (f.t === 'chk') return `<label class="chk"><input type="checkbox" id="${id}" data-k="${f.k}"${v ? ' checked' : ''}> ${esc(lbl(f, p))}</label>`;
      if (f.t === 'sel') return `<div class="f"><label for="${id}">${esc(lbl(f, p))}</label><select id="${id}" data-k="${f.k}"${f.n ? ' data-n="1"' : ''}>${f.o(p).map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>${h}</div>`;
      if (f.t === 'text' || f.t === 'date') return `<div class="f"><label for="${id}">${esc(lbl(f, p))}</label><input id="${id}" type="${f.t}" data-k="${f.k}" data-s="1" value="${esc(v || '')}">${h}</div>`;
      if (f.t === 'bh') return `<div class="f"><label for="${id}_b">${esc(lbl(f, p))}</label><div class="bh"><input id="${id}_b" inputmode="decimal" data-k="${f.k}.b" value="${zahl(v.b)}" aria-label="${esc(lbl(f, p))} Breite"><span>/</span><input inputmode="decimal" data-k="${f.k}.h" value="${zahl(v.h)}" aria-label="${esc(lbl(f, p))} Höhe"><span>cm</span></div>${h}</div>`;
      return `<div class="f"><label for="${id}">${esc(lbl(f, p))}</label><div class="in"><input id="${id}" inputmode="decimal" data-k="${f.k}" value="${zahl(v)}"><span>${esc(f.u || '')}</span></div>${h}</div>`;
    }).join('') + `</div></details>`;
  }).join('');
}
$('#eForm').addEventListener('toggle', e => { const d = e.target.closest('details'); if (d) d.open ? offen.add(d.dataset.s) : offen.delete(d.dataset.s); }, true);
$('#eForm').addEventListener('submit', e => e.preventDefault());
$('#eForm').addEventListener('input', e => {
  const el = e.target, k = el.dataset.k; if (!k) return;
  if (el.type === 'checkbox' || el.tagName === 'SELECT') return;
  setK(P, k, el.dataset.s ? el.value : num(el.value));
  if (/^latt\.(lwMin|lwMax|deckbreite)$/.test(k) && P.latt.ziegel) { P.latt.ziegel = ''; const z = $('#f_latt_ziegel'); if (z) z.value = ''; }
  if (k === 'geo.neigung' && P.latt.ziegel) ziegelSetzen(false);
  geaendert();
});
function ziegelSetzen(neuZeichnen) {
  const w = Dach.ziegelWerte(P.latt.ziegel, P.geo.neigung); if (!w) return;
  P.latt.lwMin = w.lwMin; P.latt.lwMax = w.lwMax; P.latt.deckbreite = w.db;
  if (!neuZeichnen) [['lwMin', w.lwMin], ['lwMax', w.lwMax], ['deckbreite', w.db]].forEach(([k, v]) => { const el = $('#f_latt_' + k); if (el && document.activeElement !== el) el.value = zahl(v); });
}
$('#eForm').addEventListener('change', e => {
  const el = e.target, k = el.dataset.k; if (!k) return;
  if (el.type === 'checkbox') setK(P, k, el.checked);
  else if (el.tagName === 'SELECT') setK(P, k, el.dataset.n ? num(el.value) : el.value);
  else return;
  if (k === 'verk.tuerSeite' || /^verk\.(vorne|hinten|links|rechts)$/.test(k)) { if (P.verk.tuerSeite && !P.verk[P.verk.tuerSeite]) P.verk.tuerSeite = ''; }
  if (k === 'latt.ziegel') ziegelSetzen(true);
  geaendert(true); renderForm();
});

let tm = null, dirty = true;
function geaendert(sofort) {
  P.geaendert = Date.now(); speichern();
  clearTimeout(tm);
  tm = setTimeout(() => { M = Dach.rechne(P); dirty = true; renderSumme(); kopf(); }, sofort ? 0 : 250);
}

function renderTypen(el, sel) {
  el.innerHTML = Object.keys(TYPEN).map(t => `<button class="typ" data-act="${el.id === 'pNeu' ? 'neu' : 'typ'}" data-typ="${t}" aria-pressed="${t === sel}">${ICON[t]}<b>${esc(TYPEN[t])}</b></button>`).join('');
}
function renderSumme() {
  const f = Object.fromEntries(M.fakten || []);
  const pick = ['Sparren', 'Sparrenlänge', 'Gratsparren', 'OK Fußpfette', 'Firsthöhe (OK Sparren)', 'Höchster Punkt (OK Sparren)', 'Traufe (UK Sparren am Ende)'].filter(k => f[k]);
  const holz = M.kosten ? fz(M.kosten.m3, 2) + ' m³' : '';
  $('#eSum').innerHTML = pick.slice(0, 5).map(k => `<div><small>${esc(k)}</small><b>${esc(f[k])}</b></div>`).join('')
    + (holz ? `<div><small>Holz gesamt</small><b>${holz}</b></div>` : '') + (M.kosten ? `<div><small>Material netto</small><b>${eur(M.kosten.netto)}</b></div>` : '');
  $('#eWarn').innerHTML = (M.fehler ? `<div class="err">${esc(M.fehler)}</div>` : '') + (M.warn || []).map(w => `<div class="warn">${esc(w)}</div>`).join('');
}
function kopf() {
  $('#hProj').textContent = (P.info.name || TYPEN[P.typ]) + (P.info.kunde ? ' · ' + P.info.kunde : '');
}

/* ---------- Projekte ---------- */
function renderProjekte() {
  const list = DB.projekte.slice().sort((a, b) => (b.geaendert || 0) - (a.geaendert || 0));
  $('#pList').innerHTML = list.map(p => {
    const d = new Date(p.geaendert || Date.now());
    const sub = [p.info.kunde, p.info.ort, TYPEN[p.typ], `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`].filter(Boolean).join(' · ');
    return `<div class="proj${p.id === P.id ? ' on' : ''}"><button class="l" data-act="open" data-id="${esc(p.id)}"><b>${esc(p.info.name || 'Ohne Namen')}</b><small>${esc(sub)}</small></button><div class="act"><button class="ib" data-act="kopie" data-id="${esc(p.id)}">Kopie</button><button class="ib" data-act="loesch" data-id="${esc(p.id)}" aria-label="Löschen">✕</button></div></div>`;
  }).join('');
  renderTypen($('#pNeu'), '');
}
function oeffne(id) {
  const p = DB.projekte.find(x => x.id === id); if (!p) return;
  P = p; DB.aktiv = id; speichern(); M = Dach.rechne(P); dirty = true; kopf(); zeige('eing');
}

/* ---------- Pläne ---------- */
function renderPlaene() {
  const W = 270;
  const views = [['sec', 'Schnitt', 150], ['plan', 'Draufsicht', 175], ['front', 'Ansicht Traufseite', 130]];
  $('#zAns').innerHTML = M.fehler ? `<div class="err">${esc(M.fehler)}</div>` : views.map(([a, t, h]) => `<div class="zcard">${Plan.ansicht(M, a, W, h, t).svg()}</div>`).join('');
  $('#zVerb').innerHTML = M.fehler ? '' : Plan.details(M).map(d => `<div class="dcard"><div class="zcard">${d.Z.svg()}</div><ul>${d.info.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', P.anr[b.dataset.k] === b.dataset.v));
  const alle = (M.parts || []).map(q => Dach.anreiss(q, P.anr.kante, P.anr.start));
  const parts = alle.filter(q => q.marks.length), ohne = alle.filter(q => !q.marks.length);
  $('#zChips').innerHTML = parts.map((q, i) => `<a href="#teil-${i}">${esc(q.name)}</a>`).join('') + (ohne.length ? '<a href="#teil-rest">Weitere Zuschnitte</a>' : '');
  $('#zParts').innerHTML = parts.map((q, i) => `<div class="part" id="teil-${i}"><h3>${esc(q.name)} <small>${q.stk} Stk · ${q.b}/${q.h} · ${fz(q.len)} cm</small></h3>
    <div class="zcard">${Plan.bauteil(q, W, 64).svg()}</div>
    ${q.marks.length ? `<ul class="mk">${q.marks.map(m => `<li><span>${esc(m.t)}</span><b class="num">${fz(m.von)}${Math.abs(m.bis - m.von) > 0.05 ? ' – ' + fz(m.bis) : ''}</b>${m.info ? `<small>${esc(m.info)}</small>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="hint">${esc(q.hinweis || '')}</p></div>`).join('')
    + (ohne.length ? `<div class="part" id="teil-rest"><h3>Weitere Zuschnitte <small>gerade Schnitte, ohne Anreißen</small></h3><ul class="mk">${ohne.map(q => `<li><span>${esc(q.name)} · ${q.stk} Stk · ${q.b}/${q.h}</span><b class="num">${fz(q.len)}</b>${q.hinweis ? `<small>${esc(q.hinweis)}</small>` : ''}</li>`).join('')}</ul></div>` : '');
}
document.addEventListener('click', e => { const z = e.target.closest('.zcard'); if (z && !e.target.closest('a,button')) z.classList.toggle('zoom'); });

/* ---------- Listen ---------- */
// Holzliste: gleiche Hölzer (Name, Querschnitt, Länge) zusammenfassen, Positionen merken
function holzliste() {
  const m = new Map();
  (M.parts || []).forEach(q => {
    const k = q.name + '|' + q.b + '|' + q.h + '|' + fz(q.len);
    if (!m.has(k)) m.set(k, { ...q, pos: String(q.pos), stk: 0, lfm: 0, m3: 0, ps: [] });
    const r = m.get(k); r.stk += q.stk; r.lfm += q.lfm; r.m3 += q.m3; r.ps.push(q.pos);
  });
  return [...m.values()].map(r => ({ ...r, pos: r.ps.length > 1 ? r.ps[0] + '–' + r.ps[r.ps.length - 1] : String(r.ps[0]) }));
}
function renderListen() {
  if (M.fehler) { $('#lHolz').innerHTML = `<div class="err">${esc(M.fehler)}</div>`; return; }
  const ps = holzliste();
  $('#lHolz').innerHTML = `<ul class="mk">` + ps.map(q => `<li><span><b class="num">${q.pos}</b>&nbsp; ${esc(q.name)} <em>${q.stk} Stk · ${q.b}/${q.h}</em></span><b class="num">${fz(q.len)}</b><small>bestellen ${q.bestell} cm · ${fz(q.lfm, 2)} lfm · ${fz(q.m3, 3)} m³</small></li>`).join('')
    + `</ul><div class="tot"><span>${ps.reduce((a, q) => a + q.stk, 0)} Teile · ${fz(ps.reduce((a, q) => a + q.lfm, 0), 1)} lfm</span><b class="num">${fz(M.kosten.m3, 3)} m³</b></div><p class="hint">Rechts: Länge über alles in cm inkl. Zapfen. Bestellen = aufgerundet.</p>`;
  // Lattung
  const L = M.latt;
  $('#lLatt').innerHTML = !L ? '<p class="hint">Lattung ist ausgeschaltet.</p>' : L.flaechen.map(f => `<div class="card"><h3>${esc(f.name)}${f.stk > 1 ? ' (' + f.stk + '×)' : ''}</h3>
      <p class="num">Länge Dachfläche ${fz(f.ok)} cm · <b>${f.n ? f.n + 1 : '–'} Lattenreihen, Lattweite ${f.lw ? fz(f.lw, 2) : '–'} cm</b></p>
      ${f.passt === false ? `<div class="warn">Lattweite liegt außerhalb ${fz(P.latt.lwMin)}–${fz(P.latt.lwMax)} cm. Traufüberstand um <b>${fz(f.vorschlag.plusH)} cm verlängern</b> oder um <b>${fz(f.vorschlag.minusH)} cm kürzen</b>, dann geht es genau auf.</div>` : ''}
      ${f.reihen ? `<p class="hint">Lattenplan, Oberkante Latte ab Sparrenende (0) entlang der Dachfläche:</p><p class="num" style="line-height:1.9">${f.reihen.map((r, i) => `<b>${i + 1}:</b>&nbsp;${fz(r.s)}`).join(' &nbsp; ')}</p>` : ''}</div>`).join('')
    + `<table class="tbl"><tbody><tr><td>Dachlatten</td><td class="r">${fz(L.latteLfm)} lfm</td></tr><tr><td>Konterlatten</td><td class="r">${fz(L.konterLfm)} lfm</td></tr><tr><td>Dachziegel</td><td class="r">${L.ziegel} Stk</td></tr>`
    + (L.first ? `<tr><td>Firstziegel</td><td class="r">${L.first} Stk</td></tr>` : '') + (L.grat ? `<tr><td>Gratziegel</td><td class="r">${L.grat} Stk</td></tr>` : '')
    + (L.pult ? `<tr><td>Pultabschlussziegel</td><td class="r">${L.pult} Stk</td></tr>` : '') + (L.ortgang ? `<tr><td>Ortgangziegel</td><td class="r">${L.ortgang} Stk</td></tr>` : '') + `</tbody></table><p class="hint">Ohne Verschnitt. Ziegelanzahl je Reihe aufgerundet.</p>`;
  // Verkleidung
  const V = M.verk;
  $('#lVerk').innerHTML = !V.seiten.length ? '<p class="hint">Keine Seite zum Verkleiden gewählt (Eingabe → Verkleidung).</p>'
    : V.seiten.map(s => `<div class="card"><h3>${esc(s.name)}</h3><p class="num">Fläche ${fz(s.flaeche, 2)} m² · ${s.bretter.length} Bodenbretter · ${s.deckel.length} Deckleisten${s.tuer ? ` · Tür ${fz(s.tuer.d1 - s.tuer.d0, 0)} × ${fz(s.tuer.h, 0)}` : ''}</p></div>`).join('')
      + `<h3>Zuschnitt Bodenbretter ${P.verk.brett} cm</h3><p class="num">${V.bretter.map(([l, n]) => `${n}× ${fz(l)}`).join(' · ')}</p>`
      + `<h3>Zuschnitt Deckleisten ${P.verk.deckel} cm</h3><p class="num">${V.deckel.map(([l, n]) => `${n}× ${fz(l)}`).join(' · ')}</p>`
      + `<p class="hint">Riegel, Wandständer, Türständer und Giebelriegel stehen in der Holzliste. Gesamtfläche ${fz(V.flaeche, 2)} m².</p>`;
  // Kosten
  const K = M.kosten;
  $('#lKost').innerHTML = `<ul class="mk">` + K.posten.map(x => `<li><span>${esc(x.t)}</span><b class="num">${eur(x.summe)}</b><small>${fz(x.menge, x.einheit === 'm³' ? 3 : x.einheit === 'Stk' || x.einheit === 'pauschal' ? 0 : 1)} ${esc(x.einheit)} × ${eur(x.preis)}</small></li>`).join('')
    + `</ul><div class="tot"><span>Netto</span><b class="num">${eur(K.netto)}</b></div><div class="tot sm"><span>MwSt. ${fz(P.preis.mwst, 0)} %</span><b class="num">${eur(K.mwst)}</b></div><div class="tot"><span>Gesamt</span><b class="num">${eur(K.brutto)}</b></div><p class="hint">Latten +5 %, Schalung +10 % Verschnitt. Preise unter Eingabe → Preise.</p>`;
}

/* ---------- Ansichten ---------- */
let tab = 'eing';
function zeige(t) {
  tab = t;
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + t);
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === t));
  if (t === 'proj') renderProjekte();
  if (t === 'eing') { renderTypen($('#eTyp'), P.typ); renderSumme(); renderForm(); }
  if (t === 'plan' || t === 'list') { if (dirty || !$('#zAns').innerHTML) { renderPlaene(); renderListen(); dirty = false; } }
  if (t === 'pdf') { libs().catch(() => {}); $('#xInfo').textContent = M.fehler ? M.fehler : `${(M.parts || []).length} Bauteile, ${fz(M.kosten ? M.kosten.m3 : 0, 2)} m³ Holz`; }
  window.scrollTo(0, 0);
}

/* ---------- PDF ---------- */
let libP = null;
const libsOk = () => !!(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API.autoTable);
function eins(srcs, ok) {
  return srcs.reduce((p, src) => p.catch(() => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok() ? res() : rej(); s.onerror = rej; document.head.appendChild(s); })), Promise.reject());
}
function libs() {
  if (libsOk()) return Promise.resolve();
  return libP ||= eins(['jspdf.umd.min.js', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'], () => !!window.jspdf)
    .then(() => eins(['jspdf.plugin.autotable.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'], libsOk))
    .catch(e => { libP = null; throw e; });
}
const pdfTxt = s => String(s ?? '').replace(/[–—]/g, '-').replace(/≈/g, 'ca.').replace(/[„“”]/g, '"').replace(/−/g, '-');

function baueePdf(opt) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = 297, H = 210, inhalt = [];
  const tblStil = { theme: 'grid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.4, lineColor: [205, 205, 200], lineWidth: 0.15, textColor: [21, 21, 21] },
    headStyles: { fillColor: [21, 21, 21], textColor: [255, 255, 255], fontStyle: 'bold' }, alternateRowStyles: { fillColor: [247, 247, 244] }, margin: { left: 10, right: 10, top: 16, bottom: 46 } };
  let first = true;
  const seite = titel => { if (!first) doc.addPage(); first = false; inhalt.push(titel); ueberschrift(titel); return 16; };
  const ueberschrift = t => { doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(21, 21, 21); doc.text(pdfTxt(t), 10, 13); };
  const tabelle = (o) => doc.autoTable({ ...tblStil, ...o, didDrawPage: d => { if (d.pageNumber > 1 && doc.internal.getNumberOfPages() > inhalt.length) { inhalt.push(inhalt[inhalt.length - 1]); } } });

  if (opt.ueb) {
    seite('Übersicht - ' + TYPEN[P.typ]);
    doc.setFontSize(9);
    let y = 22;
    (M.fakten || []).forEach(([k, v]) => { doc.setFont('helvetica', 'normal'); doc.setTextColor(95, 95, 90); doc.text(pdfTxt(k), 10, y); doc.setTextColor(21, 21, 21); doc.setFont('helvetica', 'bold'); doc.text(doc.splitTextToSize(pdfTxt(v), 48), 52, y); y += 6.2 * Math.max(1, doc.splitTextToSize(pdfTxt(v), 48).length); });
    if ((M.warn || []).length) {
      y += 3; doc.setFont('helvetica', 'bold'); doc.setTextColor(200, 35, 27); doc.text('Hinweise', 10, y); y += 5; doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(21, 21, 21);
      M.warn.forEach(w => { const l = doc.splitTextToSize('- ' + pdfTxt(w), 88); if (y + l.length * 3.8 < 200) { doc.text(l, 10, y); y += l.length * 3.8 + 1; } });
    }
    Plan.ansicht(M, 'plan', 187, 152, 'Draufsicht').pdf(doc, 100, 14);
  }
  if (opt.ans) {
    seite('Schnitt und Ansicht');
    Plan.ansicht(M, 'sec', 138, 150, 'Schnitt').pdf(doc, 8, 16);
    Plan.ansicht(M, 'front', 138, 150, 'Ansicht Traufseite').pdf(doc, 150, 16);
  }
  if (opt.holz) {
    seite('Holzliste');
    tabelle({ startY: 18, head: [['Pos', 'Bauteil', 'Stk', 'b/h', 'Länge über alles', 'Bestelllänge', 'lfm', 'm³']],
      body: holzliste().map(q => [pdfTxt(q.pos), pdfTxt(q.name), q.stk, q.b + '/' + q.h, fz(q.len), q.bestell, fz(q.lfm, 2), fz(q.m3, 3)]),
      foot: [['', 'Summe', M.parts.reduce((a, q) => a + q.stk, 0), '', '', '', fz(M.parts.reduce((a, q) => a + q.lfm, 0), 2), fz(M.kosten.m3, 3)]],
      footStyles: { fillColor: [242, 195, 0], textColor: [21, 21, 21], fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 14 }, 2: { halign: 'right', cellWidth: 12 }, 3: { halign: 'right', cellWidth: 16 }, 4: { halign: 'right', cellWidth: 30 }, 5: { halign: 'right', cellWidth: 26 }, 6: { halign: 'right', cellWidth: 18 }, 7: { halign: 'right', cellWidth: 18 } } });
  }
  if (opt.latt) {
    let y = seite('Lattung, Verkleidung und Kosten') + 2;
    const L = M.latt;
    if (L) {
      const body = [];
      L.flaechen.forEach(f => body.push([pdfTxt(f.name) + (f.stk > 1 ? ` (${f.stk}x)` : ''), fz(f.ok), f.n ? f.n + 1 : '-', f.lw ? fz(f.lw, 2) : '-', f.reihen ? f.reihen.map(r => fz(r.s)).join('  ') : '', f.passt === false ? `Überstand +${fz(f.vorschlag.plusH)} / -${fz(f.vorschlag.minusH)}` : 'passt']));
      tabelle({ startY: y, head: [['Fläche', 'Länge', 'Reihen', 'Lattweite', 'Lattenplan OK Latte ab Sparrenende (0)', 'Lattweite']], body, columnStyles: { 1: { halign: 'right', cellWidth: 16 }, 2: { halign: 'right', cellWidth: 14 }, 3: { halign: 'right', cellWidth: 18 }, 5: { cellWidth: 34 } } });
      y = doc.lastAutoTable.finalY + 4;
      tabelle({ startY: y, head: [['Material', 'Menge']], tableWidth: 110, body: [['Dachlatten', fz(L.latteLfm) + ' lfm'], ['Konterlatten', fz(L.konterLfm) + ' lfm'], ['Dachziegel', L.ziegel + ' Stk']].concat(L.first ? [['Firstziegel', L.first + ' Stk']] : [], L.grat ? [['Gratziegel', L.grat + ' Stk']] : [], L.pult ? [['Pultabschlussziegel', L.pult + ' Stk']] : [], L.ortgang ? [['Ortgangziegel', L.ortgang + ' Stk']] : []), columnStyles: { 1: { halign: 'right' } } });
      y = doc.lastAutoTable.finalY + 4;
    }
    const V = M.verk;
    if (V.seiten.length) {
      tabelle({ startY: y, head: [['Verkleidung', 'Fläche m²', 'Bodenbretter', 'Deckleisten', 'Tür']], body: V.seiten.map(s => [pdfTxt(s.name), fz(s.flaeche, 2), s.bretter.length, s.deckel.length, s.tuer ? fz(s.tuer.d1 - s.tuer.d0, 0) + ' x ' + fz(s.tuer.h, 0) : '']) });
      y = doc.lastAutoTable.finalY + 2;
      tabelle({ startY: y, head: [[`Zuschnitt Bodenbretter ${P.verk.brett} cm`, `Zuschnitt Deckleisten ${P.verk.deckel} cm`]], body: [[V.bretter.map(([l, n]) => `${n}x ${fz(l)}`).join(', '), V.deckel.map(([l, n]) => `${n}x ${fz(l)}`).join(', ')]] });
      y = doc.lastAutoTable.finalY + 4;
    }
    const K = M.kosten;
    tabelle({ startY: y, head: [['Kosten (Material)', 'Menge', 'Preis', 'Summe']], tableWidth: 150, body: K.posten.map(x => [pdfTxt(x.t), fz(x.menge, x.einheit === 'm³' ? 3 : x.einheit === 'Stk' || x.einheit === 'pauschal' ? 0 : 1) + ' ' + x.einheit, eur(x.preis), eur(x.summe)]),
      foot: [['Netto', '', '', eur(K.netto)], [`MwSt. ${fz(P.preis.mwst, 0)} %`, '', '', eur(K.mwst)], ['Gesamt', '', '', eur(K.brutto)]], footStyles: { fillColor: [242, 195, 0], textColor: [21, 21, 21], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } } });
  }
  if (opt.verb) {
    const ds = Plan.details(M, 136, 60);
    for (let i = 0; i < ds.length; i += 4) {
      seite('Verbindungsdetails');
      ds.slice(i, i + 4).forEach((d, j) => {
        const x = 10 + (j % 2) * 141, y = 16 + Math.floor(j / 2) * 76;
        doc.setDrawColor(205, 205, 200); doc.setLineWidth(0.2); doc.rect(x - 1, y - 1, 138, 74);
        d.Z.pdf(doc, x, y);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor(40, 40, 38);
        d.info.forEach((t, k) => doc.text(doc.splitTextToSize(pdfTxt(t), 134)[0], x + 1, y + 61.5 + k * 3.3));
      });
    }
  }
  if (opt.abb) {
    let y = seite('Abbundpläne');
    const anrTxt = `Sparren: Maße an der ${P.anr.kante === 'OK' ? 'Oberkante' : 'Unterkante'} ab ${P.anr.start === 'first' ? 'First' : 'Traufe'} (0)`;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(95, 95, 90); doc.text(pdfTxt(anrTxt), 287, 13, { align: 'right' });
    const alle = M.parts.map(q => Dach.anreiss(q, P.anr.kante, P.anr.start));
    const mit = alle.filter(q => q.marks.length), ohne = alle.filter(q => !q.marks.length);
    mit.forEach(q => {
      const rows = q.marks.length, need = 38 + (rows + 1) * 3.7 + 10;
      if (y + need > 166 && y > 20) y = seite('Abbundpläne');
      Plan.bauteil(q, 277, 38).pdf(doc, 10, y);
      y += 38;
      tabelle({ startY: y, head: [['Anreißen (Maße ab 0)', 'von', 'bis', 'Hinweis']], body: q.marks.map(m => [pdfTxt(m.t), fz(m.von), fz(m.bis), pdfTxt(m.info || '')]),
        styles: { ...tblStil.styles, fontSize: 7, cellPadding: 0.8 }, columnStyles: { 0: { cellWidth: 62 }, 1: { halign: 'right', cellWidth: 18 }, 2: { halign: 'right', cellWidth: 18 } } });
      y = doc.lastAutoTable.finalY;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(95, 95, 90);
      const hl = doc.splitTextToSize(pdfTxt(q.hinweis || ''), 277);
      if (hl.length && y + 4 < 166) { doc.text(hl, 10, y + 3.4); y += hl.length * 3.1 + 1; }
      y += 5;
    });
    if (ohne.length) {
      if (y + 20 > 166) y = seite('Abbundpläne');
      tabelle({ startY: y, head: [['Weitere Zuschnitte (gerade, ohne Anreißen)', 'Stk', 'b/h', 'Länge', 'Hinweis']], body: ohne.map(q => [pdfTxt(q.name), q.stk, q.b + '/' + q.h, fz(q.len), pdfTxt(q.hinweis || '')]),
        columnStyles: { 1: { halign: 'right', cellWidth: 12 }, 2: { halign: 'right', cellWidth: 16 }, 3: { halign: 'right', cellWidth: 20 } } });
    }
  }
  // Rahmen, Schriftfeld, Fußzeile auf jeder Seite
  const n = doc.internal.getNumberOfPages(), I = P.info;
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setDrawColor(21, 21, 21); doc.setLineWidth(0.4); doc.rect(6, 6, W - 12, H - 12);
    const sx = W - 6 - 128, sy = H - 6 - 36, sw = 128;
    doc.setFillColor(255, 255, 255); doc.rect(sx, sy, sw, 36, 'FD');
    doc.setFillColor(242, 195, 0); doc.rect(sx, sy, sw, 7, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(21, 21, 21); doc.text(pdfTxt(I.firma || ' '), sx + 2.5, sy + 4.9);
    const zellen = [['Bauvorhaben', I.name], ['Kunde', I.kunde], ['Ort', I.ort], ['Zeichner', I.zeichner], ['Inhalt', inhalt[i - 1] || ''], ['Datum', fdate(I.datum)], ['Plan-Nr.', I.planNr], ['Blatt', `${i} von ${n}`]];
    doc.setLineWidth(0.2);
    zellen.forEach(([k, v], j) => {
      const col = j % 2, row = Math.floor(j / 2), cx = sx + col * sw / 2, cy = sy + 7 + row * 7.25;
      doc.rect(cx, cy, sw / 2, 7.25);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(5.8); doc.setTextColor(110, 110, 105); doc.text(k, cx + 1.6, cy + 2.4);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(pdfTxt(v || '-'), sw / 2 - 3)[0], cx + 1.6, cy + 6.1);
    });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(110, 110, 105);
    doc.text(pdfTxt(`Alle Maße in cm · Höhen über Boden ±0 · ${TYPEN[P.typ]} · Maße vor dem Abbund prüfen · ersetzt keine Statik`), 9, H - 8.5);
  }
  return doc.output('blob');
}

const dlP = Promise.resolve(null);
async function teilen(blob, name, mime, again) {
  if (EMBED) {
    const dl = await Promise.race([dlP, sleep(4000).then(() => null)]);
    if (dl) { try { await dl.save({ filename: name, data: blob }); return; } catch (e) { const c = e && e.code; if (c === 'declined') return; if (c === 'rate_limited') return toast('Bitte kurz warten und nochmal tippen'); } }
  }
  const file = new File([blob], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) {
      if (e && e.name === 'AbortError') return;
      if (e && e.name === 'NotAllowedError' && !again) return frage('Datei ist fertig', esc(name), [{ l: 'Teilen / Sichern', c: 'go', fn: () => teilen(blob, name, mime, true) }, { l: 'Schließen', c: 'ghost' }]);
    }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const dateiName = s => s.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim();
async function pdf() {
  if (M.fehler) return toast('Bitte zuerst die Eingabe prüfen');
  if (!libsOk()) { toast('PDF-Modul wird geladen …'); try { await libs(); } catch (e) { return toast('PDF-Modul nicht geladen – Internet prüfen'); } }
  const opt = { ueb: $('#xUeb').checked, ans: $('#xAns').checked, verb: $('#xVerb').checked, holz: $('#xHolz').checked, latt: $('#xLatt').checked, abb: $('#xAbb').checked };
  if (!Object.values(opt).some(Boolean)) return toast('Bitte mindestens einen Teil auswählen');
  let blob;
  try { blob = baueePdf(opt); } catch (e) { console.error(e); return toast('PDF konnte nicht erstellt werden'); }
  await teilen(blob, dateiName(`Dachplan ${P.info.name || TYPEN[P.typ]} ${ds(new Date())}`) + '.pdf', 'application/pdf');
}

/* ---------- Dialoge ---------- */
function oeffneSheet(html) { $('#sheet').innerHTML = html; $('#ov').classList.add('open'); document.body.classList.add('lock'); }
function schliesse() { $('#ov').classList.remove('open'); $('#sheet').innerHTML = ''; document.body.classList.remove('lock'); }
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') schliesse(); });
function frage(t, html, btns) {
  oeffneSheet(`<h3>${esc(t)}</h3><p>${html}</p><div class="vcol">${btns.map((b, i) => `<button class="btn ${b.c || 'ghost'}" data-i="${i}">${esc(b.l)}</button>`).join('')}</div>`);
  document.querySelectorAll('#sheet [data-i]').forEach(el => el.onclick = () => { schliesse(); const f = btns[+el.dataset.i].fn; f && f(); });
}
let tt = null;
function toast(msg, btn, fn) {
  const t = $('#toast'); t.innerHTML = ''; const s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
  if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { t.hidden = true; fn(); }; t.appendChild(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, btn ? 6000 : 2600);
}

/* ---------- Klicks ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'tab') zeige(b.dataset.t);
  else if (a === 'neu') { P = neuesProjekt(b.dataset.typ); M = Dach.rechne(P); dirty = true; kopf(); offen.add('proj'); offen.add('mass'); zeige('eing'); toast('Neues Projekt: ' + TYPEN[P.typ]); }
  else if (a === 'typ') { if (P.typ === b.dataset.typ) return; P.typ = b.dataset.typ; if (P.typ === 'anbau') P.verk.hinten = false; geaendert(true); renderTypen($('#eTyp'), P.typ); renderForm(); }
  else if (a === 'open') oeffne(id);
  else if (a === 'kopie') {
    const src = DB.projekte.find(x => x.id === id); if (!src) return;
    const c = JSON.parse(JSON.stringify(src)); c.id = uid(); c.info.name = (c.info.name || TYPEN[c.typ]) + ' (Kopie)'; c.geaendert = Date.now();
    DB.projekte.push(c); speichern(); renderProjekte(); toast('Kopie angelegt');
  }
  else if (a === 'loesch') {
    const src = DB.projekte.find(x => x.id === id); if (!src) return;
    frage('Projekt löschen?', `„${esc(src.info.name || TYPEN[src.typ])}“ wird von diesem Gerät gelöscht.`, [{ l: 'Löschen', c: 'del', fn: () => {
      const i = DB.projekte.indexOf(src); DB.projekte.splice(i, 1);
      if (!DB.projekte.length) neuesProjekt('sattel');
      if (P === src) { P = DB.projekte[0]; DB.aktiv = P.id; M = Dach.rechne(P); dirty = true; kopf(); }
      speichern(); renderProjekte();
      toast('Projekt gelöscht', 'Rückgängig', () => { DB.projekte.push(src); speichern(); renderProjekte(); });
    } }, { l: 'Abbrechen', c: 'ghost' }]);
  }
  else if (a === 'sichern') teilen(new Blob([JSON.stringify({ app: 'dachrechner', exportiert: new Date().toISOString(), projekte: DB.projekte }, null, 1)], { type: 'application/json' }), `Dachrechner Projekte ${ds(new Date())}.json`, 'application/json');
  else if (a === 'laden') $('#pFile').click();
  else if (a === 'projDatei') teilen(new Blob([JSON.stringify({ app: 'dachrechner', projekte: [P] }, null, 1)], { type: 'application/json' }), dateiName(`Dachprojekt ${P.info.name || TYPEN[P.typ]}`) + '.json', 'application/json');
  else if (a === 'pdf') pdf();
  else if (a === 'anr') { P.anr[b.dataset.k] = b.dataset.v; P.geaendert = Date.now(); speichern(); const y = window.scrollY; renderPlaene(); window.scrollTo(0, y); }
});
$('#pFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch (x) { return toast('Datei ist keine Dachrechner-Datei'); }
  const list = Array.isArray(d.projekte) ? d.projekte : d && d.typ ? [d] : null;
  if (!list || !list.length) return toast('Keine Projekte in der Datei');
  let neu = 0, ers = 0;
  list.forEach(p => { const q = fuellen(p); if (!q.id) q.id = uid(); const i = DB.projekte.findIndex(x => x.id === q.id); if (i >= 0) { DB.projekte[i] = q; ers++; } else { DB.projekte.push(q); neu++; } });
  speichern(); P = DB.projekte.find(x => x.id === P.id) || DB.projekte[0]; M = Dach.rechne(P); dirty = true; renderProjekte(); toast(`${neu} neu, ${ers} aktualisiert`);
});

kopf(); zeige('eing');
setTimeout(() => libs().catch(() => {}), 2000);
if (!EMBED && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
