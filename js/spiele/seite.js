// Die Spiele auf dem Bildschirm. Regeln und Artemis' Züge kommen aus kern.js, gezeichnet und getippt wird hier.
// W ist ein eigener kleiner Bereich (Shadow Root), damit sich das Aussehen der Spiele und der App nicht in die Quere kommen.
import { motor } from "../auge.js";
import { SPIEL_TEILE } from "./teile.js";
import { bloeckeWelt, flipperWelt, folgeWelt, jagdWelt, schlangeWelt, taktStueck, taktWelt } from "./welten.js";
import { taktHoeren } from "./hoeren.js";
const HTML = `<main>
<h1>Spiele</h1>
<div id="laune" hidden><div id="augeHaupt"></div><div class="wort"><b id="launeTitel"></b><p class="leise" id="launeText"></p></div><button class="knopf" id="trost" hidden>Aufmuntern</button></div>
<h2 class="weg">Gegen Artemis</h2>
<div id="liste"></div>
<h2>Einstellungen</h2>
<p>Wie gut spielt Artemis?</p><p class="leise">Gilt für die Brettspiele, Memory, Lied erraten und das Punkteziel bei den Geschicklichkeitsspielen</p>
<div class="wahl" id="stufe" role="group" aria-label="Spielstärke"><button data-stufe="leicht">leicht</button><button data-stufe="normal">normal</button><button data-stufe="stark">stark</button></div>
<div class="schalter"><span>Dein Name<small id="nameJetzt"></small></span><button type="button" class="knopf" id="nameAuf">Ändern</button></div>
<label class="schalter"><span>Spiele wirken auf Artemis’ Laune<small>Gewinnen freut es. Verliert es dreimal in Folge, schmollt es ein bisschen.</small></span><input type="checkbox" id="launeAn"></label>
<label class="schalter"><span>Artemis spricht beim Spielen<small>Mit der Stimme, die du unter „Mehr“ gewählt hast.</small></span><input type="checkbox" id="stimmeAn"></label>
</main>
<section id="spiel" hidden aria-label="Spiel">
<div id="kopf"><b id="titel"></b><span id="uhr" role="timer"></span><button class="knopf" id="ton" hidden></button><button class="knopf" id="schluss">Beenden</button></div>
<div id="leute" hidden></div><div id="seiten" class="wahl" role="group" aria-label="Wer gegen wen?" hidden><button data-duell="1">Gegeneinander</button><button data-duell="">Zusammen gegen Artemis</button></div><div id="auftrag"></div><div id="platz"></div><div id="rede"><div id="augeSpiel"></div><div id="satz" aria-live="polite"></div></div><div id="stifte" hidden></div>
<div id="ende" hidden><h2></h2><p></p><div><button class="knopf voll" id="nochmal">Noch einmal</button><button class="knopf" id="zurueck">Andere Spiele</button></div></div>
</section>
<div id="dabei" role="dialog" aria-modal="true" aria-labelledby="dabeiT" hidden><form><h2 id="dabeiT"></h2><label>Dein Name<input id="fName" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Name eingeben"></label><label id="zweiZeile" hidden>Zweiter Name<input id="fZwei" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Name eingeben"></label><button class="knopf voll gross" id="dabeiJa">Fertig</button><button type="button" class="knopf leiser" id="dabeiNein">Abbrechen</button></form></div>
<div id="hinweis" role="status" hidden></div>`;
// kern: das Spiel. tools: { palette() fünf Farben, art astral|beides|cyber, ruhig(), schrift, photo(datei, kante), merk gemerkte Kleinigkeiten, merke(teil) }
export function seite(W, kern, tools) {
const F5 = tools.palette(), ART = tools.art, merk = { ...tools.merk }, merke = (t) => { Object.assign(merk, t); tools.merke(t); }, FAM = tools.schrift;
const $ = (s) => W.querySelector(s), esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stop = new AbortController(), takte = [], jede = (f, ms) => { takte.push([f, ms]); }; let laeuft = false, uhren = [];
const an = (wo, art, f, o) => wo.addEventListener(art, f, { ...o, signal: stop.signal }), ziel = (e) => e.composedPath()[0] || e.target, inKnopf = (e) => !!(ziel(e).closest && ziel(e).closest('button'));
// Angaben in style="" erlaubt die Seite nicht. Sie werden deshalb nach dem Einsetzen einzeln übernommen
const ein = (el) => ({ set html(t) { el.innerHTML = String(t).replace(/ style="/g, ' data-st="'); for (const x of el.querySelectorAll('[data-st]')) { x.style.cssText = x.dataset.st; x.removeAttribute('data-st'); } } });
W.append(document.createRange().createContextualFragment(HTML));
const SPIELE = [
  ['malen', 'Montagsmaler', 'Du malst, Artemis rät', 'var(--c)', '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'],
  ['raten', 'Artemis malt', 'Artemis zeichnet, du rätst', 'var(--b)', '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.600"/>'],
  ['ttt', 'Tic-Tac-Toe', 'Drei in einer Reihe', 'var(--a)', '<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/>'],
  ['vier', 'Vier gewinnt', 'Vier in einer Reihe', 'var(--d)', '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/>'],
  ['flipper', 'Flipper', 'Knack Artemis’ Punkteziel', 'var(--c)', '<circle cx="12" cy="6" r="3"/><path d="M3 15l7 4M21 15l-7 4M4 4v7M20 4v7"/>'],
  ['jagd', 'Sternenjagd', 'Schieß Artemis’ Asteroiden ab'],
  ['wer', 'Wer bin ich?', 'Mit Ja und Nein erraten'], ['luege', 'Lügendetektor', 'Drei Dinge, eins ist gelogen'], ['abenteuer', 'Abenteuer', 'Artemis erzählt, du entscheidest'],
  ['lied', 'Lied erraten', 'Ein Ausschnitt, vier Antworten'], ['takt', 'Takt-Tipper', 'Gitarre, Bass oder Schlagzeug'], ['bloecke', 'Kristallbrecher', 'Artemis bewacht die Kristalle'], ['schlange', 'Kometenschweif', 'Sterne sammeln, nicht verheddern'],
  ['memory', 'Memory', 'Mit Artemis’ Symbolen'], ['folge', 'Farbfolge', 'Merken und nachtippen'], ['schiffe', 'Schiffe versenken', 'Finde Artemis’ Flotte'], ['malenalle', 'Montagsmaler für alle', 'iPhone herumgeben, alle raten gegen Artemis'], ['foto', 'Fotojagd', 'Finde, was Artemis sucht'],
  ['sudoku', 'Sudoku', 'Von 4 × 4 bis Experte'], ['kreuz', 'Kreuzworträtsel', 'Für Kinder und Erwachsene'], ['suche', 'Wortsuche', 'Artemis sucht mit'], ['rechnen', 'Rechenkreuz', 'Rechnungen, die sich kreuzen'], ['zahlen', 'Zahlenfolgen', 'Welche Zahl fehlt?'],
  ['ssp', 'Schere, Stein, Papier', 'Wer zuerst drei Punkte hat', 'var(--ac)', '<path d="M6 4l9 12M18 4L9 16"/><circle cx="7.500" cy="18" r="2.500"/><circle cx="16.500" cy="18" r="2.500"/>']];
const FARBEN = ['#F5F5F4', F5.blau, F5.rosa, F5.gelb, F5.tuerkis];
const HAND = { schere: F5.rosa, stein: F5.flieder, papier: F5.tuerkis };
// ----- Artemis’ Auge -----
const SP = SPIEL_TEILE({ art: ART, ...F5 }), mix = SP.ton;
{ const st = W.host.style; [['--ac', 'flieder'], ['--a', 'blau'], ['--b', 'rosa'], ['--c', 'gelb'], ['--d', 'tuerkis']].forEach((x) => st.setProperty(x[0], F5[x[1]])); [.95, .91, .87, .83, .8, .72].forEach((k, i) => st.setProperty('--n' + i, mix(F5.blau, -k))); [.7, .58, .42].forEach((k, i) => st.setProperty('--r' + i, mix(F5.blau, -k))); }
const augeCv = document.createElement('canvas'); augeCv.width = augeCv.height = 330; augeCv.className = 'auge'; augeCv.setAttribute('aria-hidden', 'true');
const auge = motor(augeCv); auge.farben = Object.values(F5); auge.stufe = 0; auge.technik = { astral: 0, cyber: 2 }[ART] ?? 1;
const ruhig = tools.ruhig();
const blick = (x, y, s) => { auge.blickZiel = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; auge.naechsterBlick = auge.uhr + (s || 1.5); };
let augeZeit = 0, frohBis = 0;
function dreh(z) { if (!laeuft) return; requestAnimationFrame(dreh); if (z - augeZeit < (ruhig ? 400 : 31)) return; const dt = (z - (augeZeit || z)) / 1000; augeZeit = z; if (performance.now() < frohBis) { const s = auge.stim; auge.stim = 'froh'; auge.bild(dt || .03); auge.stim = s; } else auge.bild(dt || .03); }
function augeStimmung() {
  const g = d && d.spiel; let s = d && d.schmollt ? 'beleidigt' : 'ruhig';
  if (g) s = g.fertig ? (g.fertig.wer === 'sie' ? 'froh' : d.schmollt ? 'beleidigt' : g.fertig.wer === 'ihr' ? 'muede' : 'neugierig') : g.denkt || g.dran === 2 ? 'denkt' : d.schmollt ? 'beleidigt' : 'neugierig';
  auge.stim = s; const ziel = g ? $('#augeSpiel') : $('#augeHaupt'); if (augeCv.parentNode !== ziel) ziel.appendChild(augeCv);
}

// Kleine Szenen für die Übersicht
function karten() {
  const g = SP.glut, F = F5, um = (i, k) => `<svg viewBox="0 0 200 ${k || 141}" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">${SP.defs}<rect width="200" height="141" fill="${mix(F5.blau, -0.93)}"/><ellipse cx="100" cy="70" rx="120" ry="80" fill="url(#spFeld)"/>${SP.sterne(200, 141, 30)}${i}</svg>`;
  const bahn = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${f}" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round" opacity=".6"/>`;
  const stein = (x, y, r, w) => `<g transform="translate(${x} ${y}) rotate(${w}) scale(${r / 20})"><path d="M-18 4L-12 -14L4 -19L18 -8L15 10L2 19L-13 14Z" fill="${mix(F5.flieder, -0.6)}"/><path d="M-18 4L-12 -14L4 -19L-2 -2Z" fill="${mix(F5.flieder, -0.1)}"/><path d="M2 19L15 10L18 -8L-2 -2Z" fill="${mix(F5.flieder, -0.8)}"/><path d="M-18 4L-12 -14L4 -19L18 -8L15 10L2 19L-13 14Z" stroke="${F.flieder}" stroke-width="1.6" stroke-linejoin="round"/></g>`;
  return {
    malen: um('<g transform="translate(20 14) scale(.8)">' + bahn(92, 74, 56, F.blau) + g('M52 106C40 84 46 58 62 52L58 28L78 44Q92 40 106 44L126 28L122 52C138 60 142 86 130 106C112 122 70 122 52 106Z', F.gelb, 2.4) + g('M74 74v.1M110 74v.1', F.tuerkis, 6) + g('M86 88Q92 94 98 88', F.rosa, 2.6) + `<g transform="translate(134 100) rotate(-45)"><path d="M0 0L10 -6H50V6H10Z" fill="${mix(F5.gelb, -0.22)}"/><path d="M10 -6H50V0H4Z" fill="${F.gelb}"/><path d="M0 0L10 -6V6Z" fill="#fff"/><path d="M50 -6h8v12h-8z" fill="${F.rosa}"/></g></g>`),
    raten: um(bahn(66, 72, 52, F.rosa) + SP.auge(66, 72, 34) + g('M112 98C118 60 130 44 150 34C172 52 180 78 176 104C160 116 128 114 112 98Z', F.tuerkis, 1.8, ' stroke-dasharray="3 5"') + g('M138 64a11 11 0 1 1 16 9c-4 3 -6 5 -6 9M148 93v.1', F.gelb, 2.6)),
    ttt: um(`<g transform="translate(38 8) scale(.41)">${SP.brett([1, 2, 0, 0, 2, 1, 1, 0, 2], -1, []).replace(SP.defs, '')}</g>`),
    vier: um(`<g transform="translate(26 4) scale(.211)">${SP.brett([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 2, 1, 1, 2, 0, 0, 1, 1, 2, 1, 1, 2, 0], -1, []).replace(SP.defs, '')}</g>`),
    flipper: um(bahn(100, 52, 40, F.gelb) + bahn(100, 52, 64, F.rosa) + SP.welt(48, 40, 15) + SP.auge(100, 50, 22) + `<path d="M62 106L92 124" stroke="${mix(F5.gelb, -0.6)}" stroke-width="13" stroke-linecap="round"/><path d="M62 104L92 122M138 104L108 122" stroke="${F.gelb}" stroke-width="11" stroke-linecap="round"/><path d="M62 101L91 118M138 101L109 118" stroke="${mix(F5.gelb, 0.7)}" stroke-width="2.4" stroke-linecap="round"/>` + `<path d="M172 28Q160 60 137 80" stroke="${F.tuerkis}" stroke-width="7" stroke-opacity=".25" stroke-linecap="round"/><circle cx="134" cy="83" r="9" fill="${mix(F5.blau, -0.12)}"/><circle cx="134" cy="83" r="9" stroke="${mix(F5.flieder, -0.78)}" stroke-width="2"/><ellipse cx="131" cy="79.500" rx="3.400" ry="2.600" fill="#fff"/>` + g('M22 60V112M178 60V112', F.blau, 2.2)),
    jagd: um(SP.auge(100, 30, 22) + stein(46, 62, 17, 20) + stein(150, 74, 12, 80) + stein(76, 92, 8, 10) + g('M100 60V74M100 84V94', F.tuerkis, 2.4) + `<path d="M100 102L82 132L100 125Z" fill="${mix(F5.blau, 0.75)}"/><path d="M100 102L118 132L100 125Z" fill="${mix(F5.blau, -0.35)}"/><path d="M100 102L118 132L100 125L82 132Z" stroke="${F.tuerkis}" stroke-width="1.6" stroke-linejoin="round"/>` + g('M140 78l-10 -8M162 66l8 -8M156 88l5 9', F.gelb, 1.8)),
    ssp: um(`<g transform="translate(-2 30) scale(.68)">${SP.hand('schere', F.rosa).replace(SP.defs, '')}</g><g transform="translate(59 8) scale(.68)">${SP.hand('stein', F.flieder).replace(SP.defs, '')}</g><g transform="translate(120 30) scale(.68)">${SP.hand('papier', F.tuerkis).replace(SP.defs, '')}</g>`)
  };
}
// Szenen für die neuen Spiele
function karten2() {
  const g = SP.glut, F = F5, um = (i) => `<svg viewBox="0 0 200 141" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">${SP.defs}<rect width="200" height="141" fill="${mix(F.blau, -.93)}"/><ellipse cx="100" cy="70" rx="120" ry="80" fill="url(#spFeld)"/>${SP.sterne(200, 141, 30)}${i}</svg>`, bahn = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${f}" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round" opacity=".6"/>`;
  const blase = (x, y, b, h, f, i, s) => `<g transform="translate(${x} ${y})"><path d="M10 0H${b - 10}a10 10 0 0 1 10 10V${h - 10}a10 10 0 0 1 -10 10H${s ? b - 14 : 30}l${s ? 6 : -14} 11l${s ? -20 : 2} -11H10a10 10 0 0 1 -10 -10V10a10 10 0 0 1 10 -10Z" fill="${mix(f, -.8)}"/>${g(`M10 0H${b - 10}a10 10 0 0 1 10 10V${h - 10}a10 10 0 0 1 -10 10H${s ? b - 14 : 30}l${s ? 6 : -14} 11l${s ? -20 : 2} -11H10a10 10 0 0 1 -10 -10V10a10 10 0 0 1 10 -10Z`, f, 1.8)}${i}</g>`;
  const stein = (x, y, f) => `<g transform="translate(${x} ${y})"><path d="M5 0H31L36 8L31 16H5L0 8Z" fill="${mix(f, -.45)}"/><path d="M5 0H31L27 4H9Z" fill="${mix(f, .35)}"/><path d="M5 0H31L36 8L31 16H5L0 8Z" stroke="${f}" stroke-width="1.4" stroke-linejoin="round"/></g>`;
  const kugel = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="${f}" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r}" fill="${mix(f, -.35)}"/><circle cx="${x}" cy="${y}" r="${r}" stroke="${f}" stroke-width="2"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .3}" fill="#fff" opacity=".85"/>`;
  const Z = [[24, 24, F.rosa], [64, 24, F.rosa], [140, 24, F.rosa], [24, 44, F.flieder], [140, 44, F.flieder], [24, 64, F.blau], [64, 64, F.blau], [102, 64, F.blau], [140, 64, F.blau]];
  return {
    wer: um(bahn(100, 66, 58, F.flieder) + SP.auge(100, 68, 36) + blase(16, 20, 44, 32, F.tuerkis, g('M13 17l6 6l12 -13', F.tuerkis, 2.6)) + blase(142, 22, 44, 32, F.rosa, g('M15 9l14 14M29 9l-14 14', F.rosa, 2.6), 1)),
    luege: um(blase(20, 14, 84, 24, F.tuerkis, `<path d="M12 12h58" stroke="${F.tuerkis}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`) + blase(40, 54, 84, 24, F.rosa, g('M10 12q5 -9 10 0t10 0t10 0t10 0t10 0t10 0', F.rosa, 2)) + blase(20, 94, 84, 24, F.tuerkis, `<path d="M12 12h48" stroke="${F.tuerkis}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`) + bahn(156, 68, 33, F.gelb) + SP.auge(156, 68, 23)),
    abenteuer: um(bahn(100, 44, 34, F.gelb) + SP.auge(100, 40, 19) + g('M100 78C80 66 56 64 34 70V118C56 112 80 114 100 126C120 114 144 112 166 118V70C144 64 120 66 100 78ZM100 78V126', F.blau, 2.4) + `<path d="M48 82q20 -4 38 4M48 94q20 -4 38 4M152 82q-20 -4 -38 4M152 94q-20 -4 -38 4" stroke="${F.flieder}" stroke-width="2" stroke-linecap="round" opacity=".75"/>` + g('M66 36l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3l8 -3ZM140 26l2.500 6l6 2.500l-6 2.500l-2.500 6l-2.500 -6l-6 -2.500l6 -2.500Z', F.gelb, 1.4)),
    lied: um(bahn(78, 72, 54, F.blau) + `<circle cx="78" cy="72" r="42" fill="#05060E"/>` + g('M78 30a42 42 0 1 0 .1 0', F.blau, 2.2) + `<circle cx="78" cy="72" r="32" stroke="${F.flieder}" stroke-width="1" opacity=".6"/><circle cx="78" cy="72" r="25" stroke="${F.flieder}" stroke-width="1" opacity=".6"/>` + SP.auge(78, 72, 14) + g('M146 92V42L172 34V84', F.gelb, 3) + kugel(138, 94, 8, F.gelb) + kugel(164, 86, 8, F.gelb)),
    takt: um([[F.rosa, 58], [F.gelb, 100], [F.tuerkis, 142]].map(([f, x], i) => `<path d="M${100 + (x - 100) * .4 - 5} 10h10L${x + 17} 141h-34Z" fill="${f}" opacity=".16"/>` + g(`M${x} 97a14 14 0 1 0 .1 0`, f, 2.2) + kugel(100 + (x - 100) * [.62, .8, .5][i], [54, 80, 30][i], [7, 9, 5][i], f)).join('')),
    bloecke: um(Z.map((z) => stein(...z)).join('') + SP.auge(104, 38, 15) + kugel(116, 98, 6, F.blau) + `<path d="M112 92L96 84" stroke="${F.blau}" stroke-width="5" stroke-linecap="round" opacity=".3"/>` + g('M72 124Q100 130 130 124', F.tuerkis, 5)),
    schlange: um([[0, F.rosa], [1, F.flieder], [2, F.blau], [3, F.tuerkis]].map(([i, f]) => g(['M34 108H60', 'M60 108Q84 108 84 86', 'M84 86V66Q84 46 106 46', 'M106 46H132'][i], f, 5 + i * 1.6)).join('') + kugel(140, 46, 11, F.blau) + g('M168 84l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3l8 -3Z', F.gelb, 1.8) + `<circle cx="126" cy="104" r="9" fill="#000"/><ellipse cx="126" cy="104" rx="17" ry="6" stroke="${F.rosa}" stroke-width="1.8" transform="rotate(-18 126 104)"/>`),
    memory: um(`<g transform="translate(26 24) rotate(-6 24 24) scale(.52)">${SP.rueck()}</g><g transform="translate(74 18) scale(.52)"><rect x="2" y="2" width="96" height="96" rx="16" fill="${mix(F.blau, -.84)}" stroke="${F.tuerkis}" stroke-width="3"/>${g('M50 22l8 19l20 2l-15 13l5 20l-18 -11l-18 11l5 -20l-15 -13l20 -2Z', F.gelb, 3)}</g><g transform="translate(122 24) rotate(6 24 24) scale(.52)"><rect x="2" y="2" width="96" height="96" rx="16" fill="${mix(F.blau, -.84)}" stroke="${F.tuerkis}" stroke-width="3"/>${g('M50 22l8 19l20 2l-15 13l5 20l-18 -11l-18 11l5 -20l-15 -13l20 -2Z', F.gelb, 3)}</g><g transform="translate(52 78) scale(.46)">${SP.rueck()}</g><g transform="translate(102 78) scale(.46)">${SP.rueck()}</g>`),
    folge: um(bahn(100, 70, 46, F.flieder) + SP.auge(100, 70, 17) + kugel(100, 26, 15, F.blau) + kugel(150, 70, 15, F.rosa) + kugel(100, 114, 15, F.gelb) + `<circle cx="50" cy="70" r="36" fill="${F.tuerkis}" opacity=".2"/>` + kugel(50, 70, 17, F.tuerkis)),
    schiffe: um(`<g transform="translate(35 5) scale(.41)">${SP.meer([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [[17, 18, 19, 20], [38, 46, 54], [49, 50]], [], -1, F.tuerkis).replace(SP.defs, '')}</g>`),
    malenalle: um(`<g transform="translate(56 14) scale(.86)">` + g('M10 6H92V72H10ZM51 72V84M28 104L42 72M74 104L60 72', F.blau, 2.2) + g('M30 58L30 40L50 24L70 40V58ZM44 58V46H56V58', F.gelb, 2.2) + '</g>' + kugel(28, 92, 10, F.tuerkis) + g('M12 124q16 -26 32 0', F.tuerkis, 2.4) + kugel(172, 92, 10, F.rosa) + g('M156 124q16 -26 32 0', F.rosa, 2.4)),
    sudoku: um(`<g transform="translate(35 5) scale(.361)">${SP.sudoku({ n: 4, vor: [1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1], feld: [1, 2, 0, 4, 0, 4, 1, 0, 2, 1, 4, 0, 4, 0, 0, 1], falsch: [], fest: [], notiz: Array(16).fill(0) }, 2).replace(SP.defs, '')}</g>`),
    rechnen: um(`<g transform="translate(24 24) scale(.6)">${SP.rechnen({ b: 5, h: 5, zelle: ['3', '+', '4', '=', '?', '×', '', '', '', '−', '2', '', '', '', '5', '=', '', '', '', '=', '6', '−', '4', '=', '?'], eing: Array(25).fill('').map((x, i) => i === 24 ? '2' : ''), fest: Array(25).fill(0), glei: [] }, 4)}</g>`),
    kreuz: um(`<g transform="translate(32 11) scale(.74)">${SP.kreuzwort({ b: 5, h: 4, worte: [{ i: 5, nr: 1, l: 5, r: 0, z: 1 }, { i: 2, nr: 2, l: 4, r: 1, z: 0 }], fest: [2, 2, 0, 2, 2, 1, 1, 1, 1, 1, 2, 2, 0, 2, 2, 2, 2, 0, 2, 2].slice(0, 20), eing: ['', '', 'T', '', '', 'S', 'T', 'E', 'R', 'N', '', '', '', '', '', '', '', '', '', ''] }, [2, 7, 12, 17], 12)}</g>`),
    suche: um(`<g transform="translate(33 4) scale(.369)">${SP.suche({ gr: 5, buch: 'MOKDRALUGEUSFINGMONDSETRI', treffer: [{ a: 15, b: 18, wer: 1 }, { a: 0, b: 10, wer: 2 }] }).replace(SP.defs, '')}</g>`),
    zahlen: um([[2, 40, 96, F.blau], [4, 74, 74, F.tuerkis], [8, 112, 52, F.flieder]].map(([t, x, y, f]) => `<path d="M${x} ${y}q18 -26 34 -20" stroke="${f}" stroke-width="2" stroke-dasharray=".1 5" stroke-linecap="round"/>` + kugel(x, y, 15, f) + `<text x="${x}" y="${y + 7}" font-size="20" font-weight="700" fill="#fff" text-anchor="middle">${t}</text>`).join('') + kugel(154, 34, 18, F.gelb) + `<text x="154" y="42" font-size="24" font-weight="700" fill="#fff" text-anchor="middle">?</text>`),
    foto: um(bahn(100, 74, 58, F.tuerkis) + g('M52 48H74L82 36H118L126 48H148A8 8 0 0 1 156 56V104A8 8 0 0 1 148 112H52A8 8 0 0 1 44 104V56A8 8 0 0 1 52 48Z', F.blau, 2.4) + SP.auge(100, 78, 24) + g('M142 58v.1', F.gelb, 5))
  };
}
const gross = (t) => t[0].toUpperCase() + t.slice(1);
let d = null, art = '', bild = '', spielId = '', offen = false, warte = false;

let ichName = String(merk.name || '').slice(0, 14), zweiName = String(merk.zwei || '').slice(0, 14), zuZweit = !!merk.zuZweit;
// Zu zweit an einem iPhone: Der Kern kennt zwei Leute, gefragt wird immer für den, der gerade dran ist
const ICH = 'ich', ZWEI = 'zwei', PAAR = { ttt: 1, vier: 1, memory: 1 };
const paar = () => { const g = kern._spiel; return !!(g && g.mit && g.mit.includes(ZWEI)); };
const amZug = () => { const g = kern._spiel; return paar() && g.duell && g.dran === kern.spielPerson(g, ZWEI).seite ? ZWEI : ICH; };
async function api(was) {
  if (was.action === 'start') { if (kern._spiel) kern.spielZu(); kern._runde = null; kern._spielNamen = { [ICH]: ichName || (zuZweit ? 'Eins' : ''), [ZWEI]: zweiName || 'Zwei' }; }
  if (was.action === 'zu' && paar()) { kern.spielZu(); kern._runde = null; }
  const wer = amZug(); let j;
  try { j = await kern.handleSpielRequest({ wer, ...was }); if (was.action === 'start' && zuZweit && PAAR[was.spiel]) kern.spielRein(kern._spiel, ZWEI); }
  catch (e) { if (!e.friendly && !/^(Dieses Spiel|Gerade läuft)/.test(e.message)) console.error(e); throw new Error(/^(Dieses Spiel|Gerade läuft)/.test(e.message) || e.friendly ? e.message : 'Das hat nicht geklappt.'); }
  if (paar()) {
    const g = kern._spiel, da = kern._gesehen; da[ICH] = da[ZWEI] = Date.now(); if (!was.action || was.action === 'start' || amZug() !== wer) j = kern.spielAnsicht(amZug());
    if (j.spiel) { j.spiel.paar = { n: [ICH, ZWEI].map((x) => kern.spielName(g, x)), stand: g.stand }; if (g.fertig) j.spiel.fertig.titel = g.fertig.titel || 'Unentschieden'; }
  }
  // Eine Kopie, damit die Seite dem Kern nichts verändert
  return structuredClone(j);
}
let hUhr; function hinweis(t) { const h = $('#hinweis'); h.textContent = t; h.hidden = false; clearTimeout(hUhr); hUhr = setTimeout(() => { h.hidden = true; }, 4000); }
async function tun(was) { try { d = await api(was); zeigen(); return true; } catch (e) { hinweis(e.message); return false; } }

const KARTE = Object.assign(karten(), karten2()), GRUPPEN = [['Rätsel', 'sudoku kreuz rechnen suche zahlen'], ['Mit Artemis reden', 'wer luege abenteuer'], ['Malen, raten, suchen', 'malen raten foto'], ['Musik', 'lied takt'], ['Geschick', 'flipper jagd bloecke schlange'], ['Brett und Kopf', 'schiffe memory vier ttt folge ssp'], ['Für die ganze Runde', 'malenalle']];
ein($('#liste')).html = GRUPPEN.map(([g, l]) => `<h2>${g}</h2>${g === 'Brett und Kopf' ? '<div class="wahl gruppenwahl" role="group" aria-label="Gegen wen?"><button data-paar="">Gegen Artemis</button><button data-paar="1">Zu zweit</button></div><p class="leise">Zu zweit an einem iPhone gehen Memory, Vier gewinnt und Tic-Tac-Toe.</p>' : ''}<div class="gruppe">${l.split(' ').map((k, i, a) => { const [, n, t] = SPIELE.find((x) => x[0] === k); return `<button class="karte${a.length % 2 && !i ? ' breit' : ''}" data-spiel="${k}">${KARTE[k]}<span>${n}<small>${t}</small></span></button>`; }).join('')}</div>`).join('');

function uebersicht() {
  const n = d.sie + d.ihr + d.remis, s = d.schmollt; $('#laune').hidden = false; augeStimmung();
  $('#launeTitel').textContent = s ? 'Artemis schmollt' : d.serie === 2 ? 'Artemis will Revanche' : 'Artemis hat Lust zu spielen';
  $('#launeText').textContent = (n ? `Artemis ${d.sie}, du ${d.ihr}${d.remis ? `, unentschieden ${d.remis}` : ''}` : 'Noch kein Spiel gespielt') + (s ? `. ${d.serie}-mal in Folge verloren` : '');
  $('#trost').hidden = !s; $('#launeAn').checked = d.laune; $('#stimmeAn').checked = d.stimme; $('#nameJetzt').textContent = zuZweit ? `${ichName || 'Eins'} und ${zweiName || 'Zwei'}` : ichName || 'Noch keiner'; $('#nameAuf').textContent = ichName ? 'Ändern' : 'Eingeben'; W.querySelectorAll('[data-paar]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.paar === zuZweit));
  W.querySelectorAll('[data-stufe]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.stufe === d.stufe));
}

function zeigen() {
  uebersicht();
  const g = d.spiel; if (g) { $('#spiel').classList.toggle('aktion', !!AKTION[g.art]); $('#spiel').dataset.art = g.art; }
  if (!g) { if (offen) schliessen(); return; }
  const runde = g.id + (MALT[g.art] ? `-${g.v.runde}${g.v.phase === 'modus' ? 'm' : ''}${g.malt ? 1 : 0}` : ''); if (runde !== spielId) { if (spielId.indexOf(g.id)) entwurf = {}; spielId = runde; art = g.art; bild = ''; aufbauen(g); }
  offen = true; $('#spiel').hidden = false;
  $('#uhr').textContent = g.sek && !g.fertig ? g.rest + ' s' : '';
  mitspieler(g);
  $('#satz').textContent = g.fertig ? '' : g.aus ? `Du bist fertig mit ${zahl(g.meinePunkte)} Punkten. Die anderen spielen noch.` : g.feld && g.duell && g.zug !== undefined ? werDran(g, g.dran) : REDE[g.art] ? (g.v.grund && !g.denkt ? g.v.grund : REDE[g.art](g, g.v)) || '' : g.satz || (g.art === 'flipper' ? 'Links und rechts tippen für die Hebel.' : g.art === 'takt' ? (g.v.phase === 'modus' ? 'Welche Musik soll es sein?' : g.v.phase === 'laden' ? 'Artemis sucht ein Lied aus …' : fl && fl.titel || 'Tippe, wenn die Steine unten ankommen.') : AKTION[g.art] ? ACTIONS[g.art][3] : g.art === 'ssp' ? (g.letzte ? `${g.gegner} hatte ${gross(g.letzte.sie)}. ` + { ihr: 'Punkt für dich!', sie: `Punkt für ${g.gegner}.`, remis: 'Gleichstand.' }[g.letzte.wer] : 'Such dir etwas aus.') : werDran(g, g.dran));
  feld(g);
  const e = $('#ende'), zu = e.hidden; e.hidden = !g.fertig;
  if (g.fertig && zu) { e.querySelector('h2').textContent = g.fertig.titel || { sie: 'Artemis gewinnt', ihr: 'Du gewinnst', remis: 'Unentschieden', nichts: 'Zählt nicht', zusammen: 'Geschafft' }[g.fertig.wer]; $('#nochmal').focus({ preventScroll: true }); }
  if (g.fertig) e.querySelector('p').textContent = g.art === 'abenteuer' ? 'Wohin geht es beim nächsten Mal?' : g.satz || g.fertig.was || '';
}
function aufbauen(g) {
  $('#hinweis').hidden = true; if (W.activeElement) W.activeElement.blur();
  $('#titel').textContent = SPIELE.find((x) => x[0] === g.art)[1]; $('#stifte').hidden = true; $('#ende').hidden = true;
  ein($('#auftrag')).html = ''; if (MALT[g.art]) ein($('#platz')).html = '';
  if (fl && fl.stopp) fl.stopp(); liedStopp(); fl = null; tonKnopf(); if (MALT[g.art] && g.malt && g.v.phase !== 'modus') malen(); if (AKTION[g.art] && g.art !== 'takt') aktion(g);
}
// Nur neu zeichnen, wenn sich etwas geändert hat, sonst gingen Berührungen verloren
function feld(g) {
  if (MALT[g.art]) {
    malFeld(g); return;
  }
  if (g.art === 'takt') {
    const v = g.v; if (g.fertig && !fl) { ein($('#platz')).html = ''; return; } if (v.phase === 'spielt') { if (!fl || fl.id !== g.id) { if (!g.fertig) { try { tonAuf(); } catch (e) {} aktion(g); } } return; }
    const neu = v.phase + g.id; if (neu === bild) return; bild = neu;
    ein($('#platz')).html = v.phase === 'laden' ? `<div class="platte an"><i></i><i></i><i></i><span>lädt</span></div>` : `<div class="spalte"><div class="wahl" role="group" aria-label="Welches Instrument?">${[['gitarre', 'Gitarre'], ['bass', 'Bass'], ['schlagzeug', 'Schlagzeug']].map(([k, n]) => `<button data-instr="${k}" aria-pressed="${taktInstr === k}">${n}</button>`).join('')}</div><form data-form="wunsch"><input id="fWunsch" maxlength="80" autocomplete="off" enterkeyhint="go" placeholder="Lied oder Band" aria-label="Eigener Liedwunsch"><button class="knopf voll">Spielen</button></form><div class="richtungen">${(v.richtungen || []).map(([k, n], i) => `<button data-zug="${k}" style="--f:${Object.values(F5)[i % 5]}">${esc(n)}</button>`).join('')}</div></div>`; return;
  }
  if (AKTION[g.art]) return;
  if (ANSICHT[g.art]) return feld2(g);
  const neu = JSON.stringify([g.id, g.feld, g.sieg, g.stand, g.letzte, g.dran, g.gewaehlt, g.gegner, !!g.fertig]); if (neu === bild) return; bild = neu;
  const p = $('#platz');
  if (g.art === 'ssp') {
    ein($('#auftrag')).html = `Du <b style="display:inline">${g.stand[0]} : ${g.stand[1]}</b> ${esc(g.gegner)}`;
    ein(p).html = `<div class="haende">${Object.keys(HAND).map((k) => `<button data-zug="${k}"${k === (g.letzte || {}).ihr ? ' class="an"' : ''}${g.gewaehlt ? ' disabled' : ''}><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${SP.hand(k, HAND[k])}</svg>${gross(k)}</button>`).join('')}</div>`;
  } else {
    let o = SP.brett(g.feld, g.zug === undefined ? -1 : g.zug, g.sieg || []);
    if (!g.fertig && g.art === 'ttt') g.feld.forEach((w, i) => { if (!w) o += `<rect data-zug="${i}" x="${i % 3 * 100}" y="${(i / 3 | 0) * 100}" width="100" height="100" fill="transparent" role="button" tabindex="0" aria-label="Feld ${i + 1}"/>`; });
    if (!g.fertig && g.art === 'vier') for (let x = 0; x < 7; x++) if (!g.feld[x]) o += `${g.dran === 1 ? `<path d="M${x * 100 + 36} -34l14 14l14 -14" stroke="var(--d)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>` : ''}<rect data-zug="${x}" x="${x * 100}" y="-50" width="100" height="690" fill="transparent" role="button" tabindex="0" aria-label="Spalte ${x + 1}"/>`;
    ein(p).html = g.art === 'ttt' ? `<svg viewBox="-4 -4 308 308" fill="none">${o}</svg>` : `<svg viewBox="-8 -50 716 700" fill="none">${o}</svg>`;
    if (g.zug !== undefined && g.dran === 1) blick(g.art === 'ttt' ? g.zug % 3 - 1 : (g.zug % 7 - 3) / 3, -.8, 2);
  }
}

// ----- Malen: alle paar Sekunden schaut Artemis hin -----
let farbe = 0, dick = 1, cv, cx, letzt = null, puffer = [], leer = false, tinte = 0, gesehen = 0, sendet = false;
function malen() {
  ein($('#platz')).html = '<canvas width="700" height="700" aria-label="Zeichenfläche"></canvas>'; cv = $('#platz canvas'); cx = cv.getContext('2d'); cx.lineCap = cx.lineJoin = 'round';
  letzt = null; puffer = []; leer = false; tinte = gesehen = 0; farbe = 0; dick = 1; stifte(); schwarz();
  const ort = (e) => { const r = cv.getBoundingClientRect(), k = (v) => Math.max(0, Math.min(1000, Math.round(v * 1000))); return [k((e.clientX - r.left) / r.width), k((e.clientY - r.top) / r.height)]; };
  cv.onpointerdown = (e) => { if (letzt || $('#ende').hidden === false) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} letzt = { id: e.pointerId, p: ort(e) }; puffer.push({ f: farbe, b: dick, n: 1, p: letzt.p.slice() }); strich(letzt.p, letzt.p); };
  cv.onpointermove = (e) => { if (!letzt || letzt.id !== e.pointerId) return; for (const x of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const p = ort(x); if (Math.hypot(p[0] - letzt.p[0], p[1] - letzt.p[1]) < 5) continue; strich(letzt.p, p); let s = puffer[puffer.length - 1]; if (!s || s.p.length > 380) puffer.push(s = { f: farbe, b: dick, n: 0, p: [] }); s.p.push(p[0], p[1]); letzt.p = p; } };
  cv.onpointerup = cv.onpointercancel = (e) => { if (letzt && letzt.id === e.pointerId) letzt = null; };
}
function schwarz() { cx.fillStyle = '#000'; cx.fillRect(0, 0, 700, 700); }
function strich(a, b) { cx.strokeStyle = farbe === 5 ? '#000' : FARBEN[farbe]; cx.lineWidth = farbe === 5 ? 46 : dick === 2 ? 20 : 9; cx.beginPath(); cx.moveTo(a[0] * .7, a[1] * .7); cx.lineTo(b[0] * .7 + (a === b ? .1 : 0), b[1] * .7); cx.shadowColor = cx.strokeStyle; cx.shadowBlur = farbe === 5 ? 0 : 14; cx.stroke(); cx.shadowBlur = 0; tinte++; blick((b[0] - 500) / 500, -.75, 1); }
function stifte() {
  const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  ein($('#stifte')).html = ['Weiß', 'Blau', 'Rosa', 'Gelb', 'Türkis'].map((n, i) => `<button data-f="${i}" aria-label="${n}" aria-pressed="${farbe === i}"><i style="--f:${FARBEN[i]}"></i></button>`).join('')
    + `<button data-f="5" aria-label="Radierer" aria-pressed="${farbe === 5}">${I('<path d="M4 15l9-9a2 2 0 0 1 3 0l3 3a2 2 0 0 1 0 3l-8 8H8zM9 10l6 6M11 20h9"/>')}</button><button data-dick aria-label="Dicker Stift" aria-pressed="${dick === 2}">${I('<path d="M4 7h16" stroke-width="1.500"/><path d="M4 15h16" stroke-width="5"/>')}</button><button data-leer aria-label="Alles löschen">${I('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')}</button>`;
}
$('#stifte').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) farbe = +b.dataset.f; else if ('dick' in b.dataset) dick = 3 - dick; else { schwarz(); puffer = []; leer = true; tinte = gesehen = 0; } stifte(); };
jede(async () => {
  if (!offen || !MALT[art] || !d || !d.spiel || !d.spiel.malt || sendet || (!puffer.length && !leer)) return;
  sendet = true; const s = puffer.splice(0, 20), l = leer; leer = false;
  try { await api({ action: 'strich', s, leer: l }); } catch (e) { puffer = s.concat(puffer); leer = l; await new Promise((r) => setTimeout(r, 700)); } finally { sendet = false; }
}, 130);
jede(() => {
  const g = d && d.spiel; if (!offen || !g || !MALT[g.art] || (g.v && g.v.phase !== 'malen') || g.fertig || g.denkt || !g.malt || !g.blick || tinte - gesehen < 12) return;
  gesehen = tinte; const k = document.createElement('canvas'); k.width = k.height = 448; k.getContext('2d').drawImage(cv, 0, 0, 448, 448);
  api({ action: 'raten', bild: k.toDataURL('image/jpeg', .8) }).catch(() => { gesehen = 0; });
}, 3000);

// ----- Spiele, deren Regeln der Kern kennt: Hier wird nur gezeigt und getippt -----
let entwurf = {}, svgs = null, svgFuer = '';
const kn = (z, t, k, x) => `<button class="knopf ${k || ''}" data-zug="${esc(z)}"${x || ''}>${t}</button>`;
const punkte2 = (v, a, b) => `<div class="stand"><span>${a}</span><b>${v.stand[0]} : ${v.stand[1]}</b><span>${b}</span></div>`;
const antwortTon = { Ja: 'var(--d)', Nein: 'var(--b)', Teils: 'var(--c)' };
const verlaufListe = (v) => v.verlauf.length ? `<ol class="verlauf" reversed>${v.verlauf.slice().reverse().map((x) => `<li><span>${esc(x.f)}</span><b style="color:${antwortTon[x.a] || '#CFCFCB'}">${esc(x.a)}</b></li>`).join('')}</ol>` : '';
const schritte = (n, m) => `<div class="schritte" aria-label="${n} von ${m}">${Array.from({ length: m }, (_, i) => `<i${i < n ? ' class="an"' : ''}></i>`).join('')}</div>`;
const waehlen = (v) => `<div class="spalte"><div class="stufen">${v.stufen.map(([k, n, t], i, a) => `<button data-zug="${k}" class="${k === v.zuletzt ? 'zuletzt' : ''}" style="--f:${[F5.tuerkis, F5.blau, F5.gelb, F5.flieder, F5.rosa][i]}${a.length % 2 && !i ? ';grid-column:1/-1' : ''}">${n}<small>${t}</small></button>`).join('')}</div></div>`;
const warten = (t) => `<p class="mitte">${esc(t)}</p>`, tippForm = (n) => `<form data-form="tipp"><input id="fTipp" maxlength="30" autocomplete="off" autocapitalize="words" enterkeyhint="send" placeholder="${n || 'Was ist das?'}" aria-label="Dein Tipp"><button class="knopf voll">Raten</button></form>`;
const werDran = (g, dran) => g.paar ? `${(g.leute.find((x) => x.ich) || { n: '' }).n} ist dran.` : dran === 1 ? (g.viele && !g.duell ? 'Ihr seid dran.' : 'Du bist dran.') : g.duell ? `${g.gegner} ${/ und /.test(g.gegner) ? 'sind' : 'ist'} dran.` : 'Artemis überlegt …';
const dranSatz = (g, v) => { const a = /^(?:Versenkt!|Treffer!|Wasser\.|Ein Paar! Gleich noch mal\.)/.exec(g.satz || ''); return (a ? a[0] + ' ' : '') + werDran(g, v.dran); };
// Montagsmaler: Einer malt, die anderen tippen
function malFeld(g) {
  const v = g.v, malt = v.phase === 'malen', pause = v.phase === 'pause', alle = g.art === 'malenalle';
  $('#stifte').hidden = !malt || !g.malt || !!g.fertig;
  ein($('#auftrag')).html = v.phase === 'modus' ? '' : pause ? (g.viele ? '' : punkte2(v, 'Menschen', 'Artemis')) : g.malt ? `${alle ? `Bild ${v.runde} von ${v.max}. ` : ''}Male, ohne es zu sagen:<b>${esc(g.wort)}</b>` : `${alle ? `Bild ${v.runde} von ${v.max}. ` : ''}Schau zu<b>${esc(v.malt)} malt</b>`;
  let k = $('#mensch'); if (!k) { k = document.createElement('button'); k.id = 'mensch'; k.className = 'knopf voll'; $('#stifte').after(k); }
  k.dataset.zug = pause ? 'weiter' : 'mensch'; k.textContent = pause ? 'Nächstes Bild, iPhone weitergeben' : 'Ein Mensch hat es gerufen'; k.hidden = !!g.fertig || !alle || !(pause ? v.ichNaechster : malt && g.malt);
  if (g.malt && v.phase !== 'modus') return;
  const neu = [v.phase, v.runde, g.id, g.wirt, !!g.fertig].join(), p = $('#platz');
  if (neu !== bild) { bild = neu; ein(p).html = v.phase === 'modus' ? waehlen(v) : malt && !g.fertig ? `<div class="spalte tippfeld">${tippForm()}<ul class="tipps"></ul></div>` : pause ? warten(v.ichNaechster ? 'Du malst als Nächstes.' : `${v.naechster} malt als Nächstes.`) : ''; }
  const l = $('.tipps'); if (l) { const t = v.tipps.slice().reverse().map((x) => `<li>${esc(x.n)} <b>${esc(x.t)}</b></li>`).join(''); if (l.innerHTML !== t) ein(l).html = t; }
}
// Namensleiste und Wahl der Seiten
let leuteBild = '';
function mitspieler(g) {
  const l = g.leute || [], b = JSON.stringify([l, g.duell, g.wirt, !!g.fertig]); $('#leute').hidden = !l.length; $('#seiten').hidden = true;
  if (b === leuteBild) return; leuteBild = b;
  ein($('#leute')).html = l.map((x) => { const t = esc(x.n) + (x.z === undefined ? '' : `<b>${zahl(x.z)}</b>`), k = `${x.ich ? 'ich' : ''}${x.dran ? ' dran' : ''}`; return x.ich ? `<button class="${k}" id="meinName" aria-label="${esc(x.n)}, Namen ändern">${t}</button>` : `<span class="${k}">${t}</span>`; }).join('');
  W.querySelectorAll('[data-duell]').forEach((x) => x.setAttribute('aria-pressed', !!x.dataset.duell === !!g.duell));
}
const ANSICHT = {
  raten: (g, v) => v.phase === 'modus' ? waehlen(v) : v.phase === 'denken' ? '<div class="platte an"><i></i><i></i><i></i><span></span></div>'
    : v.tippen ? `<div class="spalte tippfeld">${g.fertig || v.meine.length >= v.frei ? '' : tippForm('Was male ich?')}<ul class="tipps">${v.meine.slice().reverse().map((t) => `<li><b>${esc(t)}</b></li>`).join('')}</ul></div>`
      : `<div class="antworten">${g.wahl.map((w) => `<button data-zug="${esc(w)}"${g.falsch.includes(w) || g.fertig || v.meine.length >= v.frei ? ' disabled' : ''}>${esc(w)}</button>`).join('')}</div>`,
  wer: (g, v) => v.phase === 'modus' ? `<div class="gross2"><button data-zug="sie"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${SP.defs}${SP.auge(60, 60, 38)}</svg>Artemis rät<small>Du denkst dir etwas aus</small></button><button data-zug="du"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${SP.hand('raten', F5.gelb)}</svg>Ich rate<small>Du fragst, Artemis antwortet</small></button></div>`
    : v.phase === 'denken' ? kn('bereit', 'Ich habe etwas', 'voll gross')
      : `<div class="spalte"><p class="zaehler">${v.modus === 'sie' ? `Frage ${Math.min(v.max, v.nr + 1)} von ${v.max}` : v.nr === v.max - 1 ? 'Noch eine Frage' : `Noch ${v.max - v.nr} Fragen`}</p>`
        + (v.modus === 'sie' ? `<div class="jn"><button data-zug="ja"${g.denkt ? ' disabled' : ''}>Ja</button><button data-zug="nein"${g.denkt ? ' disabled' : ''}>Nein</button><button data-zug="teils"${g.denkt ? ' disabled' : ''}>Teils</button><button data-zug="weiss"${g.denkt ? ' disabled' : ''}>Weiß nicht</button></div>`
          : `<form data-form="frage"><input id="fFrage" maxlength="140" autocomplete="off" enterkeyhint="send" placeholder="Bist du …?" aria-label="Deine Frage" value="${esc(v.grund ? entwurf.frage : '')}"><button class="knopf voll"${g.denkt ? ' disabled' : ''}>Fragen</button></form>`)
        + verlaufListe(v) + (v.modus === 'du' ? kn('auf', 'Aufgeben', 'leiser') : '') + '</div>',
  luege: (g, v) => v.phase === 'ihr' && !v.erz ? warten(`${v.erzName} denkt sich gerade drei Dinge aus. Eines davon ist gelogen.`) : v.phase === 'ihr' || (v.phase === 'prueft' && !v.aussagen.length) ? `<form class="spalte" data-form="luege"><p class="leise">Welche ist die Lüge? Tippe die Nummer an. Artemis sieht das nicht.</p>${[0, 1, 2].map((i) => `<div class="aussage"><button type="button" data-luege="${i}" aria-pressed="${entwurf.luege === i}" aria-label="Aussage ${i + 1} ist gelogen">${i + 1}</button><textarea rows="2" maxlength="160" data-aussage="${i}" aria-label="Aussage ${i + 1}" placeholder="${['Ich war schon mal in …', 'Ich kann …', 'Als Kind habe ich …'][i]}">${esc((entwurf.a || [])[i])}</textarea></div>`).join('')}<button class="knopf voll">Artemis fragen</button></form>`
    : v.phase === 'erfindet' ? '' : `<div class="spalte">${v.aussagen.map((t, i) => { const wahr = v.luege === undefined ? '' : i === v.luege ? ' luege' : ' wahr', kann = v.phase === 'sie' || (v.phase === 'wahl' && !v.erz), zu = !kann || (g.viele && v.wahl !== undefined); return `<button class="satzkarte${wahr}${i === (v.phase === 'tipp' ? v.tipp : v.wahl) ? ' gewaehlt' : ''}" data-zug="${i}"${zu || g.denkt ? ' disabled' : ''}><b>${i + 1}</b><span>${esc(t)}${wahr ? `<small>${wahr === ' luege' ? 'Gelogen' : 'Wahr'}</small>` : ''}</span></button>`; }).join('')}${g.viele && (v.phase === 'wahl' || v.phase === 'sie') ? `<p class="leise mitte">Getippt: ${v.stimmen} von ${v.stimmenVon}</p>` : ''}${v.phase === 'tipp' ? kn('weiter', v.letzte ? 'Jetzt ist Artemis dran' : 'Der Nächste erzählt', 'voll') : ''}</div>`,
  abenteuer: (g, v) => v.phase === 'modus' ? `<div class="gross2 vier">${[['weltraum', 'Raumschiff', 'rakete'], ['wald', 'Zauberwald', 'baum'], ['krimi', 'Alte Villa', 'lupe'], ['traum', 'Artemis’ Traum', 'auge']].map(([k, n, b]) => `<button data-zug="${k}"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${ORT[b]}</svg>${n}</button>`).join('')}</div>`
    : `<div class="spalte buch">${schritte(v.nr, v.max)}<div class="bildchen" id="bildchen"></div><p class="geschichte">${esc(v.text)}</p>${v.wahl.map((t, i) => `<button class="satzkarte${v.meine === t ? ' gewaehlt' : ''}" data-zug="${i}"${g.denkt ? ' disabled' : ''}><b>${i + 1}</b><span>${esc(t)}</span>${v.stimmen && v.stimmen[i] ? `<em>${v.stimmen[i]} ${v.stimmen[i] === 1 ? 'Stimme' : 'Stimmen'}</em>` : ''}</button>`).join('')}${v.stimmen && v.gestimmt ? `<p class="leise mitte">Gewählt: ${v.gestimmt} von ${v.von}. Die Mehrheit entscheidet.</p>` : ''}${v.wahl.length ? `<form data-form="frei"><input id="fFrei" maxlength="120" autocomplete="off" enterkeyhint="send" placeholder="Oder etwas anderes …" aria-label="Eigene Idee"><button class="knopf"${g.denkt ? ' disabled' : ''}>Los</button></form>` : ''}</div>`,
  lied: (g, v) => `<div class="spalte">${punkte2(v, 'Du', 'Artemis')}${schritte(v.runde, v.max)}<div class="platte${v.phase === 'spielt' ? ' an' : ''}"><i></i><i></i><i></i><span id="liedRest">${v.phase === 'laden' || v.phase === 'bereit' ? 'lädt' : v.phase === 'spielt' ? v.rest : ''}</span></div>${v.wahl.map((x, i) => { const r = v.richtig, ich = v.ich && v.ich.n === i, sie = v.sie && v.sie.n === i; return `<button class="satzkarte${r === i ? ' wahr' : r !== undefined && ich ? ' luege' : ''}${ich ? ' gewaehlt' : ''}" data-zug="${i}"${v.phase !== 'spielt' || v.ich ? ' disabled' : ''}><span>${esc(x.t)}<small>${esc(x.a)}${sie ? '. Artemis’ Tipp' : ''}</small></span>${r !== undefined && ich ? `<em>+${v.ich.p}</em>` : r !== undefined && sie && v.sie.p ? `<em>+${v.sie.p}</em>` : ''}</button>`; }).join('')}<p class="leise mitte">${v.phase === 'spielt' ? (v.sie ? 'Artemis hat schon geantwortet.' : 'Artemis hört noch zu.') : '&nbsp;'}</p></div>`,
  foto: (g, v) => `<div class="spalte">${punkte2(v, 'Gefunden', 'Verpasst')}<div class="aufgabe"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${SP.defs}<circle cx="60" cy="60" r="54" stroke="${F5.tuerkis}" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".7"/>${SP.glut('M34 48V34H48M72 34H86V48M86 72V86H72M48 86H34V72', F5.blau, 3)}${SP.auge(60, 60, 15)}</svg><p>Finde<b>${esc(v.aufgabe)}</b></p></div>${v.phase === 'suchen' && !g.fertig ? `<label class="knopf voll gross${g.denkt ? ' aus' : ''}">${g.denkt ? 'Artemis schaut …' : 'Foto machen'}<input type="file" accept="image/*" capture="environment" id="fFoto"${g.denkt ? ' disabled' : ''}></label>${kn('weiter', 'Finde ich nicht', 'leiser')}<p class="leise mitte">Das Foto geht zur Prüfung an deine KI und wird nicht gespeichert.</p>` : ''}</div>`,
  memory: (g, v) => `<div class="spalte memo">${g.paar ? punkte2(g.paar, esc(g.paar.n[0]), esc(g.paar.n[1])) : punkte2(v, 'Du', esc(g.gegner))}<div class="karten4">${v.karten.map((k, i) => `<button class="${k >= 0 ? 'offen' : ''}${v.wem[i] ? ' weg' + v.wem[i] : ''}${v.auf[v.auf.length - 1] === i ? ' sp-neu' : ''}" data-zug="${i}"${k >= 0 || v.dran !== 1 || v.auf.length > 1 ? ' disabled' : ''} aria-label="Karte ${i + 1}${k >= 0 ? ', offen' : ''}">${k >= 0 ? (svgs && svgs[k]) || '' : `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><use href="#mRueck"/></svg>`}</button>`).join('')}</div><svg width="0" height="0" style="position:absolute" aria-hidden="true">${SP.defs}<defs><g id="mRueck" fill="none">${SP.rueck()}</g></defs></svg></div>`,
  schiffe: (g, v) => v.phase === 'aufstellen' ? `<div class="spalte"><svg class="meer" viewBox="0 0 320 320" fill="none" aria-label="Deine Flotte">${SP.meer(Array(64).fill(0), v.flotte, [], -1, F5.tuerkis)}</svg>${v.bereit ? warten(`Warten auf ${g.gegner} …`) : `<div class="paar">${kn('neu', 'Neu verteilen')}${kn('los', 'Los geht’s', 'voll')}</div>`}</div>`
    : `<div class="spalte see"><p class="leise mitte">${g.duell ? `Flotte von ${esc(g.gegner)}` : 'Artemis’ Flotte'}, noch ${v.rest[1]} ${v.rest[1] === 1 ? 'Schiff' : 'Schiffe'}</p><svg class="meer${v.dran === 1 && !g.fertig ? ' dran' : ''}" viewBox="0 0 320 320" fill="none">${SP.meer(v.meine, v.ihre, v.sieWrack, v.letzter && !v.letzter.wer ? v.letzter.i : -1, F5.blau)}${v.dran === 1 && !g.fertig ? v.meine.map((s, i) => s ? '' : `<rect data-zug="${i}" x="${i % 8 * 40}" y="${(i >> 3) * 40}" width="40" height="40" fill="transparent" role="button" tabindex="0" aria-label="Feld ${'ABCDEFGH'[i % 8]}${(i >> 3) + 1}"/>`).join('') : ''}</svg><div class="eigene"><svg class="meer klein" viewBox="0 0 320 320" fill="none" aria-label="Deine Flotte">${SP.meer(v.deine, v.flotte, v.ichWrack, v.letzter && v.letzter.wer ? v.letzter.i : -1, F5.tuerkis)}</svg><p>Deine Flotte<small>Noch ${v.rest[0]} ${v.rest[0] === 1 ? 'Schiff' : 'Schiffe'}</small></p></div></div>`
};
// ----- Rätsel: Tippen wirkt sofort, der Kern prüft hinterher -----
const RAETSEL = { sudoku: 1, kreuz: 1, suche: 1, rechnen: 1, zahlen: 1 };
let R = { id: '' }, rListe = [], rLaeuft = false;
const STUFENTEXT = {
  sudoku: { mini: 'Zahlen 1 bis 4', kinder: 'Zahlen 1 bis 6', leicht: 'Viele Zahlen stehen schon', mittel: 'Etwas zum Grübeln', schwer: 'Wenige Zahlen', experte: 'Nur für Geduldige' },
  kreuz: { mini: 'Fünf kurze Wörter', kinder: 'Tiere, Farben, Alltag', leicht: 'Leichte Fragen', mittel: 'Allgemeinwissen', schwer: 'Allgemeinwissen plus', experte: 'Mythen, Kunst, Wissenschaft' },
  suche: { mini: 'Vier Wörter von links nach rechts', kinder: 'Sechs Wörter', leicht: 'Acht Wörter', mittel: 'Auch schräg', schwer: 'Auch rückwärts', experte: 'Du kennst nur die Längen' },
  rechnen: { mini: 'Plus und minus bis 10', kinder: 'Plus und minus bis 20', leicht: 'Kleines Einmaleins dazu', mittel: 'Alle vier Rechenarten bis 100', schwer: 'Bis 200, viele Lücken', experte: 'Bis 500, fast alles fehlt' },
  zahlen: { mini: 'Weiterzählen', kinder: 'Plus, minus, doppelt', leicht: 'Einfache Muster', mittel: 'Quadrate und Wechsel', schwer: 'Verzwickte Muster', experte: 'Zum Zähneausbeißen' }
};
const rFelder = (v, k) => { const w = v.worte[k]; return w ? Array.from({ length: w.l }, (_, a) => w.i + a * (w.r ? v.b : 1)) : []; };
const rIcon = (p) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, WEG = rIcon('<path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/>');
const rKnopf = (r, t, x) => `<button class="knopf" data-r="${r}"${x || ''}>${t}</button>`;
const rHilfen = (v) => v.frei ? `Hilfen ${v.hilfen} von ${v.frei}` : v.hilfen ? `Hilfen ${v.hilfen}` : 'Tipps sind frei';
function rSenden(z) {
  rListe.push(z); if (rLaeuft) return; rLaeuft = warte = true;
  (async () => {
    const id = spielId; try { while (rListe.length) { const j = await api(Object.assign({ action: 'zug', id }, rListe[0])); rListe.shift(); if (offen && id === spielId && !rListe.length) rDanach(d.spiel, j.spiel), d = j; } }
    catch (e) { hinweis(e.message); } finally { rListe = []; rLaeuft = warte = false; if (offen && id === spielId) zeigen(); }
  })();
}
// Klang und Sprung zum nächsten Wort, sobald der Kern geprüft hat
function rDanach(a, b) {
  if (!a || !b || !b.v) return; const v = b.v, gut = () => { pling(660, .12, 'triangle', .12); setTimeout(() => pling(990, .2, 'triangle', .12), 90); auge.blinz = .3; }, schlecht = () => pling(170, .22, 'triangle', .16);
  if (b.art === 'sudoku') { if (v.falsch.length && v.falsch.length > (R.falsch || 0)) schlecht(); R.falsch = v.falsch.length; }
  if (b.art === 'kreuz') {
    const n = v.worte.filter((x) => x.z === 1).length, r = v.worte.filter((x) => x.z === 2).length; if (n > (R.gut || 0)) gut(); else if (r > (R.rot || 0)) schlecht(); R.gut = n; R.rot = r;
    if (v.worte[R.w] && v.worte[R.w].z === 1 && !b.fertig) rWort(v, 1);
  }
  if (b.art === 'rechnen') { const n = v.glei.filter((x) => x.z === 1).length; if (n > (R.gut || 0)) gut(); R.gut = n; if (v.fest[R.wahl]) R.neu = true; }
  if (b.art === 'suche') { const n = v.treffer.length; if (n > (R.gut || 0)) gut(); else if (v.daneben > (R.neben || 0)) schlecht(); R.gut = n; R.neben = v.daneben; }
  if (b.art === 'zahlen' && v.phase === 'loesung' && R.klang !== v.runde) { R.klang = v.runde; v.geloest ? gut() : schlecht(); } else if (b.art === 'zahlen' && v.getippt && v.getippt.length > (R.vers || 0)) schlecht(); R.vers = (v.getippt || []).length;
}
// Zum nächsten Wort, in dem noch etwas fehlt
function rWort(v, um) { let k = R.w; for (let i = 0; i < v.worte.length; i++) { k = (k + um + v.worte.length) % v.worte.length; if (v.worte[k].z !== 1) break; } rWahl(v, k); }
function rWahl(v, k, feld) { const f = rFelder(v, k); R.w = k; R.wahl = feld !== undefined ? feld : f.find((i) => !v.eing[i]) ?? f.find((i) => !v.fest[i]) ?? f[0]; }
function rNeu() { if (d && d.spiel && offen) feld2(d.spiel); }
function rDruck(r) {
  const g = d && d.spiel; if (!g || g.fertig || !RAETSEL[g.art]) return; const v = g.v, t = r[0], x = r.slice(1);
  if (r === 'auf') { if (Date.now() - (R.auf || 0) < 4000) { R.auf = 0; $('#hinweis').hidden = true; rSenden({ zug: 'auf' }); } else { R.auf = Date.now(); hinweis(g.art === 'zahlen' ? 'Noch einmal tippen, dann siehst du die Lösung.' : 'Noch einmal tippen, dann löst Artemis das Rätsel auf.'); } return; }
  if (g.art === 'sudoku') {
    if (r === 'notiz') { R.notiz = !R.notiz; return rNeu(); }
    const i = R.wahl; if (!(i >= 0)) return hinweis('Tippe zuerst ein Feld an.'); if (v.vor[i] || v.fest[i]) return;
    if (r === 'tipp') return rSenden({ zug: 'tipp', i }); if (r === 'weg') { v.feld[i] = 0; v.notiz[i] = 0; v.falsch = v.falsch.filter((k) => k !== i); rSenden({ zug: 'weg', i }); return rNeu(); }
    if (t !== 'n' || +x > v.n) return; const n = +x; if (R.notiz) { if (v.feld[i]) return; v.notiz[i] ^= 1 << n; rSenden({ zug: 'notiz', i, n }); } else { v.feld[i] = n; v.falsch = v.falsch.filter((k) => k !== i); pling(520, .06, 'triangle', .07); rSenden({ zug: 'zahl', i, n }); } return rNeu();
  }
  if (g.art === 'kreuz') {
    const f = rFelder(v, R.w), i = R.wahl;
    if (r === 'vor' || r === 'zurueck') { rWort(v, r === 'vor' ? 1 : -1); rSenden({ zug: 'schau', w: R.w }); return rNeu(); }
    if (r === 'tipp') { const k = !v.fest[i] ? i : f.find((q) => !v.fest[q]); if (k !== undefined) rSenden({ zug: 'tipp', i: k, w: R.w }); return; }
    if (r === 'weg') { let k = i; if (!v.eing[k] || v.fest[k]) k = f.slice(0, Math.max(0, f.indexOf(i))).reverse().find((q) => !v.fest[q]); if (k === undefined) return; v.eing[k] = ''; v.worte.forEach((w) => { if (w.z === 2) w.z = 0; }); R.wahl = k; rSenden({ zug: 'b', i: k, b: '', w: R.w }); return rNeu(); }
    if (t !== 'b') return; let k = v.fest[i] ? f.slice(f.indexOf(i)).find((q) => !v.fest[q]) : i; if (k === undefined) return;
    v.eing[k] = x; rSenden({ zug: 'b', i: k, b: x, w: R.w }); const n = f.slice(f.indexOf(k) + 1).find((q) => !v.fest[q]); if (n !== undefined) R.wahl = n; pling(520, .05, 'triangle', .06); return rNeu();
  }
  if (g.art === 'rechnen') {
    const i = R.wahl; if (!(i >= 0)) return hinweis('Tippe zuerst eine Lücke an.'); if (v.fest[i]) return; if (r === 'tipp') return rSenden({ zug: 'tipp', i });
    // Nach dem Antippen einer Lücke beginnt eine neue Zahl
    let n = R.neu && t === 'z' ? '' : v.eing[i]; if (r === 'weg') n = n.slice(0, -1); else if (t === 'z' && n.length < 3) n = n === '0' ? x : n + x; else return; R.neu = false;
    v.eing[i] = n; v.glei.forEach((q) => { if (q.z === 2) q.z = 0; }); pling(520, .05, 'triangle', .06); rSenden({ zug: 'zahl', i, n }); return rNeu();
  }
  if (g.art === 'zahlen') {
    if (r === 'weiter') return rSenden({ zug: 'weiter' }); if (v.phase !== 'frage') return; if (r === 'tipp') return rSenden({ zug: 'tipp' });
    if (r === 'weg') R.zahl = R.zahl.slice(0, -1); else if (r === 'ok') { if (R.zahl) { rSenden({ zug: 'antwort', n: R.zahl }); R.zahl = ''; } } else if (t === 'z' && R.zahl.length < 7) { R.zahl = R.zahl === '0' ? x : R.zahl + x; pling(520, .05, 'triangle', .06); } return rNeu();
  }
}
// Getippt wird beim Berühren, nicht erst beim Loslassen. So geht auch schnelles Schreiben
const rOrt = (e, s) => { const b = s.getBoundingClientRect(), q = s.viewBox.baseVal; return [q.x + (e.clientX - b.left) / b.width * q.width, q.y + (e.clientY - b.top) / b.height * q.height]; };
$('#platz').addEventListener('pointerdown', (e) => {
  const g = d && d.spiel; if (!g || !RAETSEL[g.art] || g.fertig) return; const k = e.target.closest('[data-r]'), s = e.target.closest('[data-gitter]'), v = g.v;
  if (k && !k.disabled && k.dataset.r !== 'auf' && k.dataset.r !== 'weiter') { e.preventDefault(); return rDruck(k.dataset.r); } if (!s) return; e.preventDefault(); const [x, y] = rOrt(e, s);
  if (g.art === 'sudoku') { const c = 360 / v.n, a = Math.floor(x / c), b = Math.floor(y / c); if (a < 0 || b < 0 || a >= v.n || b >= v.n) return; R.wahl = b * v.n + a; rSenden({ zug: 'schau', i: R.wahl }); blick(a / v.n * 2 - 1, -.7, 1); return rNeu(); }
  if (g.art === 'kreuz') {
    const a = Math.floor(x / 40), b = Math.floor(y / 40), i = b * v.b + a; if (a < 0 || a >= v.b || v.fest[i] === 2 || v.fest[i] === undefined) return;
    const da = v.worte.map((w, n) => n).filter((n) => rFelder(v, n).includes(i)); rWahl(v, R.wahl === i && da.length > 1 ? da.find((n) => n !== R.w) : da.includes(R.w) ? R.w : da.find((n) => v.worte[n].z !== 1) ?? da[0], i); rSenden({ zug: 'schau', w: R.w }); return rNeu();
  }
  if (g.art === 'rechnen') { const a = Math.floor(x / 40), b = Math.floor(y / 40), i = b * v.b + a; if (a < 0 || a >= v.b || !(v.zelle[i] === '?' || v.eing[i])) return; R.wahl = i; R.neu = true; rSenden({ zug: 'schau', i }); return rNeu(); }
  if (g.art === 'suche') { if (R.zieh) return; const i = rZelle(v, x, y); R.zieh = { p: e.pointerId, a: i, b: i }; try { s.setPointerCapture(e.pointerId); } catch (q) {} rZieh(v); }
});
const rZelle = (v, x, y) => { const c = 360 / v.gr, k = (q) => Math.max(0, Math.min(v.gr - 1, Math.floor(q / c))); return k(y) * v.gr + k(x); };
// Der Strich rastet in den acht Richtungen ein, genaues Zielen ist nicht nötig
function rRaste(v, a, x, y) {
  const c = 360 / v.gr, ax = a % v.gr, ay = Math.floor(a / v.gr), dx = x / c - ax - .5, dy = y / c - ay - .5, w = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), sx = Math.round(Math.cos(w * Math.PI / 4)), sy = Math.round(Math.sin(w * Math.PI / 4)); let n = Math.round(sx && sy ? (Math.abs(dx) + Math.abs(dy)) / 2 : Math.max(Math.abs(dx), Math.abs(dy)));
  while (n && (ax + sx * n < 0 || ay + sy * n < 0 || ax + sx * n >= v.gr || ay + sy * n >= v.gr)) n--; return (ay + sy * n) * v.gr + ax + sx * n;
}
function rZieh(v) {
  const z = R.zieh || (R.start >= 0 ? { a: R.start, b: R.start } : null), l = $('#zieh'), t = $('#wortjetzt'); if (!l) return; l.style.display = z ? '' : 'none'; if (!z) { t.textContent = t.dataset.t; return; }
  const c = 360 / v.gr, m = (k) => `${(k % v.gr + .5) * c} ${(Math.floor(k / v.gr) + .5) * c}`; l.setAttribute('d', `M${m(z.a)}L${m(z.b)}${z.a === z.b ? 'l.1 0' : ''}`);
  const x = z.a % v.gr, y = Math.floor(z.a / v.gr), dx = z.b % v.gr - x, dy = Math.floor(z.b / v.gr) - y, n = Math.max(Math.abs(dx), Math.abs(dy)); t.textContent = Array.from({ length: n + 1 }, (_, i) => v.buch[(y + Math.sign(dy) * i) * v.gr + x + Math.sign(dx) * i]).join('');
}
an(window, 'pointermove', (e) => { const z = R.zieh, s = $('#platz [data-gitter]'); if (!z || z.p !== e.pointerId || !s || !d.spiel) return; z.b = rRaste(d.spiel.v, z.a, ...rOrt(e, s)); rZieh(d.spiel.v); });
for (const n of ['pointerup', 'pointercancel']) an(window, n, (e) => {
  const z = R.zieh; if (!z || z.p !== e.pointerId) return; R.zieh = null; const g = d && d.spiel; if (!g || g.art !== 'suche') return;
  // Statt zu wischen darf man auch Anfang und Ende antippen
  if (n === 'pointerup') { if (z.a !== z.b) { R.start = -1; rSenden({ zug: 'wort', i: z.a, n: z.b }); } else if (R.start >= 0 && R.start !== z.a) { const a = R.start; R.start = -1; rSenden({ zug: 'wort', i: a, n: z.a }); } else R.start = R.start === z.a ? -1 : z.a; }
  rZieh(g.v); rNeu();
});
// Ohne Finger bedient: Vorlesehilfe und Tastatur. „auf“ und „weiter“ zählen erst beim Loslassen
$('#platz').addEventListener('click', (e) => { const k = e.target.closest('[data-r]'); if (k && (e.detail === 0 || k.dataset.r === 'auf' || k.dataset.r === 'weiter')) rDruck(k.dataset.r); });
an(document, 'keydown', (e) => {
  const g = d && d.spiel; if (!offen || !g || !RAETSEL[g.art] || g.fertig || e.ctrlKey || e.metaKey || e.altKey) return; const v = g.v, k = e.key, P = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (v.phase === 'modus') return;
  if (P && g.art === 'sudoku') { e.preventDefault(); const i = R.wahl >= 0 ? R.wahl : 0, x = Math.max(0, Math.min(v.n - 1, i % v.n + P[0])), y = Math.max(0, Math.min(v.n - 1, Math.floor(i / v.n) + P[1])); R.wahl = y * v.n + x; return rNeu(); }
  if (k === 'Backspace') { e.preventDefault(); return rDruck('weg'); }
  if (/^[1-9]$/.test(k) && g.art === 'sudoku') return rDruck('n' + k); if (/^\d$/.test(k) && (g.art === 'zahlen' || g.art === 'rechnen')) return rDruck('z' + k);
  if (k === 'Enter' && g.art === 'zahlen' && !inKnopf(e)) return rDruck(v.phase === 'loesung' ? 'weiter' : 'ok'); if (/^[a-zäöü]$/i.test(k) && g.art === 'kreuz') rDruck('b' + k.toUpperCase());
});
const rStufen = (g, v) => `<div class="spalte">${v.kannWeiter ? `<button class="knopf voll gross weiterknopf" data-zug="weiter">Weiterspielen<small>${esc(v.kannWeiter)}, angefangen</small></button>` : ''}<div class="stufen">${v.stufen.map(([k, n], i) => `<button data-zug="${k}" class="${k === v.zuletztStufe ? 'zuletzt' : ''}" style="--f:${[F5.tuerkis, F5.tuerkis, F5.blau, F5.gelb, F5.flieder, F5.rosa][i]}">${esc(n)}<small>${STUFENTEXT[g.art][k]}</small></button>`).join('')}</div></div>`;
Object.assign(ANSICHT, {
  sudoku: (g, v) => { if (v.phase === 'modus') return rStufen(g, v); const da = (n) => v.feld.filter((x, i) => x === n && !v.falsch.includes(i)).length, w = R.wahl ?? -1;
    return `<div class="spalte raetsel"><div class="rstand"><span>${rHilfen(v)}</span><span>Noch ${v.feld.filter((x, i) => !x || v.falsch.includes(i)).length} Felder</span></div><svg class="gitter" data-gitter viewBox="-3 -3 366 366" fill="none" role="img" aria-label="Sudoku ${v.n} mal ${v.n}">${SP.sudoku(v, w)}</svg><div class="ziffern" style="--n:${v.n > 6 ? 9 : v.n}">${Array.from({ length: v.n }, (_, i) => `<button data-r="n${i + 1}"${da(i + 1) >= v.n ? ' disabled' : ''} class="${R.notiz ? 'notiz' : ''}">${i + 1}</button>`).join('')}</div><div class="rknoepfe">${v.n > 4 ? rKnopf('notiz', 'Notiz', ` aria-pressed="${!!R.notiz}"`) : ''}${rKnopf('weg', WEG, ' aria-label="Zahl löschen"')}${rKnopf('tipp', 'Tipp')}${rKnopf('auf', 'Auflösen')}</div></div>`; },
  kreuz: (g, v) => { if (v.phase === 'modus') return rStufen(g, v); if (R.w === undefined) rWahl(v, 0); const w = v.worte[R.w];
    return `<div class="spalte raetsel"><div class="rstand"><span>${rHilfen(v)}</span><span>${v.worte.filter((x) => x.z === 1).length} von ${v.worte.length} Wörtern</span></div><svg class="gitter" data-gitter viewBox="-2 -2 ${v.b * 40 + 4} ${v.h * 40 + 4}" style="width:min(100%,calc(46cqh * ${(v.b / v.h).toFixed(3)}),${v.b * 52}px)" fill="none" role="img" aria-label="Kreuzworträtsel">${SP.kreuzwort(v, g.fertig ? [] : rFelder(v, R.w), g.fertig ? -1 : R.wahl)}</svg><div class="frage"><button data-r="zurueck" aria-label="Voriges Wort">${rIcon('<path d="M15 5l-7 7 7 7"/>')}</button><p><small>${w.nr} ${w.r ? 'senkrecht' : 'waagerecht'}, ${w.l} Buchstaben${w.z === 2 ? '. Stimmt noch nicht' : ''}</small>${esc(w.f)}</p><button data-r="vor" aria-label="Nächstes Wort">${rIcon('<path d="M9 5l7 7-7 7"/>')}</button></div><div class="tasten">${['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'].map((z, i) => `<div>${i === 2 ? '<button data-r="tipp" class="breit">Tipp</button>' : ''}${[...z].map((b) => `<button data-r="b${b}">${b}</button>`).join('')}${i === 2 ? `<button data-r="weg" class="breit" aria-label="Löschen">${WEG}</button>` : ''}</div>`).join('')}</div><button class="knopf leiser" data-r="auf">Auflösen</button></div>`; },
  rechnen: (g, v) => { if (v.phase === 'modus') return rStufen(g, v); if (!(R.wahl >= 0)) { R.wahl = v.zelle.indexOf('?'); R.neu = true; }
    return `<div class="spalte raetsel"><div class="rstand"><span>${rHilfen(v)}</span><span>${v.glei.filter((q) => q.z === 1).length} von ${v.glei.length} Rechnungen</span></div><svg class="gitter" data-gitter viewBox="-2 -2 ${v.b * 40 + 4} ${v.h * 40 + 4}" style="width:min(100%,calc(56cqh * ${(v.b / v.h).toFixed(3)}),${v.b * 56}px)" fill="none" role="img" aria-label="Rechenkreuz">${SP.rechnen(v, g.fertig ? -1 : R.wahl)}</svg><div class="ziffern" style="--n:5">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button data-r="z${n}">${n}</button>`).join('')}</div><div class="rknoepfe">${rKnopf('weg', WEG, ' aria-label="Ziffer löschen"')}${rKnopf('tipp', 'Tipp')}${rKnopf('auf', 'Auflösen')}</div></div>`; },
  suche: (g, v) => { if (v.phase === 'modus') return rStufen(g, v);
    return `<div class="spalte raetsel">${punkte2(v, 'Du', 'Artemis')}<p id="wortjetzt" data-t="${esc(v.thema)}">${esc(v.thema)}</p><svg class="gitter" data-gitter viewBox="-3 -3 366 366" fill="none" role="img" aria-label="Buchstabenfeld">${SP.suche(v)}<path id="zieh" stroke="${F5.gelb}" stroke-width="${(300 / v.gr).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".45" style="display:none"/></svg><div class="wortliste">${v.worte.map((w) => { const t = v.treffer.find((x) => x.w === w); return `<span class="${t ? 'da' + t.wer : ''}">${typeof w === 'number' ? w + ' Buchstaben' : esc(w)}</span>`; }).join('')}</div>${kn('auf', 'Auflösen', 'leiser').replace('data-zug', 'data-r')}</div>`; },
  zahlen: (g, v) => { if (v.phase === 'modus') return rStufen(g, v); const auf = v.phase === 'loesung';
    return `<div class="spalte raetsel">${punkte2(v, 'Du', 'Artemis')}${schritte(v.runde, v.max)}<div class="folge">${v.folge.map((x, i) => i === v.luecke ? `<b class="${auf ? (v.geloest ? 'gut' : 'zu') : ''}">${auf ? x : R.zahl || '?'}</b>` : `<span>${x}</span>`).join('')}</div><p class="leise mitte">${auf || g.fertig ? esc(v.warum) : v.tipptext ? esc(v.tipptext) : v.getippt.length ? `Nicht ${v.getippt.join(', nicht ')}` : '&nbsp;'}</p>${auf ? (g.fertig ? '' : `<button class="knopf voll gross" data-r="weiter">${v.runde < v.max ? 'Nächste Folge' : 'Zum Ergebnis'}</button>`) : `<div class="zahlfeld">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-r="z${n}">${n}</button>`).join('')}<button data-r="weg" aria-label="Löschen">${WEG}</button><button data-r="z0">0</button><button data-r="ok" class="ok"${R.zahl ? '' : ' disabled'}>OK</button></div><div class="rknoepfe">${rKnopf('tipp', 'Tipp', v.tipptext ? ' disabled' : '')}${rKnopf('auf', 'Lösung zeigen')}</div>`}</div>`; }
});
const ORT = (() => { const g = SP.glut, F = F5, r = (f) => `${SP.defs}<circle cx="60" cy="60" r="56" fill="url(#spFeld)"/><circle cx="60" cy="60" r="54" stroke="${f}" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".7"/>`; return {
  rakete: r(F.blau) + g('M60 24C72 34 76 50 74 72H46C44 50 48 34 60 24ZM46 60L34 78L46 76M74 60L86 78L74 76', F.blau, 2.4) + g('M54 80L60 96L66 80', F.gelb, 2.4) + g('M60 44a7 7 0 1 0 .1 0', F.tuerkis, 2.2),
  baum: r(F.tuerkis) + g('M60 24L40 52H50L34 76H86L70 52H80ZM60 76V94', F.tuerkis, 2.4) + g('M52 60v.1M68 66v.1M60 42v.1', F.gelb, 5),
  lupe: r(F.gelb) + g('M54 32a20 20 0 1 0 .1 0M69 67L88 88', F.gelb, 3) + g('M46 50q8 -9 16 0', F.rosa, 2.2), auge: r(F.flieder) + SP.auge(60, 60, 28) }; })();
// Lied erraten: Erst wenn der Ausschnitt wirklich zu hören ist, läuft die Zeit
let liedTon = null, liedNr = '';
function liedStopp() { if (liedTon) { const l = liedTon; liedTon = null; try { l.laut.gain.setTargetAtTime(0, klang.currentTime, .12); l.q.stop(klang.currentTime + .6); } catch (e) {} } }
async function liedSpiel(g) {
  const v = g.v, nr = g.id + '-' + v.runde; if (g.fertig || !v.amHandy || !v.tonDa || (v.phase !== 'bereit' && v.phase !== 'spielt')) { if (v.phase !== 'bereit') liedStopp(); return; }
  if (nr === liedNr) return; liedNr = nr; liedStopp();
  try {
    tonAuf(); const b = await tonHolen(g.id, v.runde); if (liedNr !== nr || !offen) return;
    const q = klang.createBufferSource(), l = klang.createGain(); q.buffer = b; l.gain.value = ton ? .95 : 0; q.connect(l); l.connect(klang.destination); q.start(); liedTon = { q, laut: l };
    // Darf die Seite noch keinen Ton machen, hilft ein Tippen
    for (let i = 0; i < 16 && klang.state !== 'running'; i++) { if (i === 2) hinweis('Tippe einmal auf den Bildschirm, dann hörst du das Lied.'); await new Promise((r) => setTimeout(r, 500)); }
    if (liedNr === nr && offen && d.spiel && d.spiel.v.phase === 'bereit') tun({ action: 'zug', zug: 'hoere' });
  } catch (e) { if (liedNr === nr && offen) tun({ action: 'zug', zug: 'spiegel' }); }
}
// Nur neu aufbauen, wenn sich wirklich etwas geändert hat, sonst ginge Getipptes verloren
function feld2(g) {
  if (RAETSEL[g.art]) { if (R.zieh && !g.fertig) return; if (R.id !== g.id) R = { id: g.id, zahl: '' }; const n = SPIELE.find((x) => x[0] === g.art)[1] + (g.v.stufeName ? ', ' + g.v.stufeName : ''); if ($('#titel').textContent !== n) $('#titel').textContent = n; }
  const v = g.v, ruht = Object.assign({}, v, { rest: Array.isArray(v.rest) ? v.rest : 0, hoert: 0 }), neu = JSON.stringify([g.id, ruht, g.denkt, !!g.fertig, svgs && svgs.length, RAETSEL[g.art] ? R : 0]);
  $('#rede').classList.toggle('hoert', v.hoert);
  if (g.art === 'lied') liedSpiel(g);
  if (g.art === 'lied' && v.phase === 'spielt' && $('#liedRest')) $('#liedRest').textContent = v.rest;
  if (neu === bild) return; const alt = $('#platz .spalte') ? $('#platz .spalte').scrollTop : 0, kapitel = (v.nr || 0) + v.phase, gleich = feld2.k === g.id + kapitel; bild = neu; feld2.k = g.id + kapitel;
  ein($('#platz')).html = (v.grund && v.nochmal ? `<div class="spalte">${kn('nochmal', 'Noch einmal versuchen', 'voll')}</div>` : ANSICHT[g.art](g, v));
  const s = $('#platz .spalte'); if (s && gleich) s.scrollTop = alt;
  if (g.art === 'abenteuer' && v.bildNr) holeBilder(g.id + v.bildNr, () => { const b = $('#bildchen'); if (b && svgs) ein(b).html = svgs[0] || ''; });
  if (g.art === 'raten' && (v.phase === 'malen' || g.fertig)) holeBilder(g.id + 'malt', () => { if (svgs && svgs[0]) zeichnet(svgs[0], g.fertig ? 0 : g.sek * .72); });
  if (g.art === 'memory') holeBilder(g.id, () => { bild = ''; if (d && d.spiel) feld2(d.spiel); });
  if (g.art === 'memory' && v.auf.length) { const i = v.auf[v.auf.length - 1]; blick((i % 4 - 1.5) / 1.5, -.7, 1.5); } if (g.art === 'schiffe' && v.letzter) blick((v.letzter.i % 8 - 3.5) / 3.5, -.7, 1.5);
}
// Artemis malt: erst nacheinander alle Linien, zuletzt die Flächen
function zeichnet(svg, sek) {
  ein($('#auftrag')).html = `<div class="maltbild">${svg}</div>`; const alle = [...W.querySelectorAll('#auftrag path')], linien = []; if (!sek) return;
  for (const p of alle) {
    if (p.getAttribute('fill') === 'none' || p.style.fill === 'none') { for (const t of (p.getAttribute('d') || '').match(/M[^M]*/g) || []) { const n = p.cloneNode(false); n.setAttribute('d', t); n.setAttribute('pathLength', '1'); p.before(n); linien.push(n); } p.remove(); }
    else if (p.getAttribute('fill') === '#000') linien.push(p);
    else p.animate([{ opacity: 0 }, { opacity: p.getAttribute('opacity') || 1 }], { delay: sek * 800, duration: 1500, fill: 'backwards' });
  }
  const t = sek * 800 / Math.max(1, linien.filter((n) => n.getAttribute('pathLength')).length); let i = 0;
  // Was dahinter verschwindet, wird erst mit der nächsten Linie verdeckt
  for (const n of linien) { if (!n.getAttribute('pathLength')) { n.animate([{ opacity: 0 }, { opacity: 0 }], { delay: 0, duration: Math.max(1, i * t), fill: 'none' }); continue; } n.setAttribute('stroke-dasharray', '1 2'); n.animate([{ strokeDashoffset: 1.02 }, { strokeDashoffset: 0 }], { delay: i++ * t, duration: Math.max(250, Math.min(2000, t)), fill: 'backwards' }); }
}
async function holeBilder(was, dann) {
  if (svgFuer === was) { if (svgs && art === 'abenteuer') dann(); return; }
  svgFuer = was; svgs = null; try { const j = await api({ action: 'bilder' }); if (svgFuer !== was) return; svgs = j.svgs; dann(); } catch (e) { svgFuer = ''; }
}
const REDE = {
  malen: (g, v) => malRede(g, v), raten: (g, v) => v.phase === 'malen' && !v.meine.length ? 'Was male ich da?' : g.satz,
  wer: (g, v) => v.phase === 'du' && !v.verlauf.length && !g.denkt ? g.satz : g.denkt ? 'Artemis überlegt …' : g.satz, luege: (g, v) => v.phase === 'prueft' ? 'Artemis schaut dir tief in die Augen …' : v.phase === 'erfindet' ? 'Artemis denkt sich etwas aus …' : g.satz,
  abenteuer: (g, v) => g.denkt ? 'Artemis erzählt gleich weiter …' : v.phase === 'modus' ? g.satz : 'Was machst du?', lied: (g, v) => v.phase === 'laden' || v.phase === 'bereit' ? 'Artemis sucht ein Lied aus …' : v.phase === 'spielt' ? (v.ich ? 'Mal sehen, ob das stimmt.' : 'Welches Lied ist das?') : g.satz,
  foto: (g) => g.denkt ? `Artemis schaut sich ${g.viele ? 'ein' : 'dein'} Foto an …` : g.satz, memory: (g, v) => g.duell ? dranSatz(g, v) : g.satz || werDran(g, v.dran), schiffe: (g, v) => g.duell && v.phase === 'kampf' ? dranSatz(g, v) : g.satz,
  malenalle: (g, v) => malRede(g, v)
};
const malRede = (g, v) => v.phase !== 'malen' ? g.satz : g.fehler ? (g.grund || 'Die KI antwortet gerade nicht.') + (g.art === 'malen' ? ' Ich versuche es weiter.' : ' Ihr könnt weiterspielen.') : g.denkt ? 'Artemis schaut sich das Bild an …' : g.satz || 'Mal einfach los.';
$('#platz').addEventListener('submit', async (e) => {
  e.preventDefault(); if (warte) return; const a = e.target.dataset.form, z = { action: 'zug', zug: '' };
  if (a === 'wunsch') { z.zug = 'wunsch'; z.instr = taktInstr; z.wunsch = $('#fWunsch').value.trim(); if (z.wunsch.length < 2) return; }
  if (a === 'tipp') { z.wort = $('#fTipp').value.trim(); if (z.wort.length < 2) return; z.zug = art === 'raten' ? '' : 'tipp'; $('#fTipp').value = ''; try { d = await api(z); zeigen(); } catch (x) { hinweis(x.message); } if ($('#fTipp')) $('#fTipp').focus(); return; }
  if (a === 'frage') { z.frage = entwurf.frage = $('#fFrage').value.trim(); if (z.frage.length < 3) return; }
  if (a === 'frei') { z.frei = $('#fFrei').value.trim(); if (z.frei.length < 2) return; }
  if (a === 'luege') { z.aussagen = [...W.querySelectorAll('[data-aussage]')].map((x) => x.value.trim()); z.luege = entwurf.luege; if (z.aussagen.some((x) => x.length < 3)) return hinweis('Schreib bitte alle drei Aussagen.'); if (z.luege === undefined) return hinweis('Tippe noch die Nummer der Lüge an.'); }
  if (W.activeElement) W.activeElement.blur(); warte = true; await tun(z); warte = false;
});
$('#platz').addEventListener('input', (e) => { const i = e.target.dataset.aussage; if (i !== undefined) { entwurf.a = entwurf.a || ['', '', '']; entwurf.a[i] = e.target.value; } });
$('#platz').addEventListener('click', (e) => { const b = e.target.closest('[data-luege]'); if (!b) return; entwurf.luege = +b.dataset.luege; W.querySelectorAll('[data-luege]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
// Foto verkleinern, bevor die KI es sieht
$('#platz').addEventListener('change', async (e) => {
  if (e.target.id !== 'fFoto' || !e.target.files[0]) return; 
  try { const { data } = await tools.photo(e.target.files[0], 720); d = await api({ action: 'foto', bild: 'data:image/jpeg;base64,' + data }); zeigen(); } catch (x) { hinweis(x.message); } finally { e.target.value = ''; }
});



// ----- Geschicklichkeitsspiele: Der Kern bekommt einmal pro Sekunde die Punkte -----
let fl = null, ton = merk.ton !== 'aus';
const zahl = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), AKTION = { flipper: 1, jagd: 1, bloecke: 1, schlange: 1, takt: 1, folge: 1 }, MALT = { malen: 1, malenalle: 1 };
// Safari macht Spieltöne stumm, wenn das iPhone auf lautlos steht. Als „Wiedergabe“ angemeldet sind sie trotzdem zu hören.
// Ältere Geräte brauchen dafür einen leisen Klang, der nebenher läuft
let klang = null, stille = null;
function tonAuf() {
  if (!klang) klang = new (window.AudioContext || window.webkitAudioContext)();
  const musik = offen && (art === 'takt' || art === 'lied'); try { if (musik && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (klang.state !== 'running' && klang.resume) klang.resume().catch(() => {});
  if (!stille && musik && /iP(?:hone|ad|od)/.test(navigator.userAgent) && !navigator.audioSession) {
    const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = (o, x) => [...x].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    stille = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); stille.loop = true; stille.setAttribute('playsinline', '');
  }
  if (stille && stille.paused && musik) stille.play().catch(() => {});
}
for (const n of ['pointerdown', 'click']) W.addEventListener(n, (e) => { if (offen || e.target.closest('[data-spiel]')) try { tonAuf(); } catch (x) {} }, true);
function pling(hz, s, form, laut) { if (!ton) return; try { tonAuf(); const o = klang.createOscillator(), g = klang.createGain(), t = klang.currentTime; o.type = form || 'triangle'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * .55, t + s); g.gain.setValueAtTime(laut || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + s); o.connect(g); g.connect(klang.destination); o.start(t); o.stop(t + s); } catch (e) {} }
const TON = { ziel: [1240, .14, 'triangle', .09], kreisel: [900, .1, 'square', .03], auftrag: [880, .35], geschafft: [1320, .7], offen: [330, .8, 'sine', .14], verschluckt: [90, 1.2, 'sine', .2], multi: [1760, .8], jackpot: [1500, .3, 'square', .07], strahl: [520, .5, 'sawtooth', .06], multiaus: [260, .4], schuss: [180, .25], pilz: [760, .16, 'square', .07], schleuder: [420, .1], licht: [1100, .2], name: [1500, .7], retter: [600, .4], weg: [240, .6], aus: [160, .9], arm: [120, .05], feuer: [900, .05, 'triangle', .025], bumm: [150, .25, 'sawtooth', .08], auge: [1300, .06, 'triangle', .05], zwinkert: [1500, .6], autsch: [200, .6, 'sawtooth', .1], gabe: [1200, .3], welle: [500, .4], geschuetzt: [700, .4], bruch: [980, .12, 'triangle', .07], hart: [620, .1, 'square', .04], wand: [320, .04, 'triangle', .03], loch: [140, .5, 'sine', .12], daneben: [150, .12, 'sine', .05] };
function tonKnopf() { const b = $('#ton'); b.hidden = !AKTION[art] && art !== 'lied' && !RAETSEL[art]; b.textContent = ton ? 'Ton an' : 'Ton aus'; b.setAttribute('aria-pressed', ton); }
$('#ton').onclick = () => { ton = !ton; merke({ ton: ton ? 'an' : 'aus' }); tonKnopf(); if (liedTon) liedTon.laut.gain.value = ton ? .95 : 0; if (ton) pling(700, .15); };

const RAND = (s) => { let n = s; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
function verl(c, x, y, r0, r1, st, fx, fy) { const v = c.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, r0, x, y, r1); st.forEach((s) => v.addColorStop(s[0], s[1])); return v; }
const hexa = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
function neon(c, weg, f, b, hell) { c.lineCap = c.lineJoin = 'round'; for (const [k, a] of [[5, .07], [2.8, .16], [1, .95]]) { c.strokeStyle = hexa(f, a * (hell || 1)); c.lineWidth = b * k; c.beginPath(); weg(c); c.stroke(); } c.strokeStyle = `rgba(255,255,255,${.7 * (hell || 1)})`; c.lineWidth = b * .3; c.beginPath(); weg(c); c.stroke(); }
// Himmel hinter dem Tisch: Nebel, Sterne, gepunktete Bahnen um die Mitte (mx, my)
function himmel(c, mx, my) {
  const z = RAND(11), F = Object.values(F5); c.fillStyle = '#03040B'; c.fillRect(0, 0, 400, 720);
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const x = z() * 400, y = z() * 720, r = 60 + z() * 130, f = F[[3, 0, 4, 3, 1][i % 5]]; c.fillStyle = verl(c, x, y, 0, r, [[0, hexa(f, .11)], [.5, hexa(f, .04)], [1, hexa(f, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 150; i++) { const x = z() * 400, y = z() * 720, r = .4 + z() * 1.1; c.globalAlpha = .25 + z() * .65; c.fillStyle = i % 4 ? '#fff' : F[i % 5]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (i % 25 === 0) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .6; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); } }
  c.globalAlpha = .5; c.lineCap = 'round'; c.setLineDash([.1, 6]); [[70, F5.gelb], [112, F5.rosa], [158, F5.blau], [235, F5.tuerkis]].forEach(([r, f]) => { c.strokeStyle = f; c.lineWidth = 1.7; c.beginPath(); c.arc(mx, my, r, 0, 7); c.stroke(); }); c.setLineDash([]); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// Planet als plastische Kugel
function planet(c, x, y, r, f, tief, ring) {
  c.fillStyle = verl(c, x, y, r * .9, r * 1.7, [[0, hexa(f, .35)], [1, hexa(f, 0)]]); c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.fill();
  if (ring) { c.strokeStyle = hexa(ring, .55); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 1.5, r * .42, -.35, Math.PI, Math.PI * 2); c.stroke(); }
  c.fillStyle = verl(c, x, y, 0, r * 1.25, [[0, '#fff'], [.14, f], [.55, tief], [1, '#03040B']], x - r * .38, y - r * .42); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.lineWidth = r * .13; [-.45, -.08, .32, .62].forEach((k, i) => { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(3,4,20,.28)'; c.beginPath(); c.ellipse(x, y + r * k - r * .16, r * 1.05, r * .3, -.35, .1, 3); c.stroke(); }); c.restore();
  c.strokeStyle = hexa(f, .9); c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 2.5, 5.3); c.stroke();
  if (ring) { c.strokeStyle = hexa(ring, .95); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 1.5, r * .42, -.35, 0, Math.PI); c.stroke(); }
}
// Die Kugel: Beim Rollen dreht sich ihre Oberfläche wirklich mit, Glanzlicht und Schatten bleiben stehen
const kugelNeu = () => ({ m: [1, 0, 0, 0, 1, 0, 0, 0, 1], x: null, y: 0 });
function kugelMalen(c, k, x, y, r) {
  if (k.x !== null) { const dx = x - k.x, dy = y - k.y, s = Math.hypot(dx, dy); if (s > .01 && s < 80) { const w = s / r, a = -dy / s, b = dx / s, C = Math.cos(w), S = Math.sin(w), t = 1 - C, R = [t * a * a + C, t * a * b, S * b, t * a * b, t * b * b + C, -S * a, -S * b, S * a, C], m = k.m; k.m = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => R[i * 3] * m[j] + R[i * 3 + 1] * m[3 + j] + R[i * 3 + 2] * m[6 + j])); } }
  k.x = x; k.y = y; const m = k.m, P = (u, v, w) => [m[0] * u + m[1] * v + m[2] * w, m[3] * u + m[4] * v + m[5] * w, m[6] * u + m[7] * v + m[8] * w];
  c.fillStyle = verl(c, x + 5, y + 7, r * .3, r * 1.45, [[0, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]); c.beginPath(); c.ellipse(x + 5, y + 7, r * 1.4, r * 1.2, .6, 0, 7); c.fill();
  c.fillStyle = verl(c, x, y, 0, r * 1.3, [[0, '#fff'], [.25, mix(F5.blau, 0.65)], [.6, mix(F5.blau, -0.25)], [1, mix(F5.flieder, -0.78)]], x - r * .35, y - r * .4); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.lineCap = 'round'; for (const [f, n] of [[mix(F5.tuerkis, -0.35), 0], [mix(F5.rosa, -0.2), 1]]) { c.strokeStyle = f; c.lineWidth = r * .24; c.beginPath(); let an = false; for (let i = 0; i <= 28; i++) { const w = i / 28 * Math.PI * 2, p = n ? P(Math.cos(w), 0, Math.sin(w)) : P(Math.cos(w), Math.sin(w), 0); if (p[2] < .04) { an = false; continue; } const X = x + p[0] * r * .96, Y = y + p[1] * r * .96; if (an) c.lineTo(X, Y); else c.moveTo(X, Y); an = true; } c.stroke(); }
  c.fillStyle = F5.gelb; for (const q of [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const p = P(...q); if (p[2] > .1) { c.beginPath(); c.arc(x + p[0] * r * .92, y + p[1] * r * .92, r * .2 * (.5 + p[2] * .5), 0, 7); c.fill(); } }
  c.restore();
  c.fillStyle = verl(c, x, y, 0, r * 1.02, [[0, 'rgba(255,255,255,.05)'], [.55, 'rgba(8,8,40,0)'], [.86, 'rgba(6,6,34,.5)'], [1, 'rgba(3,3,20,.88)']], x - r * .32, y - r * .36); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(127,184,255,.55)'; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r * .94, .2, 1.45); c.stroke();
  c.fillStyle = verl(c, x - r * .36, y - r * .42, 0, r * .42, [[0, '#fff'], [.4, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(x - r * .36, y - r * .42, r * .42, 0, 7); c.fill();
}
// Funken, Druckwellen und Punktzahlen
function wirkung() {
  const T = [], W = [], Z = [];
  return { funken: (x, y, f, n, v) => { for (let i = 0; i < n && T.length < 140; i++) { const w = Math.random() * 7, s = (v || 130) * (.3 + Math.random()); T.push({ x, y, vx: Math.cos(w) * s, vy: Math.sin(w) * s, t: .35 + Math.random() * .35, f }); } }, welle: (x, y, r, f) => W.push({ x, y, r, f, t: 0 }), zahl: (x, y, s) => Z.push({ x, y, s, t: 0 }),
    malen: (c, dt) => {
      for (const p of T) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; c.globalAlpha = Math.max(0, Math.min(1, p.t * 2.6)); c.strokeStyle = p.f; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
      for (const p of W) { p.t += dt; const k = p.t / .4; c.globalAlpha = Math.max(0, 1 - k); c.strokeStyle = p.f; c.lineWidth = 4 * (1 - k) + .5; c.beginPath(); c.arc(p.x, p.y, p.r + k * 26, 0, 7); c.stroke(); }
      c.textAlign = 'center'; for (const p of Z) { p.t += dt; c.globalAlpha = Math.max(0, 1 - p.t / .8); c.fillStyle = '#fff'; c.font = '600 17px ' + FAM; c.fillText(p.s, p.x, p.y - 14 - p.t * 34); } c.globalAlpha = 1;
      for (const l of [[T, (p) => p.t > 0], [W, (p) => p.t < .4], [Z, (p) => p.t < .8]]) { let n = 0; for (const p of l[0]) if (l[1](p)) l[0][n++] = p; l[0].length = n; }
    } };
}
const ACTIONS = {
  flipper: [flipperWelt, flipperSpiel, 'Flippertisch. Links und rechts tippen bewegt die Hebel.', 'Zerschlage Kristalle, dann öffnet sich das Schwarze Loch.'], jagd: [jagdWelt, jagdSpiel, 'Weltraum. Mit dem Finger ziehen steuert das Schiff.', 'Ziehen steuert, geschossen wird von allein.'],
  bloecke: [bloeckeWelt, bloeckeSpiel, 'Kristalle. Mit dem Finger ziehen steuert den Schläger.', 'Räum alle Kristalle ab.'], schlange: [schlangeWelt, schlangeSpiel, 'Weltraum. Wischen lenkt den Kometen.', 'Sammle Sterne. Dein Schweif und die Löcher sind gefährlich.'],
  takt: [taktWelt, taktSpiel, 'Griffbrett. Tippe in die Bahn, wenn ein Stein unten ankommt.', 'Tippe, wenn die Steine unten ankommen.'], folge: [folgeWelt, folgeSpiel, 'Vier Planeten zum Nachtippen.', 'Merk dir die Reihenfolge.'] };
function aktion(g) {
  const [welt, zeichner, label] = ACTIONS[g.art], w = welt(undefined, d.stufe);
  ein($('#auftrag')).html = `<b id="flPunkte">0</b><span id="flZiel" class="leise">Artemis’ Ziel: ${zahl(g.ziel)}${g.rekord ? ` · Rekord: ${zahl(g.rekord)}` : ''}</span>`;
  ein($('#platz')).html = `<canvas class="tisch" width="800" height="1440" aria-label="${label}"></canvas>`;
  const cv = $('#platz canvas'), cx = cv.getContext('2d', { alpha: false }), fest = document.createElement('canvas'); fest.width = 800; fest.height = 1440; const f = fest.getContext('2d'); f.scale(2, 2);
  fl = { id: g.id, art: g.art, w, ziel: g.ziel, finger: new Map(), kraft: 0, letzter: 0, rest: 0, zeigt: -1, gemeldet: '', fx: wirkung() };
  const spiel = fl.spiel = zeichner(w, f);
  const lauf = (z) => {
    if (!fl || fl.w !== w) return;
    const dt = Math.min(.05, (z - (fl.letzter || z)) / 1000); fl.letzter = z;
    spiel.rechnen(dt);
    for (const e of w.ev.splice(0)) { const k = typeof e === 'string' ? { art: e } : e; if (TON[k.art]) pling(...TON[k.art]); spiel.ereignis(k); }
    if (fl.zeigt !== w.punkte) { fl.zeigt = w.punkte; $('#flPunkte').textContent = zahl(w.punkte); if (w.punkte >= fl.ziel && !fl.da) { fl.da = true; $('#flZiel').textContent = 'Artemis’ Ziel geschafft!'; auge.blinz = .3; } }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(fest, 0, 0); cx.scale(2, 2); cx.textBaseline = 'middle'; spiel.malen(cx, dt); if (!w.aus) requestAnimationFrame(lauf);
  };
  requestAnimationFrame(lauf);
}
const augeMalen = (c, x, y, r) => c.drawImage(augeCv, x - r * 1.5, y - r * 1.5, r * 3, r * 3);

// ----- Gemeinsames für die neuen Geschicklichkeitsspiele -----
const rahmen = (f, k) => neon(f, (c) => { if (c.roundRect) c.roundRect(6, 6, 388, 708, 26); else c.rect(6, 6, 388, 708); }, k, 2.6);
const satzMitte = (c, s, y, a, g) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.textAlign = 'center'; c.font = `500 ${g || 26}px ${FAM}`; c.lineWidth = 6; c.strokeStyle = 'rgba(3,4,11,.8)'; c.lineJoin = 'round'; c.strokeText(s, 200, y, 364); c.fillStyle = '#fff'; c.fillText(s, 200, y, 364); c.globalAlpha = 1; };
const FL = [F5.rosa, F5.flieder, F5.blau, F5.tuerkis, F5.gelb];
// Kristall mit geschliffenen Facetten, einmal gezeichnet und dann nur noch kopiert
const KRISTALL = {}; function kristall(f, hart) {
  const id = f + hart; if (KRISTALL[id]) return KRISTALL[id];
  const k = KRISTALL[id] = document.createElement('canvas'), c = k.getContext('2d'), F = FL[f]; k.width = 106; k.height = 66; c.scale(2, 2); c.translate(6, 6);
  const P = [[5, 0], [36, 0], [41, 10.5], [36, 21], [5, 21], [0, 10.5]], I = [[11, 5.500], [30, 5.500], [33, 10.500], [30, 15.500], [11, 15.500], [8, 10.500]], weg = (l) => { c.beginPath(); l.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };
  c.shadowColor = F; c.shadowBlur = 8; c.fillStyle = mix(F5.blau, -0.9); weg(P); c.fill(); c.shadowBlur = 0;
  P.forEach((p, i) => { const j = (i + 1) % 6; weg([p, P[j], I[j], I[i]]); c.fillStyle = hexa(F, [.95, .6, .35, .22, .4, .75][i]); c.fill(); }); weg(I); const v = c.createLinearGradient(8, 5, 30, 16); v.addColorStop(0, hexa(F, .85)); v.addColorStop(1, hexa(F, .3)); c.fillStyle = v; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; weg(I); c.stroke(); c.strokeStyle = hart ? '#fff' : hexa(F, .95); c.lineWidth = hart ? 1.8 : 1.1; weg(P); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, 2.5); c.lineTo(24, 2.5); c.stroke();
  if (hart) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(14, 5.5); c.lineTo(20, 15.5); c.moveTo(20, 5.5); c.lineTo(26, 15.5); c.stroke(); }
  return k;
}
function bloeckeSpiel(w, f) {
  himmel(f, 200, 92); rahmen(f, F5.blau); let text = 'Tippen zum Start, ziehen zum Steuern', bis = 1e9, kugeln = [];
  return {
    tipp: () => { if (w.haelt) { w.los(); bis = Math.min(bis, w.zeit + .3); } },
    rechnen: (dt) => {
      for (const v of fl.finger.values()) { if (v.dx) { w.zx = Math.max(30, Math.min(370, w.zx + v.dx)); v.dx = v.dy = 0; } else if (v.taste) w.zx = Math.max(30, Math.min(370, w.zx + v.s * 460 * dt)); }
      fl.rest += dt; while (fl.rest >= 1 / 240) { w.schritt(1 / 240); fl.rest -= 1 / 240; } const b = w.b[0]; if (b) blick((b.x - w.auge.x) / 180, (b.y - 92) / 420, .5);
    },
    ereignis: (e) => {
      if (e.art === 'bruch') { fl.fx.funken(e.x, e.y, FL[e.f], 9, 150); fl.fx.zahl(e.x, e.y, '+' + e.n); } if (e.art === 'hart') fl.fx.funken(e.x, e.y, '#fff', 4, 90);
      if (e.art === 'auge') { auge.blinz = .3; fl.fx.welle(w.auge.x, w.auge.y, w.auge.r, F5.blau); fl.fx.zahl(w.auge.x, w.auge.y - 20, 'Hey! +50'); } if (e.art === 'arm') fl.fx.funken(e.x, e.y, F5.tuerkis, 4, 80); if (e.art === 'gabe') { fl.fx.welle(e.x, e.y, 14, F5.tuerkis); fl.fx.zahl(e.x, e.y, '+' + e.n); }
      if (e.art === 'autsch' && !w.aus) { text = w.kugel === w.von ? 'Letzte Kugel. Tippen zum Start' : 'Tippen zum Start'; bis = 1e9; } if (e.art === 'welle') { text = 'Stufe ' + w.welle + '. Tippen zum Start'; bis = 1e9; frohBis = performance.now() + 1500; }
    },
    malen: (c, dt) => {
      const t = w.zeit, a = w.auge, br = (t < w.breit ? 1.5 : 1) * (44 - Math.min(20, w.welle * 2.5)); augeMalen(c, a.x, a.y, a.r * (a.an > t ? 1.1 : 1));
      for (const q of w.bloecke) { c.globalAlpha = q.an > t ? .55 : 1; c.drawImage(kristall(q.f, q.hp > 1), q.x - 6, q.y - 6, 53, 33); } c.globalAlpha = 1;
      for (const g of w.gaben) { const k = g.art === 'breit' ? F5.tuerkis : F5.gelb; c.fillStyle = verl(c, g.x, g.y, 0, 24, [[0, hexa(k, .5)], [1, hexa(k, 0)]]); c.fillRect(g.x - 24, g.y - 24, 48, 48); c.fillStyle = 'rgba(6,8,24,.9)'; c.strokeStyle = k; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, 13, 0, 7); c.fill(); c.stroke(); c.beginPath(); if (g.art === 'breit') { c.moveTo(g.x - 7, g.y); c.lineTo(g.x + 7, g.y); c.moveTo(g.x - 4, g.y - 3); c.lineTo(g.x - 7, g.y); c.lineTo(g.x - 4, g.y + 3); c.moveTo(g.x + 4, g.y - 3); c.lineTo(g.x + 7, g.y); c.lineTo(g.x + 4, g.y + 3); c.stroke(); } else { c.fillStyle = k; for (const [x, y] of [[0, -4], [-4, 3], [4, 3]]) { c.moveTo(g.x + x + 2.6, g.y + y); c.arc(g.x + x, g.y + y, 2.6, 0, 7); } c.fill(); } }
      // Schläger: gewölbter Bügel aus Licht
      const v = c.createLinearGradient(0, w.y - 8, 0, w.y + 10); v.addColorStop(0, '#E9FFFE'); v.addColorStop(.35, F5.tuerkis); v.addColorStop(1, mix(F5.tuerkis, -0.65)); c.save(); c.translate(w.x, w.y); c.scale(1, .5); c.fillStyle = verl(c, 0, 0, 4, br * 1.5, [[0, hexa(F5.tuerkis, .5)], [1, hexa(F5.tuerkis, 0)]]); c.beginPath(); c.arc(0, 0, br * 1.5, 0, 7); c.fill(); c.restore();
      c.fillStyle = v; c.beginPath(); c.moveTo(w.x - br, w.y + 3); c.quadraticCurveTo(w.x - br, w.y - 8, w.x - br + 11, w.y - 8); c.lineTo(w.x + br - 11, w.y - 8); c.quadraticCurveTo(w.x + br, w.y - 8, w.x + br, w.y + 3); c.quadraticCurveTo(w.x, w.y + 15, w.x - br, w.y + 3); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.stroke(); c.fillStyle = F5.rosa; c.beginPath(); c.arc(w.x, w.y + 1, 3.6, 0, 7); c.fill();
      w.b.forEach((b, i) => { const k = kugeln[i] = kugeln[i] || kugelNeu(), l = Math.hypot(b.vx, b.vy) || 1; if (!w.haelt) { const g = c.createLinearGradient(b.x, b.y, b.x - b.vx / l * 44, b.y - b.vy / l * 44); g.addColorStop(0, hexa(F5.blau, .5)); g.addColorStop(1, hexa(F5.blau, 0)); c.strokeStyle = g; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx / l * 44, b.y - b.vy / l * 44); c.stroke(); } kugelMalen(c, k, b.x, b.y, 8); });
      for (let i = 0; i < w.von - w.kugel; i++) kugelMalen(c, kugelNeu(), 28 + i * 20, 696, 6.500);
      fl.fx.malen(c, dt); if (t < bis) satzMitte(c, text, 520, (bis - t) * 4, 21);
    }
  };
}

function schlangeSpiel(w, f) {
  const Z = 25, X0 = 12.500, Y0 = 35; himmel(f, 200, 360); rahmen(f, F5.tuerkis);
  f.fillStyle = 'rgba(127,184,255,.13)'; for (let x = 0; x <= w.B; x++) for (let y = 0; y <= w.H; y++) { f.beginPath(); f.arc(X0 + x * Z, Y0 + y * Z, .9, 0, 7); f.fill(); }
  const ort = (p) => [X0 + (p[0] + .5) * Z, Y0 + (p[1] + .5) * Z]; let bis = 3.500, ende = 0;
  const taste = (e) => { const r = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!fl || fl.w !== w) return document.removeEventListener('keydown', taste); if (r) { e.preventDefault(); w.lenke(...r); } }; an(document, 'keydown', taste);
  return {
    rechnen: (dt) => {
      for (const v of fl.finger.values()) { if (v.taste) continue; v.sx = (v.sx || 0) + v.dx; v.sy = (v.sy || 0) + v.dy; v.dx = v.dy = 0; if (Math.max(Math.abs(v.sx), Math.abs(v.sy)) > 20) { if (Math.abs(v.sx) > Math.abs(v.sy)) w.lenke(Math.sign(v.sx), 0); else w.lenke(0, Math.sign(v.sy)); v.sx = v.sy = 0; } }
      w.schritt(dt); const k = w.teile[0]; blick((k[0] - 7) / 7, (k[1] - 13) / 13, .5);
    },
    ereignis: (e) => {
      const p = e.p && ort(e.p); if (e.art === 'licht' || e.art === 'zwinkert') { const k = e.art === 'licht' ? F5.tuerkis : F5.gelb; fl.fx.funken(...p, k, 12, 140); fl.fx.welle(...p, 9, k); fl.fx.zahl(...p, '+' + e.n); if (e.n > 40) frohBis = performance.now() + 1500; } if (e.art === 'autsch') { fl.fx.funken(...p, F5.rosa, 40, 260); fl.fx.welle(...p, 14, F5.rosa); auge.blinz = .3; }
    },
    malen: (c, dt) => {
      const t = w.zeit, k = Math.min(1, w.anteil); c.globalAlpha = .34; augeMalen(c, 200, 360, 62); c.globalAlpha = 1;
      for (const q of w.loecher) { const [x, y] = ort(q); c.fillStyle = verl(c, x, y, 6, 22, [[0, '#000'], [.35, hexa(F5.rosa, .75)], [.6, hexa(F5.flieder, .3)], [1, hexa(F5.flieder, 0)]]); c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.strokeStyle = '#FFE3F1'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, 14, 4.500, t * .7, 0, 7); c.stroke(); }
      for (const [q, f1] of [[w.stern, F5.tuerkis], [w.gold, F5.gelb]]) if (q && (f1 === F5.tuerkis || q.bis - t > 2 || Math.sin(t * 16) > 0)) { const [x, y] = ort(q), r = 9 + Math.sin(t * 5) * 1.200; c.fillStyle = verl(c, x, y, 0, 26, [[0, hexa(f1, .6)], [1, hexa(f1, 0)]]); c.fillRect(x - 26, y - 26, 52, 52); c.fillStyle = '#fff'; c.strokeStyle = f1; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 8; i++) { const v = i / 8 * Math.PI * 2 + t * .8, s = i % 2 ? r * .38 : r; c.lineTo(x + Math.cos(v) * s, y + Math.sin(v) * s); } c.closePath(); c.fill(); c.stroke(); }
      // Der Komet: hinten Schweif, vorn die Kugel. Am Rand springt ein Teil auf die andere Seite, darum dort nicht gleiten
      const P = w.teile.map((p, i) => { const a = w.alt[i] || p; return Math.abs(a[0] - p[0]) + Math.abs(a[1] - p[1]) > 1 ? ort(k < .5 ? a : p) : ort([a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k]); }), n = P.length;
      c.lineCap = 'round'; for (const [b, al] of [[2, .16], [1, .8]]) for (let i = n - 1; i > 0; i--) { if (Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) > 40) continue; const g = 1 - i / n; c.strokeStyle = hexa(FL[[2, 3, 1, 0, 1][Math.floor(i / 3) % 5]], al * (.35 + g * .65)); c.lineWidth = (6 + g * 11) * b; c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[i - 1]); c.stroke(); }
      for (let i = n - 1; i > 0; i -= 2) { c.fillStyle = `rgba(255,255,255,${.25 + (1 - i / n) * .5})`; c.beginPath(); c.arc(...P[i], 1.800, 0, 7); c.fill(); }
      const [x, y] = P[0], r = w.richtung; c.fillStyle = verl(c, x, y, 4, 30, [[0, hexa(F5.blau, .7)], [1, hexa(F5.blau, 0)]]); c.beginPath(); c.arc(x, y, 30, 0, 7); c.fill(); c.fillStyle = verl(c, x, y, 0, 15, [[0, '#fff'], [.4, mix(F5.blau, 0.65)], [1, F5.blau]], x - 4, y - 4); c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); for (const s of [-1, 1]) { c.fillStyle = mix(F5.blau, -0.9); c.beginPath(); c.arc(x + r[0] * 5 + r[1] * 4.500 * s, y + r[1] * 5 + r[0] * 4.500 * s, 2.300, 0, 7); c.fill(); }
      fl.fx.malen(c, dt); if (t < bis) satzMitte(c, 'Wischen lenkt den Kometen', 200, (bis - t) * 2, 21);
    }
  };
}

// Musik im Spiel: nimmt die Ausschnitte vom Kern, macht Noten daraus und gibt den genauen Takt vor
const tonHolen = async (id, n) => { const g = kern._spiel, b = g && g.id === id && g.toene && g.toene[n]; if (!b) throw new Error('kein Ton'); return new Promise((ja, nein) => { const p = klang.decodeAudioData(b.slice(0), ja, nein); if (p && p.catch) p.catch(nein); }); };
let versatz = Math.max(-.12, Math.min(.35, +merk.versatz || 0));
const taktZiel = (n, stufe) => Math.max(500, Math.round(n * { leicht: 19, normal: 24, stark: 26 }[stufe] / 100) * 100);
// Rechnet im Hintergrund, damit nichts ruckelt
function taktImFaden(b, stufe, instr) {
  const r = b.sampleRate, t = Math.max(1, Math.round(r / 22050)), n = Math.floor(b.length / t), l = b.getChannelData(0), q = b.numberOfChannels > 1 ? b.getChannelData(1) : null, m = new Float32Array(n), s = new Float32Array(n);
  for (let i = 0, k = 0; i < n; i++) { let x = 0, y = 0; for (let j = 0; j < t; j++, k++) { const c = l[k], e = q ? q[k] : c; x += c + e; y += c - e; } m[i] = x / t / 2; s[i] = y / t / 2; }
  return new Promise((ja, nein) => {
    const hier = () => { try { ja(taktHoeren(m, s, r / t, stufe, instr)); } catch (e) { nein(e); } };
    try { const a = new Worker(new URL('./takt-worker.js', import.meta.url), { type: 'module' }); a.onmessage = (e) => { a.terminate(); ja(e.data); }; a.onerror = () => { a.terminate(); hier(); }; a.postMessage([m, s, r / t, stufe, instr]); } catch (e) { hier(); }
  });
}
let taktInstr = ['gitarre', 'bass', 'schlagzeug'].includes(merk.instr) ? merk.instr : 'gitarre';
function taktSpiel(w, f) {
  const B = w.bahnen, C = B === 3 ? [F5.tuerkis, F5.rosa, F5.gelb] : [F5.tuerkis, F5.rosa, F5.gelb, F5.blau], OBEN = 118, L = 566, BR = 384 / B, VOR = { leicht: 2, normal: 1.6, stark: 1.25 }[w.stufe], puls = Array(B).fill(0), druck = Array(B).fill(0), eigen = d.spiel.v.richtung === 'eigen', id = fl.id;
  const eng = (y) => Math.min(1, .3 + .7 * (y - OBEN) / (L - OBEN)), X = (u, y) => 200 + (8 + u * BR - 200) * eng(y), hoehe = (k) => OBEN + (L - OBEN) * (k < 1 ? Math.pow(k, 1.75) : 1 + (k - 1) * 1.75);
  let nr = 0, stand = 'laden', quelle = null, laut = null, start = 0, warten = 0, urteil = '', bis = 0, farbe = '#fff', beat = 0, stufe = '', stufeBis = 0, laufend = false; const vorab = {};
  himmel(f, 200, 70); const flaeche = (u, v, y1, y2) => { f.beginPath(); f.moveTo(X(u, y1), y1); f.lineTo(X(v, y1), y1); f.lineTo(X(v, L), L); f.lineTo(X(v, L), y2); f.lineTo(X(u, L), y2); f.lineTo(X(u, L), L); f.closePath(); };
  // Das Griffbrett: dunkel, mit leuchtenden Kanten und einer Saite je Bahn
  f.fillStyle = 'rgba(3,4,12,.8)'; flaeche(0, B, OBEN, 714); f.fill();
  for (let i = 0; i < B; i++) { const v = f.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, hexa(C[i], .02)); v.addColorStop(1, hexa(C[i], .2)); f.fillStyle = v; flaeche(i, i + 1, OBEN, L); f.fill(); f.strokeStyle = hexa(C[i], .45); f.lineWidth = 1.6; f.beginPath(); f.moveTo(X(i + .5, OBEN), OBEN); f.lineTo(X(i + .5, L), L); f.stroke(); if (i) { f.strokeStyle = 'rgba(255,255,255,.13)'; f.lineWidth = 1; f.beginPath(); f.moveTo(X(i, OBEN), OBEN); f.lineTo(X(i, L), L); f.lineTo(X(i, L), 714); f.stroke(); } }
  for (const u of [0, B]) neon(f, (c) => { c.moveTo(X(u, OBEN), OBEN); c.lineTo(X(u, L), L); c.lineTo(X(u, L), 712); }, F5.flieder, 2.2);
  const rund = (c, x, y, b, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x - b / 2, y - h / 2, b, h, r); else c.rect(x - b / 2, y - h / 2, b, h); };
  // Noten einmal zeichnen, danach nur kopieren
  const STEIN = C.map((q) => { const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = 260; k.height = 120; c.scale(2, 2); c.translate(65, 30); c.shadowColor = q; c.shadowBlur = 12; rund(c, 0, 0, 92, 30, 15); c.fillStyle = mix(q, -.45); c.fill(); c.shadowBlur = 0; const v = c.createLinearGradient(0, -15, 0, 15); v.addColorStop(0, mix(q, .55)); v.addColorStop(.45, q); v.addColorStop(1, mix(q, -.5)); rund(c, 0, -2, 88, 25, 12.5); c.fillStyle = v; c.fill(); rund(c, 0, -2, 44, 13, 6.5); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-34, -11); c.lineTo(34, -11); c.stroke(); return k; });
  const holen = (n) => vorab[n] || (vorab[n] = tonHolen(id, n).then(async (b) => ({ b, s: await taktImFaden(b, w.stufe, instr) })).catch(() => null)), instr = d.spiel.v.instr || 'gitarre'; let fehlt = null;
  const uhr = () => (klang.currentTime - start) - Math.max(0, Math.min(.3, klang.outputLatency || klang.baseLatency || 0)) - versatz;
  const naechstes = async () => {
    if (laufend || w.aus) return; laufend = true;
    if (nr) { w.aus = true; w.ev.push({ art: 'aus' }); laufend = false; return; }
    if (eigen) { w.setzen(taktStueck(w.stufe)); stand = 'an'; laufend = false; return; }
    const da = (d.spiel && d.spiel.v.lieder || [])[0]; if (!da) { laufend = false; return; }
    const o = await holen(0); if (!fl || fl.w !== w) return;
    if (!o || o.s.noten.length < 8) { w.aus = true; fl.stumm = true; hinweis('Dieses Lied konnte das iPhone nicht lesen. Nimm bitte ein anderes.'); tun({ action: 'zug', zug: 'kaputt' }); return; }
    w.setzen(o.s); fl.noten = o.s.noten.length; fl.ziel = taktZiel(fl.noten, w.stufe); $('#flZiel').textContent = `Artemis’ Ziel: ${zahl(fl.ziel)}`;
    start = klang.currentTime + 2.2; quelle = klang.createBufferSource(); quelle.buffer = o.b; laut = klang.createGain(); laut.gain.value = ton ? .9 : 0;
    // Verpasst du etwas, wird dein Instrument kurz leiser, nicht das ganze Lied
    fehlt = klang.createBiquadFilter(); fehlt.type = 'peaking'; fehlt.frequency.value = { bass: 110, schlagzeug: 2600 }[instr] || 950; fehlt.Q.value = .45; fehlt.gain.value = 0;
    quelle.connect(fehlt); fehlt.connect(laut); laut.connect(klang.destination); quelle.start(start); fl.stopp = () => { try { quelle.stop(); } catch (e) {} };
    w.zeit = uhr(); fl.lied = 0; fl.titel = da.a ? `${da.t}, ${da.a}` : da.t; $('#satz').textContent = fl.titel; stand = 'an'; laufend = false;
  };
  const wo = (v) => { if (v.taste) return [Math.min(B - 1, v.s), 0]; const u = Math.max(0, Math.min(B - .01, (v.cx - 8) / BR)), i = Math.floor(u); return [i, (u - i) * 2 - 1]; };
  return {
    tipp: (v) => { const [b, r] = wo(v); v.bahn = b; puls[b] = Math.max(puls[b], .6); w.tipp(b, r, fl.letzter ? Math.min(.05, Math.max(0, (performance.now() - fl.letzter) / 1000)) : 0); },
    los: (v) => { if (v.bahn !== undefined) w.los(v.bahn); },
    rechnen: (dt) => {
      if (stand === 'laden') { warten += dt; naechstes(); return; }
      if (eigen) { let r = dt; while (r > 0) { w.schritt(Math.min(r, 1 / 120)); r -= 1 / 120; } }
      else if (klang.state === 'running') { const soll = uhr(), ab = soll - w.zeit - dt; w.schritt(Math.max(0, Math.abs(ab) > .06 ? soll - w.zeit : dt + ab * .12)); }
      for (let i = 0; i < B; i++) druck[i] = 0; for (const v of fl.finger.values()) if (v.bahn !== undefined) druck[v.bahn] = 1; beat = Math.max(0, beat - dt * 3.5);
      if (laut) { const z = ton ? .9 : 0; laut.gain.value += (z - laut.gain.value) * Math.min(1, dt * 14); fehlt.gain.value += ((w.zeit < (w.leise || -9) ? -20 : 0) - fehlt.gain.value) * Math.min(1, dt * 16); }
    },
    ereignis: (e) => {
      if (e.art === 'schlag') beat = 1;
      if (e.art === 'takt') { const a = w.stueck.akkord(e.t); if (e.s < 0) { if (e.s % 2 === 0) pling(880, .06, 'square', .04); } else { if (e.s % 4 === 0) pling(130, .18, 'sine', .3); if (e.s % 4 === 2) pling(2400, .04, 'square', .02); if (e.s % 2 === 0) pling(a[0] / 2, .22, 'triangle', .1); if (e.s % 8 === 0) a.forEach((h) => pling(h, .9, 'sine', .035)); } }
      if (e.art === 'treffer') { puls[e.bahn] = 1; if (e.hz) pling(e.hz, .22, 'triangle', .13); const x = X(e.bahn + .5, L); fl.fx.funken(x, L, C[e.bahn], e.gut ? 18 : 8, 210); if (e.gut) fl.fx.welle(x, L, 30, C[e.bahn]); urteil = e.gut ? 'Perfekt' : 'Gut'; farbe = e.gut ? F5.gelb : '#fff'; bis = w.zeit + .4; if (e.mal) { stufe = `× ${e.mal}`; stufeBis = w.zeit + 1.1; } if (e.gut) blick((e.bahn + .5) / B * 2 - 1, .7, .4); }
      // Tippt jemand immer gleich viel zu spät oder zu früh, verschiebt sich das Spiel langsam passend dazu. So passt es auch mit Bluetooth-Kopfhörern
      if (e.art === 'treffer' && !eigen && w.abw.length >= 24) { const m = w.abw.slice().sort((a, b) => a - b)[12]; w.abw = []; versatz = Math.max(-.12, Math.min(.35, versatz + Math.max(-.025, Math.min(.025, m * .5)))); merke({ versatz: +versatz.toFixed(3) }); }
      if (e.art === 'daneben') { urteil = 'Verpasst'; farbe = '#A9A9C0'; bis = w.zeit + .35; w.leise = w.zeit + .3; }
      if (e.art === 'liedaus') {
        nr++; w.aus = true; w.ev.push({ art: 'aus' });
      }
      if (e.art === 'aus' && fl.stopp) fl.stopp();
    },
    malen: (c, dt) => {
      const t = w.zeit; augeMalen(c, 200, 62, 42 * (1 + beat * .08));
      if (stand === 'an') for (const s of w.schlaege) { const k = 1 - (s - t) / VOR; if (k < 0 || k > 1) continue; const y = hoehe(k); c.strokeStyle = `rgba(255,255,255,${.05 + .13 * k})`; c.lineWidth = 1 + k; c.beginPath(); c.moveTo(X(0, y), y); c.lineTo(X(B, y), y); c.stroke(); }
      for (let i = 0; i < B; i++) {
        puls[i] = Math.max(0, puls[i] - dt * 4.5); const an = Math.max(puls[i], druck[i] * .55), x = X(i + .5, L);
        const v = c.createLinearGradient(0, L - 190, 0, L); v.addColorStop(0, hexa(C[i], 0)); v.addColorStop(1, hexa(C[i], .34 * an)); c.fillStyle = v; c.beginPath(); c.moveTo(X(i, L - 190), L - 190); c.lineTo(X(i + 1, L - 190), L - 190); c.lineTo(X(i + 1, L), L); c.lineTo(X(i, L), L); c.fill();
        // Große Taste: die ganze Fläche darunter gehört dazu
        rund(c, x, 658, BR - 10, 98, 20); c.fillStyle = hexa(C[i], .13 + an * .5); c.fill(); c.strokeStyle = hexa(C[i], .55 + an * .45); c.lineWidth = 2; c.stroke(); rund(c, x, 658 - an * 2, (BR - 10) * .36, 9, 4.5); c.fillStyle = hexa(C[i], .5 + an * .5); c.fill();
        if (instr === 'schlagzeug' && !eigen) { c.textAlign = 'center'; c.font = '500 13px ' + FAM; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(i === 0 ? 'Bassdrum' : i === 1 ? 'Snare' : 'Becken', x, 686); }
        rund(c, x, L, BR - 8, 40, 20); c.fillStyle = `rgba(3,4,12,.75)`; c.fill(); c.strokeStyle = C[i]; c.lineWidth = 3 + an * 2; c.stroke(); if (an > .02) { c.fillStyle = hexa(C[i], an * .6); c.fill(); }
      }
      if (stand === 'an') for (let i = w.noten.length - 1; i >= 0; i--) {
        const n = w.noten[i], k = 1 - (n.t - t) / VOR, ende = n.lang ? 1 - (n.t + n.lang - t) / VOR : k; if (k < 0 || ende > 1.18 || (n.fertig > 0 && (!n.lang || n.ab))) continue;
        if (n.lang) { const y1 = hoehe(Math.max(0, ende)), y2 = n.fertig > 0 ? L : hoehe(Math.min(1.1, k)); if (y2 > y1) { const b1 = 9 * eng(y1), b2 = 9 * eng(y2), x1 = X(n.bahn + .5, y1), x2 = X(n.bahn + .5, y2); c.fillStyle = hexa(C[n.bahn], n.fertig < 0 ? .15 : n.fertig > 0 ? .95 : .55); c.beginPath(); c.moveTo(x1 - b1, y1); c.lineTo(x1 + b1, y1); c.lineTo(x2 + b2, y2); c.lineTo(x2 - b2, y2); c.fill(); } if (n.fertig > 0) { if (Math.random() < .4) fl.fx.funken(X(n.bahn + .5, L), L, C[n.bahn], 1, 120); puls[n.bahn] = Math.max(puls[n.bahn], .6); continue; } }
        if (k > 1.18) continue; const y = hoehe(k), g = eng(y) * BR / 100; c.globalAlpha = Math.min(1, k * 6) * (n.fertig < 0 ? .25 : 1); c.drawImage(STEIN[n.bahn], X(n.bahn + .5, y) - 65 * g, y - 30 * g, 130 * g, 60 * g);
      }
      c.globalAlpha = 1; fl.fx.malen(c, dt);
      c.textAlign = 'left'; c.font = '600 26px ' + FAM; c.fillStyle = w.mal() > 1 ? F5.gelb : '#8D90A8'; c.fillText('× ' + w.mal(), 20, 44); c.font = '500 14px ' + FAM; c.fillStyle = '#C9CCE4'; c.fillText(w.welle > 1 ? `${w.welle} in Folge` : '', 20, 70, 110);
      for (let i = 0; i < 10; i++) { c.fillStyle = i < (w.mal() > 3 ? 10 : w.welle % 10) ? F5.gelb : 'rgba(255,255,255,.14)'; c.fillRect(20 + i * 8, 86, 5.500, 5); }
      if (!eigen) { c.textAlign = 'right'; c.font = '500 14px ' + FAM; c.fillStyle = '#C9CCE4'; const r = Math.max(0, Math.ceil((w.dauer || 0) - Math.max(0, t))); if (stand === 'an') c.fillText(`noch ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`, 380, 44); c.fillText({ bass: 'Bass', schlagzeug: 'Schlagzeug' }[instr] || 'Gitarre', 380, 70); }
      if (stand === 'an' && t < bis) { c.textAlign = 'center'; c.globalAlpha = Math.min(1, (bis - t) * 6); c.fillStyle = farbe; c.font = '600 28px ' + FAM; c.strokeStyle = 'rgba(3,4,11,.8)'; c.lineWidth = 6; c.strokeText(urteil, 200, 478); c.fillText(urteil, 200, 478); c.globalAlpha = 1; }
      if (stand === 'an' && t < stufeBis) satzMitte(c, stufe, 300, (stufeBis - t) * 3, 54);
      if (stand === 'laden') satzMitte(c, eigen ? 'Gleich geht es los' : 'Artemis hört das Lied an …', 320, 1, 23); else if (!eigen && klang.state !== 'running') satzMitte(c, 'Tippe zum Weiterspielen', 320, 1, 23);
      else if (t < 0) { if (fl.titel) { const [a, b] = [fl.titel.slice(0, fl.titel.lastIndexOf(', ')), fl.titel.slice(fl.titel.lastIndexOf(', ') + 2)]; satzMitte(c, a, 230, 1, 25); satzMitte(c, b, 262, .8, 17); } satzMitte(c, String(Math.max(1, Math.ceil(-t / .72))), 350, 1, 64); }
      const ganz = 1; c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(150, 112, 100, 3); c.fillStyle = F5.flieder; c.fillRect(150, 112, 100 * Math.max(0, Math.min(1, (nr + (stand === 'an' ? Math.max(0, t) / (w.dauer || 1) : 0)) / ganz)), 3);
    }
  };
}
function folgeSpiel(w, f) {
  const C = [[F5.blau, mix(F5.blau, -0.5), F5.tuerkis], [F5.rosa, mix(F5.rosa, -0.52), F5.gelb], [F5.gelb, mix(F5.gelb, -0.48), F5.rosa], [F5.tuerkis, mix(F5.tuerkis, -0.55), F5.flieder]], HZ = [329.6, 440, 554.4, 659.3]; let text = 'Schau gut hin', rot = 0; himmel(f, 200, 320); rahmen(f, F5.flieder);
  f.strokeStyle = hexa(F5.flieder, .5); f.lineWidth = 1.600; f.setLineDash([.1, 7]); f.lineCap = 'round'; f.beginPath(); f.ellipse(200, 320, 112, 140, 0, 0, 7); f.stroke(); f.setLineDash([]); w.ort.forEach((o, i) => planet(f, o[0], o[1], 46, C[i][0], C[i][1], C[i][2]));
  return {
    tipp: (v) => { if (v.taste) return; const i = w.ort.findIndex((o) => Math.hypot(o[0] - v.cx, o[1] - v.cy) < 68); if (i >= 0) w.tipp(i); },
    rechnen: (dt) => { w.schritt(dt); rot = Math.max(0, rot - dt * 2); },
    ereignis: (e) => {
      const o = e.n === undefined ? null : w.ort[e.n]; if (e.art === 'ton') { pling(HZ[e.n], .35, 'triangle', .16); fl.fx.welle(...o, 46, C[e.n][0]); blick((o[0] - 200) / 112, (o[1] - 320) / 140, .6); }
      if (e.art === 'dran') text = 'Jetzt du'; if (e.art === 'geschafft') { text = 'Richtig! Noch eine dazu'; w.ort.forEach((q, i) => fl.fx.funken(...q, C[i][0], 8, 150)); fl.fx.zahl(200, 270, '+100'); frohBis = performance.now() + 1200; }
      if (e.art === 'autsch') { rot = 1; text = w.aus ? '' : 'Das war falsch. Schau noch mal hin'; fl.fx.funken(...o, '#fff', 14, 200); }
    },
    malen: (c, dt) => {
      const t = w.zeit; augeMalen(c, 200, 320, 40);
      w.ort.forEach((o, i) => { const an = w.an[i] > t; if (!an && !w.zeigt) return; if (an) { c.fillStyle = verl(c, o[0], o[1], 0, 92, [[0, '#fff'], [.3, hexa(C[i][0], .95)], [.55, hexa(C[i][0], .45)], [1, hexa(C[i][0], 0)]]); c.beginPath(); c.arc(o[0], o[1], 92, 0, 7); c.fill(); } else { c.fillStyle = 'rgba(3,4,11,.42)'; c.beginPath(); c.arc(o[0], o[1], 47, 0, 7); c.fill(); } });
      const n = w.folge.length, b = Math.min(18, 330 / n); for (let i = 0; i < n; i++) { c.fillStyle = i < w.i ? (w.zeigt ? '#fff' : F5.gelb) : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(200 + (i - (n - 1) / 2) * b, 590, Math.min(5, b * .32), 0, 7); c.fill(); }
      if (rot) { c.fillStyle = hexa(F5.rosa, rot * .22); c.fillRect(0, 0, 400, 720); } fl.fx.malen(c, dt); satzMitte(c, text, 636, 1, 22); c.font = '500 16px ' + FAM; c.fillStyle = '#C9CCE4'; c.fillText(w.kugel < w.von ? 'Ein Fehler ist erlaubt' : 'Kein Fehler mehr erlaubt', 200, 672);
    }
  };
}

function flipperSpiel(w, f) {
  const [p1, p2, mitte] = w.pilze, L = w.licht; let spur = [], kugel = kugelNeu(), meldung = '', meldungBis = 0;
  himmel(f, mitte.x, mitte.y);
  // Außen dunkel, dann die leuchtende Bande
  f.fillStyle = '#020308'; f.beginPath(); f.rect(0, 0, 400, 720); f.moveTo(388, 720); f.lineTo(388, 200); f.arc(200, 200, 188, 0, Math.PI, true); f.lineTo(12, 720); f.closePath(); f.fill('evenodd');
  neon(f, (c) => { c.moveTo(12, 724); c.lineTo(12, 200); c.arc(200, 200, 188, Math.PI, 0); c.lineTo(388, 724); }, F5.blau, 3.4);
  f.strokeStyle = hexa(F5.flieder, .5); f.lineWidth = 1.2; f.beginPath(); f.arc(200, 200, 180, Math.PI * 1.08, Math.PI * 1.92); f.stroke();
  neon(f, (c) => { c.moveTo(356, 230); c.lineTo(356, 724); }, F5.flieder, 2.6); neon(f, (c) => { c.moveTo(356, 230); c.lineTo(387, 180); }, F5.tuerkis, 1.8);
  for (let i = 0; i < 6; i++) { f.strokeStyle = hexa(F5.tuerkis, .16 + i * .05); f.lineWidth = 2; f.beginPath(); f.moveTo(366, 540 - i * 46); f.lineTo(372, 532 - i * 46); f.lineTo(378, 540 - i * 46); f.stroke(); }
  // Trichter um das Schwarze Loch und Fassungen für die Kristalle
  f.fillStyle = verl(f, w.loch.x, w.loch.y, 2, 46, [[0, 'rgba(0,0,0,.95)'], [.42, 'rgba(2,2,10,.9)'], [.5, hexa(F5.flieder, .35)], [1, hexa(F5.flieder, 0)]]); f.beginPath(); f.arc(w.loch.x, w.loch.y, 46, 0, 7); f.fill();
  for (const z of w.ziele) { f.fillStyle = hexa(F5.tuerkis, .12); f.fillRect(z.li ? 14 : z.x - 5, z.y - 12, 14, 24); }
  for (const s of [1, -1]) {
    const X = (x) => s === 1 ? x : 368 - x; neon(f, (c) => { c.moveTo(X(40), 520); c.lineTo(X(40), 575); c.lineTo(X(107), 634); }, F5.flieder, 2.6);
    // Kristall mit Facetten als Schleuder
    [[[76, 492], [76, 556], [90, 548], .5], [[76, 492], [90, 548], [116, 588], .26], [[76, 556], [116, 588], [90, 548], .14]].forEach((t) => { f.fillStyle = hexa(F5.rosa, t[3]); f.beginPath(); f.moveTo(X(t[0][0]), t[0][1]); f.lineTo(X(t[1][0]), t[1][1]); f.lineTo(X(t[2][0]), t[2][1]); f.fill(); });
    f.strokeStyle = hexa(F5.rosa, .6); f.lineWidth = 1.2; f.beginPath(); f.moveTo(X(76), 492); f.lineTo(X(76), 556); f.lineTo(X(116), 588); f.moveTo(X(76), 492); f.lineTo(X(90), 548); f.lineTo(X(116), 588); f.moveTo(X(76), 556); f.lineTo(X(90), 548); f.stroke();
    f.fillStyle = hexa(F5.tuerkis, .75); f.beginPath(); f.moveTo(X(26), 560); f.lineTo(X(31), 552); f.lineTo(X(21), 552); f.fill();
  }
  f.strokeStyle = hexa(F5.gelb, .28); f.lineWidth = 1.2; f.beginPath(); L.forEach((l, i) => i ? f.lineTo(l.x, l.y) : f.moveTo(l.x, l.y)); f.stroke();
  planet(f, p1.x, p1.y, p1.r, F5.tuerkis, mix(F5.tuerkis, -0.5), F5.flieder); planet(f, p2.x, p2.y, p2.r, F5.rosa, mix(F5.rosa, -0.55), F5.gelb);
  return {
    rechnen: (dt) => {
      const li = [...fl.finger.values()].map((v) => v.s); if (w.bereit()) { if (li.length) fl.kraft = Math.min(1, fl.kraft + dt * 1.1); else if (fl.kraft) { w.schuss(fl.kraft); fl.kraft = 0; } } else fl.kraft = 0;
      [-1, 1].forEach((s, i) => { const an = !w.bereit() && li.includes(s); if (an && !w.arme[i].an) pling(...TON.arm); w.arme[i].an = an; });
      fl.rest += dt; while (fl.rest >= 1 / 480) { w.schritt(1 / 480); fl.rest -= 1 / 480; }
      if (w.b) { const b = w.b; blick((b.x - mitte.x) / 130, (b.y - mitte.y) / 170, .5); for (const p of w.pilze) if (p.an > w.zeit && !p.neu) { p.neu = true; fl.fx.welle(p.x, p.y, p.r, p === mitte ? F5.blau : p === p1 ? F5.tuerkis : F5.rosa); fl.fx.funken(b.x, b.y, '#fff', 7); fl.fx.zahl(p.x, p.y - p.r, '+' + zahl(p.wert * w.mal)); if (p === mitte) auge.blinz = .3; } else if (p.an <= w.zeit) p.neu = false; }
    },
    ereignis: (e) => {
      const b = w.b; if (e.art === 'schleuder' && b) fl.fx.funken(b.x, b.y, F5.rosa, 8); if (e.art === 'licht' && b) { fl.fx.funken(b.x, b.y, F5.gelb, 9, 90); }
      if (e.art === 'name') { meldung = '+' + zahl(e.n) + '  ab jetzt × ' + w.mal; meldungBis = w.zeit + 3; L.forEach((l) => fl.fx.funken(l.x, l.y, F5.gelb, 14, 170)); frohBis = performance.now() + 2500; }
      const sag = (s, z) => { meldung = s; meldungBis = w.zeit + z; };
      if (e.art === 'ziel') { fl.fx.funken(e.x, e.y, F5.tuerkis, 16, 190); fl.fx.zahl(e.x + (e.li ? 24 : -24), e.y, '+' + zahl(150 * w.mal)); }
      if (e.art === 'kreisel') fl.fx.zahl(w.kreisel.x, w.kreisel.y - 26, '+' + zahl(10 * e.n * w.mal));
      if (e.art === 'offen') { sag('Das Schwarze Loch ist offen', 2.6); fl.fx.welle(w.loch.x, w.loch.y, 24, F5.flieder); } if (e.art === 'verschluckt') { sag('Verschluckt …', 1.6); fl.fx.funken(w.loch.x, w.loch.y, F5.flieder, 30, 90); }
      if (e.art === 'multi') { sag('Drei Kugeln! Triff mein Auge', 3); fl.fx.funken(w.loch.x, w.loch.y, F5.gelb, 40, 300); fl.fx.welle(w.loch.x, w.loch.y, 30, F5.gelb); auge.blinz = .3; }
      if (e.art === 'jackpot') { sag('Jackpot!', 1); fl.fx.funken(mitte.x, mitte.y, F5.gelb, 26, 260); } if (e.art === 'auftrag') sag('Neuer Auftrag', 1.6); if (e.art === 'verpasst') sag('Zu langsam', 1.4);
      if (e.art === 'geschafft') { sag('Auftrag geschafft, +' + zahl(e.n), 2.6); frohBis = performance.now() + 2500; fl.fx.funken(mitte.x, mitte.y, F5.tuerkis, 34, 260); } if (e.art === 'strahl') { sag('Rettungsstrahl!', 1.3); fl.fx.funken(e.x, e.y, F5.tuerkis, 26, 280); fl.fx.welle(e.x, e.y, 14, F5.tuerkis); }
      if (e.art === 'retter') { meldung = 'Gerettet!'; meldungBis = w.zeit + 1.8; } if (['weg', 'retter', 'schuss', 'multi', 'eineweg', 'multiaus', 'strahl'].includes(e.art)) spur = [];
    },
    malen: (c, dt) => {
      const t = w.zeit, b = w.b;
      for (const l of L) { if (l.an) { c.fillStyle = verl(c, l.x, l.y, 4, 30, [[0, hexa(F5.gelb, .5)], [1, hexa(F5.gelb, 0)]]); c.fillRect(l.x - 30, l.y - 30, 60, 60); } c.beginPath(); c.arc(l.x, l.y, 14, 0, 7); c.fillStyle = l.an ? verl(c, l.x, l.y, 0, 17, [[0, mix(F5.gelb, 0.75)], [.5, F5.gelb], [1, mix(F5.gelb, -0.42)]], l.x - 4, l.y - 5) : 'rgba(8,10,28,.85)'; c.fill(); c.strokeStyle = l.an ? mix(F5.gelb, 0.65) : hexa(F5.gelb, .5); c.lineWidth = 1.4; c.stroke(); c.fillStyle = l.an ? mix(F5.gelb, -0.88) : mix(F5.gelb, 0.4); c.font = '600 15px ' + FAM; c.textAlign = 'center'; c.fillText(l.b, l.x, l.y + 1); }
      // Schwarzes Loch: offen dreht sich ein Strudel darum
      const o = w.loch; if (o.auf || w.haelt) { for (let i = 0; i < 3; i++) { c.strokeStyle = hexa([F5.flieder, F5.rosa, F5.gelb][i], .85); c.lineWidth = 2.6 - i * .4; c.lineCap = 'round'; const a = -t * (3 + i) + i * 2.1, r = 20 + i * 6 + Math.sin(t * 5 + i) * 2; c.beginPath(); c.arc(o.x, o.y, r, a, a + 2.2); c.stroke(); } } else { c.strokeStyle = hexa(F5.flieder, .4); c.lineWidth = 1.4; c.beginPath(); c.arc(o.x, o.y, 20, 0, 7); c.stroke(); }
      for (const z of w.ziele) if (!z.weg) { const s = z.li ? 1 : -1, x = z.x - 7 * s; c.fillStyle = hexa(F5.tuerkis, .22); c.fillRect(x - 4, z.y - 16, 8 + 12 * s, 32); c.fillStyle = mix(F5.tuerkis, -.25); c.beginPath(); c.moveTo(x, z.y - 13); c.lineTo(x + 11 * s, z.y - 5); c.lineTo(x + 11 * s, z.y + 5); c.lineTo(x, z.y + 13); c.fill(); c.fillStyle = mix(F5.tuerkis, .55); c.beginPath(); c.moveTo(x, z.y - 13); c.lineTo(x + 11 * s, z.y - 5); c.lineTo(x, z.y); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.stroke(); }
      // Kreisel: ein Blatt, das sich um die Querachse dreht
      const kr = w.kreisel, kh = Math.cos(kr.w) * 15; c.strokeStyle = hexa(F5.gelb, .55); c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(kr.x - 23, kr.y); c.lineTo(kr.x + 23, kr.y); c.stroke(); c.fillStyle = Math.sin(kr.w) > 0 ? mix(F5.gelb, .1) : mix(F5.gelb, -.45); c.beginPath(); c.moveTo(kr.x - 16, kr.y); c.lineTo(kr.x - 9, kr.y - kh); c.lineTo(kr.x + 9, kr.y - kh); c.lineTo(kr.x + 16, kr.y); c.lineTo(kr.x + 9, kr.y + kh); c.lineTo(kr.x - 9, kr.y + kh); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.stroke();
      if (w.strahl) for (const x of [26, 342]) { c.fillStyle = hexa(F5.tuerkis, .35 + .25 * Math.sin(t * 4)); for (let i = 0; i < 3; i++) { const y = 690 - i * 13; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x, y - 8); c.lineTo(x + 7, y); c.lineTo(x, y - 3); c.fill(); } }
      if (w.auftrag) { const a = w.auftrag, r = Math.max(0, (a.bis - t) / a.sek); c.textAlign = 'center'; c.font = '500 17px ' + FAM; c.fillStyle = '#F5F5F4'; c.fillText(a.text, 184, 390, 230); c.font = '600 16px ' + FAM; c.fillStyle = F5.tuerkis; c.fillText(`${a.da} von ${a.von}`, 184, 411); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(124, 426, 120, 3); c.fillStyle = r < .25 ? F5.rosa : F5.tuerkis; c.fillRect(124, 426, 120 * r, 3); }
      for (const p of [p1, p2]) if (p.an > t) { c.fillStyle = verl(c, p.x, p.y, 0, p.r * 1.6, [[0, 'rgba(255,255,255,.85)'], [.6, hexa(p === p1 ? F5.tuerkis : F5.rosa, .5)], [1, hexa(F5.blau, 0)]]); c.beginPath(); c.arc(p.x, p.y, p.r * 1.6, 0, 7); c.fill(); }
      augeMalen(c, mitte.x, mitte.y, mitte.r * (mitte.an > t ? 1.12 : 1));
      for (const x of w.waende) if (x.kick) neon(c, (c) => { c.moveTo(x.s[0], x.s[1]); c.lineTo(x.s[2], x.s[3]); }, F5.rosa, x.an > t ? 6 : 3.2);
      if (w.zeit < w.retter && b && !b.bahn && (w.retter - t > 3 || Math.sin(t * 14) > 0)) neon(c, (c) => { c.moveTo(118, 706); c.quadraticCurveTo(184, 690, 250, 706); }, F5.tuerkis, 2.6);
      for (const a of w.arme) {
        const s = w.spitze(a), n = [-(s[1] - a.y) / 65, (s[0] - a.x) / 65], form = (d) => { c.beginPath(); c.moveTo(a.x + n[0] * 9 + d, a.y + n[1] * 9 + d); const v = Math.atan2(n[1], n[0]); c.arc(s[0] + d, s[1] + d, 5.5, v, v + Math.PI, true); c.lineTo(a.x - n[0] * 9 + d, a.y - n[1] * 9 + d); c.closePath(); };
        c.fillStyle = 'rgba(0,0,0,.55)'; form(5); c.fill(); const o = n[1] < 0 ? 1 : -1, v = c.createLinearGradient(a.x + n[0] * 9 * o, a.y + n[1] * 9 * o, a.x - n[0] * 9 * o, a.y - n[1] * 9 * o); v.addColorStop(0, mix(F5.gelb, 0.75)); v.addColorStop(.35, F5.gelb); v.addColorStop(1, mix(F5.gelb, -0.38)); c.fillStyle = v; form(0); c.fill(); c.strokeStyle = 'rgba(255,248,220,.9)'; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = verl(c, a.x, a.y, 0, 13, [[0, '#fff'], [.3, F5.flieder], [1, mix(F5.flieder, -0.75)]], a.x - 4, a.y - 5); c.beginPath(); c.arc(a.x, a.y, 11, 0, 7); c.fill(); c.strokeStyle = hexa(F5.flieder, .9); c.stroke();
      }
      for (let i = 0; i < w.von - w.kugel; i++) kugelMalen(c, kugelNeu(), 30 + i * 22, 700, 7);
      if (w.mal > 1) { c.fillStyle = F5.gelb; c.font = '600 26px ' + FAM; c.textAlign = 'center'; c.fillText('× ' + w.mal, 184, 510); }
      if (w.bereit()) { c.fillStyle = 'rgba(8,10,28,.9)'; c.fillRect(365, 566, 14, 96); const v = c.createLinearGradient(0, 662, 0, 566); v.addColorStop(0, F5.tuerkis); v.addColorStop(.6, F5.gelb); v.addColorStop(1, F5.rosa); c.fillStyle = v; c.fillRect(365, 662 - 96 * fl.kraft, 14, 96 * fl.kraft); c.strokeStyle = hexa(F5.tuerkis, .7); c.lineWidth = 1.2; c.strokeRect(365, 566, 14, 96); meldung = fl.kraft ? 'Loslassen!' : 'Halten und loslassen'; meldungBis = t + .1; }
      for (const q of w.mehr) { q.spur = (q.spur || []).concat([[q.x, q.y]]).slice(-9); for (let i = 1; i < q.spur.length; i++) { c.strokeStyle = hexa(F5.gelb, i / q.spur.length * .4); c.lineWidth = i / q.spur.length * 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(...q.spur[i - 1]); c.lineTo(...q.spur[i]); c.stroke(); } kugelMalen(c, q.bild = q.bild || kugelNeu(), q.x, q.y, w.R); }
      if (b && !w.haelt) {
        spur.push([b.x, b.y]); if (spur.length > 12) spur.shift(); c.lineCap = 'round'; for (let i = 1; i < spur.length; i++) { c.strokeStyle = hexa(i % 2 ? F5.tuerkis : F5.blau, i / spur.length * .42); c.lineWidth = i / spur.length * 15; c.beginPath(); c.moveTo(...spur[i - 1]); c.lineTo(...spur[i]); c.stroke(); }
        kugelMalen(c, kugel, b.x, b.y, w.R);
      }
      fl.fx.malen(c, dt); if (t < meldungBis) { c.textAlign = 'center'; c.font = '500 21px ' + FAM; c.lineWidth = 5; c.strokeStyle = 'rgba(3,4,11,.85)'; c.strokeText(meldung, 184, 462, 330); c.fillStyle = '#fff'; c.fillText(meldung, 184, 462, 330); }
    }
  };
}

function jagdSpiel(w, f) {
  const a = w.auge; himmel(f, 200, 78); let text = 'Zieh mit dem Finger', textBis = 3, rutsch = 0, sterne = Array.from({ length: 46 }, () => ({ x: Math.random() * 400, y: Math.random() * 720, v: 25 + Math.random() * 110 }));
  neon(f, (c) => { c.roundRect ? c.roundRect(6, 6, 388, 708, 26) : c.rect(6, 6, 388, 708); }, F5.blau, 2.6);
  const schiff = (c, x, y, k) => {
    const fl2 = 12 + Math.random() * 9; c.fillStyle = verl(c, x, y + 20, 0, 24, [[0, hexa(F5.tuerkis, .55)], [1, hexa(F5.tuerkis, 0)]]); c.fillRect(x - 24, y - 4, 48, 48);
    c.fillStyle = '#EFFFFF'; c.beginPath(); c.moveTo(x - 5, y + 13); c.lineTo(x, y + 14 + fl2); c.lineTo(x + 5, y + 13); c.fill();
    c.save(); c.translate(x, y); c.transform(1 - Math.abs(k) * .25, k * .12, 0, 1, 0, 0);
    [[[0, -23], [-20, 15], [0, 7], mix(F5.blau, 0.75)], [[0, -23], [20, 15], [0, 7], mix(F5.blau, -0.35)], [[-20, 15], [0, 7], [-6, 17], mix(F5.flieder, -0.45)], [[20, 15], [0, 7], [6, 17], mix(F5.flieder, -0.7)]].forEach((t) => { c.fillStyle = t[3]; c.beginPath(); c.moveTo(...t[0]); c.lineTo(...t[1]); c.lineTo(...t[2]); c.fill(); });
    c.strokeStyle = F5.tuerkis; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -23); c.lineTo(20, 15); c.lineTo(0, 7); c.lineTo(-20, 15); c.closePath(); c.stroke(); c.fillStyle = F5.rosa; c.beginPath(); c.arc(0, -2, 3.4, 0, 7); c.fill(); c.restore();
  };
  return {
    rechnen: (dt) => {
      const vx = w.x; for (const v of fl.finger.values()) if (v.dx || v.dy) { w.zx = Math.max(20, Math.min(380, w.zx + v.dx)); w.zy = Math.max(400, Math.min(690, w.zy + v.dy)); v.dx = v.dy = 0; } else if (v.taste) w.zx = Math.max(20, Math.min(380, w.zx + v.s * 420 * dt));
      fl.rest += dt; while (fl.rest >= 1 / 120) { w.schritt(1 / 120); fl.rest -= 1 / 120; } rutsch += ((w.x - vx) / Math.max(dt, .008) / 420 - rutsch) * .2; blick((w.x - a.x) / 190, .7, .5);
    },
    ereignis: (e) => {
      if (e.art === 'bumm') { fl.fx.funken(e.x, e.y, F5.gelb, e.r > 26 ? 18 : 10, 170); fl.fx.funken(e.x, e.y, F5.rosa, 6); fl.fx.welle(e.x, e.y, e.r, F5.gelb); fl.fx.zahl(e.x, e.y, '+' + e.n); }
      if (e.art === 'treff') fl.fx.funken(e.x, e.y, '#fff', 3, 80); if (e.art === 'auge') fl.fx.funken(e.x, e.y, F5.blau, 4, 90);
      if (e.art === 'zwinkert') { auge.blinz = .3; frohBis = performance.now() + 1500; fl.fx.zahl(e.x, e.y + 30, 'Hey! +' + e.n); }
      if (e.art === 'gabe') { fl.fx.welle(e.x, e.y, 14, F5.tuerkis); if (e.n) fl.fx.zahl(e.x, e.y, '+' + e.n); } if (e.art === 'geschuetzt') fl.fx.welle(e.x, e.y, 30, F5.blau);
      if (e.art === 'autsch') { fl.fx.funken(e.x, e.y, F5.rosa, 34, 260); fl.fx.welle(e.x, e.y, 16, F5.rosa); if (w.kugel < w.von || !w.aus) { text = w.kugel === w.von ? 'Letztes Schiff' : 'Autsch!'; textBis = w.zeit + 1.6; } }
      if (e.art === 'welle') { text = 'Welle ' + w.welle; textBis = w.zeit + 1.8; }
    },
    malen: (c, dt) => {
      const t = w.zeit; c.lineCap = 'round'; for (const s of sterne) { s.y += s.v * dt; if (s.y > 712) { s.y = 8; s.x = 10 + Math.random() * 380; } c.strokeStyle = `rgba(200,220,255,${s.v / 260})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y - s.v * .06); c.stroke(); }
      augeMalen(c, a.x, a.y, a.r * (a.an > t ? 1.08 : 1));
      for (const s of w.schuss) { c.strokeStyle = hexa(F5.tuerkis, .28); c.lineWidth = 8; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y + 13); c.stroke(); c.strokeStyle = '#E9FFFE'; c.lineWidth = 2.6; c.stroke(); }
      for (const q of w.steine) {
        const P = q.form.map((k, i) => { const v = q.dreh + i / 9 * Math.PI * 2; return [q.x + Math.cos(v) * q.r * k, q.y + Math.sin(v) * q.r * k]; }), weg = () => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };
        c.lineJoin = 'round'; c.strokeStyle = hexa(F5.flieder, .2); c.lineWidth = 6; weg(); c.stroke(); c.fillStyle = q.an > t ? '#fff' : verl(c, q.x, q.y, 0, q.r * 1.2, [[0, mix(F5.flieder, 0.6)], [.35, mix(F5.flieder, -0.3)], [.8, mix(F5.flieder, -0.75)], [1, mix(F5.flieder, -0.9)]], q.x - q.r * .4, q.y - q.r * .45); c.fill();
        c.strokeStyle = 'rgba(12,8,36,.55)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 9; i += 2) { c.moveTo(...P[i]); c.lineTo(q.x + (P[(i + 3) % 9][0] - q.x) * .25, q.y + (P[(i + 3) % 9][1] - q.y) * .25); } c.stroke(); c.strokeStyle = hexa(F5.flieder, .95); c.lineWidth = 1.5; weg(); c.stroke();
      }
      for (const g of w.gaben) { const f1 = { stern: F5.gelb, doppel: F5.tuerkis, schild: F5.blau }[g.art]; c.fillStyle = verl(c, g.x, g.y, 0, 26, [[0, hexa(f1, .55)], [1, hexa(f1, 0)]]); c.fillRect(g.x - 26, g.y - 26, 52, 52); c.strokeStyle = f1; c.fillStyle = 'rgba(6,8,24,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, 14, 0, 7); c.fill(); c.stroke(); c.lineWidth = 2.4; c.beginPath(); if (g.art === 'stern') { for (let i = 0; i < 11; i++) { const v = i / 10 * Math.PI * 2 - 1.57, r = i % 2 ? 3.6 : 8.5; c.lineTo(g.x + Math.cos(v) * r, g.y + Math.sin(v) * r); } c.fillStyle = f1; c.fill(); } else if (g.art === 'doppel') { c.moveTo(g.x - 4, g.y - 6); c.lineTo(g.x - 4, g.y + 6); c.moveTo(g.x + 4, g.y - 6); c.lineTo(g.x + 4, g.y + 6); c.stroke(); } else { c.arc(g.x, g.y, 7, .5, 5.8); c.stroke(); } }
      if (!w.aus && (t > w.sicher || Math.sin(t * 22) > -.2)) schiff(c, w.x, w.y, Math.max(-1, Math.min(1, rutsch)));
      if (t < w.schild && (w.schild - t > 3 || Math.sin(t * 14) > 0)) neon(c, (c) => c.arc(w.x, w.y, 30, 0, 7), F5.blau, 1.8);
      for (let i = 0; i < w.von - w.kugel; i++) { c.save(); c.translate(26 + i * 24, 694); c.scale(.42, .42); schiff(c, 0, 0, 0); c.restore(); }
      fl.fx.malen(c, dt); if (t < textBis) { c.textAlign = 'center'; c.globalAlpha = Math.min(1, (textBis - t) * 3); c.fillStyle = '#fff'; c.font = '500 26px ' + FAM; c.fillText(text, 200, 330, 364); c.globalAlpha = 1; }
    }
  };
}
const flAn = () => fl && offen && AKTION[art] && !fl.w.aus;
$('#spiel').addEventListener('pointerdown', (e) => { if (!flAn() || e.target.closest('button')) return; e.preventDefault(); const r = $('#platz canvas').getBoundingClientRect(); fl.finger.set(e.pointerId, { s: e.clientX < innerWidth / 2 ? -1 : 1, x: e.clientX, y: e.clientY, dx: 0, dy: 0, cx: (e.clientX - r.left) / r.width * 400, cy: (e.clientY - r.top) / r.height * 720 }); if (fl.spiel.tipp) fl.spiel.tipp(fl.finger.get(e.pointerId)); });
an(window, 'pointermove', (e) => { const v = fl && fl.finger.get(e.pointerId); if (!v || v.taste) return; const k = 400 / ($('#platz canvas') || { clientWidth: 400 }).clientWidth * 1.15; v.dx += (e.clientX - v.x) * k; v.dy += (e.clientY - v.y) * k; v.x = e.clientX; v.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) an(window, n, (e) => { if (fl) { const v = fl.finger.get(e.pointerId); fl.finger.delete(e.pointerId); if (v && fl.spiel.los) fl.spiel.los(v); } });
$('#spiel').addEventListener('touchmove', (e) => { if (AKTION[art] || (MALT[art] && e.target === cv)) e.preventDefault(); }, { passive: false });
const TASTE = { ArrowLeft: -1, ArrowRight: 1, ' ': 1 }, TASTE3 = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
an(document, 'keydown', (e) => { const T = art === 'takt' ? TASTE3 : TASTE; if (flAn() && T[e.key] !== undefined && !inKnopf(e)) { e.preventDefault(); if (!fl.finger.has(e.key)) { fl.finger.set(e.key, { s: T[e.key], taste: true }); if (fl.spiel.tipp) fl.spiel.tipp(fl.finger.get(e.key)); } } }); an(document, 'keyup', (e) => { if (fl) { const v = fl.finger.get(e.key); fl.finger.delete(e.key); if (v && fl.spiel.los) fl.spiel.los(v); } });
an(document, 'visibilitychange', () => { if (fl) { fl.finger.clear(); fl.letzter = 0; if (fl.art === 'takt' && klang) (document.hidden ? klang.suspend() : klang.resume()).catch(() => {}); } if (document.hidden && stille) stille.pause(); });
let flSendet = false; jede(async () => {
  if (!fl || !offen || flSendet || !AKTION[art] || (d.spiel && (d.spiel.fertig || d.spiel.aus))) return;
  const w = fl.w, lichter = w.licht ? w.licht.reduce((a, l, i) => a + (l.an ? 1 << i : 0), 0) : 0, stand = [w.punkte, w.kugel, lichter, w.welle, fl.lied, fl.noten].join(); if (stand === fl.gemeldet && !w.aus) return;
  flSendet = true; const ich = fl;
  try { const j = await api({ action: 'zug', id: fl.id, punkte: w.punkte, kugel: w.kugel, namen: w.welle || w.namen, lichter, lied: fl.lied || 0, noten: fl.noten, aus: w.aus }); if (fl === ich && offen) { ich.gemeldet = stand; d = j; zeigen(); } } catch (e) {} finally { flSendet = false; }
}, 900);

function schliessen() { const m = $('#mensch'); if (m) m.remove(); $('#rede').classList.remove('hoert'); if (fl && fl.stopp) fl.stopp(); liedStopp(); if (stille) stille.pause(); fl = null; offen = false; spielId = ''; art = ''; $('#spiel').hidden = true; $('#ende').hidden = true; }
async function starten(k, stufe) { if (warte) return; warte = true; await tun({ action: 'start', spiel: k, stufe }); warte = false; }
// Namen ändern
function dabeiAuf() { $('#dabeiT').textContent = zuZweit ? 'Wer spielt?' : 'Wie heißt du?'; $('#zweiZeile').hidden = !zuZweit; $('#fName').value = ichName; $('#fZwei').value = zweiName; $('#dabei').hidden = false; $(ichName && zuZweit ? '#fZwei' : '#fName').focus(); }
$('#dabei form').onsubmit = async (e) => { e.preventDefault(); ichName = $('#fName').value.replace(/[<>]/g, '').trim().slice(0, 14); if (zuZweit) zweiName = $('#fZwei').value.replace(/[<>]/g, '').trim().slice(0, 14); merke({ name: ichName, zwei: zweiName }); if (W.activeElement) W.activeElement.blur(); $('#dabei').hidden = true; if (paar()) kern._spielNamen = { [ICH]: ichName || 'Eins', [ZWEI]: zweiName || 'Zwei' }; await tun({}); };
$('#dabeiNein').onclick = () => { $('#dabei').hidden = true; };
$('#nameAuf').onclick = () => dabeiAuf();
$('#leute').onclick = (e) => { if (e.target.closest('#meinName')) dabeiAuf(); };
W.addEventListener('click', async (e) => {
  const s = e.target.closest('[data-spiel]'), z = e.target.closest('[data-zug]'), t = e.target.closest('[data-stufe]');
  const ins = e.target.closest('[data-instr]'); if (ins) { taktInstr = ins.dataset.instr; merke({ instr: taktInstr }); W.querySelectorAll('[data-instr]').forEach((b) => b.setAttribute('aria-pressed', b === ins)); return; }
  const pa = e.target.closest('[data-paar]'); if (pa) { zuZweit = !!pa.dataset.paar; merke({ zuZweit }); uebersicht(); if (zuZweit && !zweiName) dabeiAuf(); return; }
  if (s) starten(s.dataset.spiel);
  else if (t) tun({ action: 'set', stufe: t.dataset.stufe });
  else if (z && !warte && d && d.spiel && !d.spiel.fertig) { warte = true; await tun(Object.assign({ action: 'zug', zug: z.dataset.zug }, art === 'takt' ? { instr: taktInstr } : {})); warte = false; }
});
an(document, 'keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && ziel(e).matches && ziel(e).matches('rect[data-zug]')) { e.preventDefault(); ziel(e).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); } });
$('#nochmal').onclick = () => starten(art, MALT[art] || art === 'raten' ? d.spiel && d.spiel.stufe : undefined);
$('#zurueck').onclick = $('#schluss').onclick = () => { schliessen(); tun({ action: 'zu' }); };
$('#trost').onclick = async () => { try { d = await api({ action: 'trost' }); uebersicht(); if (d.trost) hinweis('Artemis: ' + d.trost); } catch (e) { hinweis(e.message); } };
$('#stimmeAn').onchange = (e) => tun({ action: 'set', stimme: e.target.checked });
$('#launeAn').onchange = (e) => tun({ action: 'set', laune: e.target.checked });
let fragt = false, still = 0;
jede(async () => { if (!offen || fragt || warte || document.hidden) return; fragt = true; const id = spielId; try { const j = await api({}); if (offen && id === spielId && !warte && !(j.spiel && j.spiel.v && d.spiel && d.spiel.v && j.spiel.id === d.spiel.id && j.spiel.v.zn < d.spiel.v.zn)) { d = j; zeigen(); } still = 0; } catch (e) { if (++still === 4) hinweis(e.message); } finally { fragt = false; } }, 800);
return {
  auf() { if (laeuft) return; laeuft = true; uhren = takte.map(([f, ms]) => setInterval(f, ms)); requestAnimationFrame(dreh); tun({}); },
  zu() { if (!laeuft) return; if (offen && (AKTION[art] || art === 'lied' || (d && d.spiel && d.spiel.sek && !d.spiel.fertig))) { schliessen(); api({ action: 'zu' }).catch(() => {}); } laeuft = false; uhren.forEach(clearInterval); liedStopp(); },
  weg() { this.zu(); stop.abort(); W.replaceChildren(); },
  starten, get spielt() { return offen; }
};
}
