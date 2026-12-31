// Die Spiele auf dem Bildschirm. Regeln und Artemis' Züge kommen aus kern.js, gezeichnet und getippt wird hier.
// W ist ein eigener kleiner Bereich (Shadow Root), damit sich das Aussehen der Spiele und der App nicht in die Quere kommen.
import { motor } from "../auge.js";
import { SPIEL_TEILE } from "./teile.js";
import { bloeckeWelt, flipperWelt, folgeWelt, jagdWelt, schlangeWelt, TAKT_STUFEN, taktFein, taktNote, taktStueck, taktWelt } from "./welten.js";
import { taktBand, taktHoeren, taktRiff, taktTrennen } from "./hoeren.js";
const HTML = `<main>
<h1>Spiele</h1>
<div id="laune" hidden><div id="augeHaupt"></div><div class="wort"><b id="launeTitel"></b><p class="leise" id="launeText"></p></div><button class="knopf" id="trost" hidden>Aufmuntern</button></div>
<h2 class="weg">Gegen Artemis</h2>
<div id="liste"></div>
<h2>Einstellungen</h2>
<p>Wie gut spielt Artemis?</p><p class="leise">Gilt für die Brettspiele, Memory, Lied erraten und das Punkteziel bei den Geschicklichkeitsspielen</p>
<div class="wahl" id="stufe" role="group" aria-label="Spielstärke"><button data-stufe="leicht">leicht</button><button data-stufe="normal">normal</button><button data-stufe="stark">stark</button></div>
<div class="schalter"><span>Dein Name<small id="nameJetzt"></small></span><button type="button" class="knopf" id="nameAuf">Ändern</button></div>
<label class="schalter"><span>Musik in den Spielen<small>Läuft bei Tetris, Flipper und den anderen Geschicklichkeitsspielen.</small></span><input type="checkbox" id="musikAn"></label>
<label class="schalter"><span>Spiele wirken auf Artemis’ Laune<small>Gewinnen freut es. Verliert es dreimal in Folge, schmollt es ein bisschen.</small></span><input type="checkbox" id="launeAn"></label>
<label class="schalter"><span>Artemis spricht beim Spielen<small>Mit der Stimme, die du unter „Mehr“ gewählt hast.</small></span><input type="checkbox" id="stimmeAn"></label>
</main>
<section id="spiel" hidden aria-label="Spiel">
<slot name="grund"></slot><div id="kopf"><b id="titel"></b><span id="uhr" role="timer"></span><button class="knopf" id="ton" hidden></button><button class="knopf" id="schluss">Beenden</button></div>
<div id="leute" hidden></div><div id="seiten" class="wahl" role="group" aria-label="Wer gegen wen?" hidden><button data-duell="1">Gegeneinander</button><button data-duell="">Zusammen gegen Artemis</button></div><div id="auftrag"></div><div id="platz"></div><div id="rede"><div id="augeSpiel"></div><div id="satz" aria-live="polite"></div></div><div id="stifte" hidden></div>
<div id="ende" hidden><div id="endeSterne" hidden></div><h2></h2><p></p><p id="endeRekord" hidden></p><div><button class="knopf voll" id="nochmal">Noch einmal</button><button class="knopf" id="anderes" hidden>Anderes Lied</button><button class="knopf" id="zurueck">Andere Spiele</button></div></div>
</section>
<div id="tonWahl" role="dialog" aria-modal="true" aria-labelledby="tonT" hidden><div><h2 id="tonT">Ton</h2><label class="schalter"><span>Ton im Spiel</span><input type="checkbox" id="tonGeht"></label><label class="schalter"><span>Musik im Spiel</span><input type="checkbox" id="tonMusik"></label><label class="schalter"><span>Artemis spricht<small>Aus: Die Kommentare stehen nur noch da.</small></span><input type="checkbox" id="tonSpricht"></label><button type="button" class="knopf voll" id="tonFertig">Weiterspielen</button></div></div>
<div id="dabei" role="dialog" aria-modal="true" aria-labelledby="dabeiT" hidden><form><h2 id="dabeiT"></h2><label>Dein Name<input id="fName" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Name eingeben"></label><label id="zweiZeile" hidden>Zweiter Name<input id="fZwei" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Name eingeben"></label><button class="knopf voll gross" id="dabeiJa">Fertig</button><button type="button" class="knopf leiser" id="dabeiNein">Abbrechen</button></form></div>
<div id="hinweis" role="status" hidden></div>`;
// kern: das Spiel. tools: { palette() fünf Farben, „blau“ ist darin die Hauptfarbe, malfarben() die echten Stiftfarben, augenFarben(), titel und schrift aus dem Design, art astral|beides|cyber, ruhig(), musik() läuft gerade Musik, photo(datei, kante), merk gemerkte Kleinigkeiten, merke(teil) }
export function seite(W, kern, tools) {
const F5 = tools.palette(), ART = tools.art, merk = { ...tools.merk }, merke = (t) => { Object.assign(merk, t); tools.merke(t); }, FAM = tools.schrift, TITEL = tools.titel, STIFT = tools.malfarben();
const $ = (s) => W.querySelector(s), esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stop = new AbortController(), takte = [], jede = (f, ms) => { takte.push([f, ms]); }; let laeuft = false, uhren = [];
const an = (wo, art, f, o) => wo.addEventListener(art, f, { ...o, signal: stop.signal }), ziel = (e) => e.composedPath()[0] || e.target, inKnopf = (e) => !!(ziel(e).closest && ziel(e).closest('button'));
// Angaben in style="" erlaubt die Seite nicht. Sie werden deshalb nach dem Einsetzen einzeln übernommen
const ein = (el) => ({ set html(t) { el.innerHTML = String(t).replace(/ style="/g, ' data-st="'); for (const x of el.querySelectorAll('[data-st]')) { x.style.cssText = x.dataset.st; x.removeAttribute('data-st'); } } });
W.append(document.createRange().createContextualFragment(HTML));
const SPIELE = [
  ['malen', 'Montagsmaler', 'Artemis und du malt abwechselnd', 'var(--c)', '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'],
  ['raten', 'Montagsmaler', '', 'var(--b)', '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.600"/>'],
  ['ttt', 'Tic-Tac-Toe', 'Drei in einer Reihe', 'var(--a)', '<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/>'],
  ['vier', 'Vier gewinnt', 'Vier in einer Reihe', 'var(--d)', '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/>'],
  ['flipper', 'Flipper', 'Knack Artemis’ Punkteziel', 'var(--c)', '<circle cx="12" cy="6" r="3"/><path d="M3 15l7 4M21 15l-7 4M4 4v7M20 4v7"/>'],
  ['jagd', 'Sternenjagd', 'Schieß Artemis’ Asteroiden ab'],
  ['wer', 'Wer bin ich?', 'Mit Ja und Nein erraten'], ['luege', 'Lügendetektor', 'Drei Dinge, eins ist gelogen'], ['abenteuer', 'Abenteuer', 'Artemis erzählt, du entscheidest'],
  ['lied', 'Lied erraten', 'Ein Ausschnitt, vier Antworten'], ['takt', 'Takt-Tipper', 'Gitarre, Bass oder Schlagzeug'], ['bloecke', 'Kristallbrecher', 'Artemis bewacht die Kristalle'], ['schlange', 'Kometenschweif', 'Sterne sammeln, nicht verheddern'], ['tetris', 'Sternenblöcke', 'Der Klassiker Tetris'], ['mond', 'Mondhunger', 'Wie Pac-Man'], ['invasion', 'Invasion', 'Wie Space Invaders'], ['pong', 'Lichtball', 'Pong gegen Artemis'], ['strasse', 'Sternenstraße', 'Wie Frogger'], ['zwei', '2048', 'Gleiche Zahlen vereinen'],
  ['memory', 'Memory', 'Mit Artemis’ Symbolen'], ['folge', 'Farbfolge', 'Merken und nachtippen'], ['schiffe', 'Schiffe versenken', 'Finde Artemis’ Flotte'], ['malenalle', 'Montagsmaler für alle', 'iPhone herumgeben, alle raten gegen Artemis'], ['foto', 'Fotojagd', 'Finde, was Artemis sucht'],
  ['sudoku', 'Sudoku', 'Von 4 × 4 bis Experte'], ['kreuz', 'Kreuzworträtsel', 'Für Kinder und Erwachsene'], ['suche', 'Wortsuche', 'Artemis sucht mit'], ['rechnen', 'Rechenkreuz', 'Rechnungen, die sich kreuzen'], ['zahlen', 'Zahlenfolgen', 'Welche Zahl fehlt?'],
  ['ssp', 'Schere, Stein, Papier', 'Wer zuerst drei Punkte hat', 'var(--ac)', '<path d="M6 4l9 12M18 4L9 16"/><circle cx="7.500" cy="18" r="2.500"/><circle cx="16.500" cy="18" r="2.500"/>']];
const FARBEN = ['#F5F5F4', STIFT.blau, STIFT.rosa, STIFT.gelb, STIFT.tuerkis];
const HAND = { schere: F5.rosa, stein: F5.flieder, papier: F5.tuerkis };
// ----- Artemis’ Auge -----
const SP = SPIEL_TEILE({ art: ART, ...F5 }), mix = SP.ton;
{ const st = W.host.style; st.setProperty('--text1', FAM); st.setProperty('--titel1', TITEL); [['--ac', 'blau'], ['--a', 'blau'], ['--b', 'rosa'], ['--c', 'gelb'], ['--d', 'tuerkis']].forEach((x) => st.setProperty(x[0], F5[x[1]])); [.95, .91, .87, .83, .8, .72].forEach((k, i) => st.setProperty('--n' + i, mix(F5.blau, -k))); [.7, .58, .42].forEach((k, i) => st.setProperty('--r' + i, mix(F5.blau, -k))); }
const augeCv = document.createElement('canvas'); augeCv.width = augeCv.height = 330; augeCv.className = 'auge'; augeCv.setAttribute('aria-hidden', 'true');
const auge = motor(augeCv); auge.farben = tools.augenFarben(); auge.stufe = 0; auge.technik = { astral: 0, cyber: 2 }[ART] ?? 1;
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
    ttt: um(`<g transform="translate(38 8) scale(.41)">${SP.brett([1, 2, 0, 0, 2, 1, 1, 0, 2], -1, []).replace(SP.defs, '')}</g>`),
    vier: um(`<g transform="translate(26 4) scale(.211)">${SP.brett([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 2, 1, 1, 2, 0, 0, 1, 1, 2, 1, 1, 2, 0], -1, []).replace(SP.defs, '')}</g>`),
    flipper: um(bahn(100, 52, 40, F.gelb) + bahn(100, 52, 64, F.rosa) + SP.welt(48, 40, 15) + SP.auge(100, 50, 22) + `<path d="M62 106L92 124" stroke="${mix(F5.gelb, -0.6)}" stroke-width="13" stroke-linecap="round"/><path d="M62 104L92 122M138 104L108 122" stroke="${F.gelb}" stroke-width="11" stroke-linecap="round"/><path d="M62 101L91 118M138 101L109 118" stroke="${mix(F5.gelb, 0.7)}" stroke-width="2.4" stroke-linecap="round"/>` + `<path d="M172 28Q160 60 137 80" stroke="${F.tuerkis}" stroke-width="7" stroke-opacity=".25" stroke-linecap="round"/><circle cx="134" cy="83" r="9" fill="${mix(F5.blau, -0.12)}"/><circle cx="134" cy="83" r="9" stroke="${mix(F5.flieder, -0.78)}" stroke-width="2"/><ellipse cx="131" cy="79.500" rx="3.400" ry="2.600" fill="#fff"/>` + g('M22 60V112M178 60V112', F.blau, 2.2)),
    jagd: um(SP.auge(100, 30, 22) + stein(46, 62, 17, 20) + stein(150, 74, 12, 80) + stein(76, 92, 8, 10) + g('M100 60V74M100 84V94', F.tuerkis, 2.4) + `<path d="M100 102L82 132L100 125Z" fill="${mix(F5.blau, 0.75)}"/><path d="M100 102L118 132L100 125Z" fill="${mix(F5.blau, -0.35)}"/><path d="M100 102L118 132L100 125L82 132Z" stroke="${F.tuerkis}" stroke-width="1.6" stroke-linejoin="round"/>` + g('M140 78l-10 -8M162 66l8 -8M156 88l5 9', F.gelb, 1.8)),
    ssp: um(`<g transform="translate(-2 30) scale(.68)">${SP.hand('schere', F.rosa).replace(SP.defs, '')}</g><g transform="translate(59 8) scale(.68)">${SP.hand('stein', F.flieder).replace(SP.defs, '')}</g><g transform="translate(120 30) scale(.68)">${SP.hand('papier', F.tuerkis).replace(SP.defs, '')}</g>`)
  };
}
// Szenen für die neuen Spiele
const WESEN = [['..#..#..', '...##...', '..####..', '.##..##.', '########', '#.####.#', '#.#..#.#', '..#..#..'], ['.#....#.', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#'], ['..####..', '.######.', '########', '#..##..#', '########', '..#..#..', '.#.##.#.', '#.#..#.#']];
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
    tetris: um((() => { const q = (x, y, f) => `<rect x="${52 + x * 16}" y="${22 + y * 16}" width="15" height="15" rx="3" fill="${f}"/><rect x="${55 + x * 16}" y="${25 + y * 16}" width="9" height="9" rx="1.5" fill="${mix(f, -.45)}"/>`; return [[1, 0, F.flieder], [0, 1, F.flieder], [1, 1, F.flieder], [2, 1, F.flieder], [0, 4, F.rosa], [0, 5, F.rosa], [0, 6, F.rosa], [1, 6, F.rosa], [2, 6, F.tuerkis], [3, 6, F.tuerkis], [2, 5, F.tuerkis], [3, 5, F.tuerkis], [4, 6, F.gelb], [5, 6, F.gelb], [5, 5, F.gelb], [5, 4, F.gelb]].map((x) => q(...x)).join('') + [[4, 0], [3, 0], [5, 0]].map(([x]) => '').join(''); })() + `<path d="M50 20V136H150V20" stroke="${F.blau}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`),
    mond: um(`<path d="M20 34H76V52M180 34H124V52M20 108H76V92M180 108H124V92" stroke="${F.blau}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 34H76V52M180 34H124V52M20 108H76V92M180 108H124V92" stroke="${mix(F5.blau, -.85)}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 71L68 60A20 20 0 1 0 68 82Z" fill="${F.gelb}"/><path d="M84 71v.1M100 71v.1M116 71v.1" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M134 88V68a16 16 0 0 1 32 0V88l-5 -5l-5.500 5l-5.500 -5l-5.500 5l-5.500 -5Z" fill="${F.rosa}"/><circle cx="150" cy="68" r="8" fill="#fff"/><circle cx="147" cy="69" r="4.500" fill="${mix(F5.rosa, -.6)}"/>`),
    invasion: um([[0, F.rosa, 0], [1, F.flieder, 1], [2, F.tuerkis, 2]].map(([r, f, m]) => [0, 1, 2, 3].map((s) => WESEN[m].map((z, y) => [...z].map((p, x) => p === '#' ? `<rect x="${48 + s * 28 + x * 2.3}" y="${18 + r * 25 + y * 2.3}" width="2.4" height="2.4" fill="${f}"/>` : '').join('')).join('')).join('')).join('') + g('M100 98v10', F.gelb, 2.6) + `<path d="M82 130L85 121L96 117L97 110H103L104 117L115 121L118 130Z" fill="${F.blau}"/>`),
    pong: um(`<path d="M24 71H176" stroke="${F.flieder}" stroke-width="1.500" stroke-dasharray="5 6" opacity=".6"/><circle cx="100" cy="71" r="20" stroke="${F.flieder}" stroke-width="1.500" opacity=".6"/>` + SP.auge(122, 14, 10) + g('M98 31H146', F.rosa, 7) + g('M52 122H104', F.tuerkis, 7) + `<path d="M84 104L112 56" stroke="${F.blau}" stroke-width="5" stroke-linecap="round" opacity=".4"/>` + kugel(114, 52, 8, F.blau)),
    strasse: um(`<rect y="26" width="200" height="26" fill="${mix(F5.blau, -.8)}"/><rect x="14" y="29" width="70" height="20" rx="10" fill="${mix(F5.blau, -.35)}" stroke="${F.tuerkis}"/><rect x="112" y="29" width="62" height="20" rx="10" fill="${mix(F5.blau, -.35)}" stroke="${F.tuerkis}"/><path d="M0 82H200" stroke="#fff" stroke-width="1.500" stroke-dasharray="9 9" opacity=".35"/><rect x="24" y="60" width="34" height="17" rx="7" fill="${F.rosa}"/><rect x="138" y="60" width="34" height="17" rx="7" fill="${F.gelb}"/><rect x="60" y="88" width="46" height="17" rx="7" fill="${F.flieder}"/>` + g('M92 122L84 130M108 122L116 130M92 114L85 108M108 114L115 108', F.tuerkis, 4) + `<ellipse cx="100" cy="118" rx="10" ry="12" fill="${F.tuerkis}"/><circle cx="95" cy="109" r="4" fill="#fff"/><circle cx="105" cy="109" r="4" fill="#fff"/><circle cx="95" cy="108" r="2"/><circle cx="105" cy="108" r="2"/>`),
    zwei: um([[0, 0, 2, mix(F5.blau, -.35)], [1, 0, 0, F.tuerkis], [0, 1, 4, F.flieder], [1, 1, 8, F.gelb]].map(([x, y, n, f]) => `<rect x="${47 + x * 55}" y="${17 + y * 55}" width="50" height="50" rx="11" fill="${f}"/><text x="${72 + x * 55}" y="${51 + y * 55}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="600" font-size="26" fill="${x + y ? '#0A0A12' : '#fff'}">${[[2, 0], [4, 8]][x][y] || 0}</text>`).join('').replace(/>0<\/text>/, '>4</text>')),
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
// Welcher Abschnitt oder welche Frage gerade zu sehen ist. So zählt ein doppelter Tipp nicht schon für die nächste
const schrittNr = () => ['abenteuer', 'wer'].includes(art) && d && d.spiel && d.spiel.v ? d.spiel.v.nr : undefined;
let schrittDa = { k: '', t: 0 };
const schrittMerken = () => { const g = d && d.spiel, k = g && g.v ? [g.id, g.v.nr, g.v.phase, !!g.denkt, !!g.v.liest].join() : ''; if (k !== schrittDa.k) schrittDa = { k, t: performance.now() }; };
const zuFrueh = () => ['wahl', 'sie'].includes(d.spiel.v && d.spiel.v.phase) && ['abenteuer', 'wer'].includes(art) && performance.now() - schrittDa.t < 600;
async function tun(was) { try { d = await api(was); zeigen(); return true; } catch (e) { hinweis(e.message); return false; } }

const KARTE = Object.assign(karten(), karten2()), GRUPPEN = [['Rätsel', 'sudoku kreuz rechnen suche zahlen'], ['Mit Artemis reden', 'wer luege abenteuer'], ['Malen, raten, suchen', 'malen foto'], ['Musik', 'lied takt'], ['Klassiker', 'tetris mond invasion pong strasse zwei'], ['Geschick', 'flipper jagd bloecke schlange'], ['Brett und Kopf', 'schiffe memory vier ttt folge ssp'], ['Für die ganze Runde', 'malenalle']];
ein($('#liste')).html = GRUPPEN.map(([g, l]) => `<h2>${g}</h2>${g === 'Brett und Kopf' ? '<div class="wahl gruppenwahl" role="group" aria-label="Gegen wen?"><button data-paar="">Gegen Artemis</button><button data-paar="1">Zu zweit</button></div><p class="leise">Zu zweit an einem iPhone gehen Memory, Vier gewinnt und Tic-Tac-Toe.</p>' : ''}<div class="gruppe">${l.split(' ').map((k, i, a) => { const [, n, t] = SPIELE.find((x) => x[0] === k); return `<button class="karte${a.length % 2 && !i ? ' breit' : ''}" data-spiel="${k}">${KARTE[k]}<span>${n}<small>${t}</small></span></button>`; }).join('')}</div>`).join('');

function uebersicht() {
  const n = d.sie + d.ihr + d.remis, s = d.schmollt; $('#laune').hidden = false; augeStimmung();
  $('#launeTitel').textContent = s ? 'Artemis schmollt' : d.serie === 2 ? 'Artemis will Revanche' : d.lust ? `Artemis hat Lust auf ${d.lust}` : 'Artemis hat Lust zu spielen';
  $('#launeText').textContent = (n ? `Artemis ${d.sie}, du ${d.ihr}${d.remis ? `, unentschieden ${d.remis}` : ''}` : 'Noch kein Spiel gespielt') + (s ? `. ${d.serie}-mal in Folge verloren` : '');
  $('#trost').hidden = !s; $('#launeAn').checked = d.laune; $('#stimmeAn').checked = d.stimme; $('#nameJetzt').textContent = zuZweit ? `${ichName || 'Eins'} und ${zweiName || 'Zwei'}` : ichName || 'Noch keiner'; $('#nameAuf').textContent = ichName ? 'Ändern' : 'Eingeben'; W.querySelectorAll('[data-paar]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.paar === zuZweit));
  W.querySelectorAll('[data-stufe]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.stufe === d.stufe)); W.querySelectorAll('[data-tstufe]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tstufe === d.taktStufe)); const was = $('#tsWas'), satz = TAKT_STUFEN.find((x) => x[0] === d.taktStufe)[2]; if (was && was.textContent !== satz) was.textContent = satz; liederListe();
}

// ----- Klänge für Brett-, Karten- und Ratespiele: vergleicht den alten mit dem neuen Stand -----
const folgeTon = (l, s, f, laut) => l.forEach((hz, i) => setTimeout(() => pling(hz, s || .16, f || 'triangle', laut || .1), i * 95));
let klangAlt = null;
function klaenge(b) {
  const a = klangAlt; klangAlt = b ? JSON.parse(JSON.stringify({ id: b.id, art: b.art, feld: b.feld, zug: b.zug, letzte: b.letzte, fertig: b.fertig && b.fertig.wer, v: b.v && { auf: b.v.auf, wem: b.v.wem, letzter: b.v.letzter, wrack: [(b.v.sieWrack || []).length, (b.v.ichWrack || []).length], meine: b.v.meine, deine: b.v.deine, stand: b.v.stand, nr: b.v.nr, phase: b.v.phase, n: (b.v.verlauf || []).length } })) : null; if (!a || !b || a.id !== b.id || !ton) return; const v = b.v || {}, w = a.v || {};
  if (b.fertig && !a.fertig) { const r = b.fertig.wer; if (r === 'ihr' || r === 'zusammen') folgeTon([523, 659, 784, 1047], .3, 'triangle', .13); else if (r === 'sie') folgeTon([440, 370, 294], .32, 'triangle', .11); else if (r === 'remis') folgeTon([440, 440], .2); return; }
  if (b.feld && a.feld && b.feld.join() !== a.feld.join()) { const n = b.feld.findIndex((x, i) => x !== a.feld[i]), sie = b.feld[n] === 2; if (b.art === 'vier') { pling(sie ? 620 : 760, .3, 'sine', .1); setTimeout(() => pling(150, .12, 'triangle', .2), 330); } else pling(sie ? 330 : 494, .14, 'triangle', .14); return; }
  if (b.art === 'ssp' && b.letzte && JSON.stringify(b.letzte) !== JSON.stringify(a.letzte)) { const r = b.letzte.wer; folgeTon([300, 300], .07, 'square', .04); setTimeout(() => folgeTon(r === 'ihr' ? [660, 990] : r === 'sie' ? [330, 220] : [440], .16), 260); return; }
  if (b.art === 'memory' && w.auf) { const p = v.wem.filter(Boolean).length > w.wem.filter(Boolean).length; if (p) { pling(700, .07, 'triangle', .08); setTimeout(() => folgeTon([784, 1175], .2), 120); } else if (v.auf.length > w.auf.length) pling(700, .07, 'triangle', .08); else if (v.auf.length < w.auf.length) pling(230, .12, 'triangle', .08); return; }
  if (b.art === 'schiffe' && v.letzter && JSON.stringify(v.letzter) !== JSON.stringify(w.letzter)) { const sie = v.letzter.wer, tr = (sie ? v.deine : v.meine)[v.letzter.i] === 2, weg = (v[sie ? 'ichWrack' : 'sieWrack'] || []).length > w.wrack[sie ? 1 : 0]; pling(900, .22, 'sine', .06); setTimeout(() => { if (!tr) return pling(420, .18, 'sine', .13); pling(120, .4, 'sawtooth', .13); pling(75, .6, 'triangle', .28); if (weg) setTimeout(() => folgeTon(sie ? [392, 311, 233] : [523, 659, 880], .2), 330); }, 210); return; }
  if (b.art === 'foto' && v.stand && w.stand) { if (v.stand[0] > w.stand[0]) folgeTon([660, 990], .2); else if (v.stand[1] > w.stand[1]) folgeTon([330, 247], .2); return; }
  if (b.art === 'lied' && v.phase === 'loesung' && w.phase === 'spielt') { folgeTon(v.stand[0] > w.stand[0] ? [660, 990] : [294, 220], .2); return; }
  if (['malen', 'malenalle'].includes(b.art) && v.phase === 'pause' && w.phase !== 'pause') { folgeTon([587, 784], .2); return; }
  if (['wer', 'luege', 'abenteuer'].includes(b.art) && ((v.verlauf || []).length !== w.n || v.phase !== w.phase || v.nr !== w.nr)) pling(620, .12, 'sine', .07);
}
// Schon gespielte Lieder mit den besten Sternen für das gewählte Instrument und die Schwierigkeit
const sternReihe = (n, voll) => `<span class="sterne${voll ? ' voll' : ''}" role="img" aria-label="${n} von 5 Sternen">${[0, 1, 2, 3, 4].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'an' : ''}" aria-hidden="true"><path d="M12 2.2l2.9 6.3 6.9.8-5.100 4.700 1.400 6.800L12 17.400 5.900 20.800l1.400-6.800L2.200 9.300l6.900-.8z"/></svg>`).join('')}</span>`;
function liederListe() {
  const e = $('#altLieder'), l = d && d.spiel && d.spiel.v && d.spiel.v.gespielt; if (!e) return;
  // Nur bei echten Änderungen neu bauen, sonst springt die Seite beim Scrollen
  const neu = !l || !l.length ? '' : '<h3>Zuletzt gespielt</h3>' + l.map((x, i) => { const s = x.s[taktInstr + '.' + d.taktStufe]; return `<button data-altlied="${i}"><span><b>${esc(x.t)}</b><small>${esc(x.a)}</small></span>${s ? `<span class="best">${sternReihe(s[0], s[1] >= 100)}<small>${s[1]} %</small></span>` : ''}</button>`; }).join('');
  if (e.stand !== neu) { e.stand = neu; ein(e).html = neu; }
}
const punkteText = (t) => String(t || '').replace(/\b\d{4,}\b/g, (n) => zahl(n));
function zeigen() {
  schrittMerken();
  klaenge(d.spiel); if (d.spiel && klangAlt && !$('#hinweis').hidden && zeigen.p !== (d.spiel.v && d.spiel.v.phase) + d.spiel.id) $('#hinweis').hidden = true; zeigen.p = d.spiel && (d.spiel.v && d.spiel.v.phase) + d.spiel.id;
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
  if (g.fertig && zu) {
    $('#endeRekord').hidden = true; const nm = g.art === 'takt' && g.wirt && nochDa(g), w = g.art === 'takt' && fl && fl.id === g.id && fl.w.treffer + fl.w.weg ? fl.w : null, N = w && taktNote(w); $('#nochmal').textContent = nm ? 'Lied noch mal' : 'Noch einmal'; $('#anderes').hidden = !nm;
    $('#endeSterne').hidden = !N; if (N) ein($('#endeSterne')).html = sternReihe(N.sterne, N.voll) + `<div class="werte"><span><b>${Math.floor(N.q * 100)} %</b>getroffen</span><span><b>${Math.round(N.perfekt * 100)} %</b>davon perfekt</span><span><b>${zahl(w.beste)}</b>längste Folge</span></div>`;
    e.querySelector('h2').textContent = N && !g.viele && w.durch ? 'Von der Bühne gepfiffen' : N && !g.viele && N.voll ? 'Fehlerfrei!' : g.fertig.titel || { sie: 'Artemis gewinnt', ihr: 'Du gewinnst', remis: 'Unentschieden', nichts: 'Zählt nicht', zusammen: 'Geschafft' }[g.fertig.wer]; $('#nochmal').focus({ preventScroll: true }); }
  if (g.fertig) { e.querySelector('p').textContent = g.art === 'abenteuer' ? 'Wohin geht es beim nächsten Mal?' : punkteText(g.satz || g.fertig.was); const r = $('#endeRekord'), p = fl && AKTION[g.art] && fl.id === g.id ? fl.w.punkte : 0; if (p) { r.hidden = false; r.textContent = p > (g.rekord || 0) ? `Neuer Rekord: ${zahl(p)}` : `Dein Rekord: ${zahl(g.rekord)}`; r.classList.toggle('neu', p > (g.rekord || 0)); } else if (!g.fertig || !AKTION[g.art]) r.hidden = true; }
}
function aufbauen(g) {
  $('#hinweis').hidden = true; if (W.activeElement) W.activeElement.blur();
  $('#titel').textContent = SPIELE.find((x) => x[0] === g.art)[1]; $('#stifte').hidden = true; $('#ende').hidden = true;
  ein($('#auftrag')).html = ''; if (MALT[g.art]) ein($('#platz')).html = '';
  if (fl && fl.stopp) fl.stopp(); liedStopp(); fl = null; tonKnopf(); padBauen(); if (MALT[g.art] && g.malt && g.v.phase !== 'modus') malen(); if (AKTION[g.art] && g.art !== 'takt') aktion(g);
}
// Nur neu zeichnen, wenn sich etwas geändert hat, sonst gingen Berührungen verloren
function feld(g) {
  if (MALT[g.art]) {
    malFeld(g); return;
  }
  if (g.art === 'takt') {
    const v = g.v; if (g.fertig && !fl) { ein($('#platz')).html = ''; return; } if (v.phase === 'spielt') { if (!fl || fl.id !== g.id) { if (!g.fertig) { try { tonAuf(); } catch (e) {} aktion(g); } } return; }
    const neu = v.phase + g.id + (v.phase === 'modus' ? d.taktGanz : ''); if (v.phase === 'laden' && neu === bild && $('#taktTeil')) { $('#taktTeil').textContent = 'lädt'; $('#taktWas').textContent = v.schritt; } if (neu === bild) return; bild = neu;
    ein($('#platz')).html = v.phase === 'laden' ? `<div class="spalte"><div class="platte an"><i></i><i></i><i></i><span id="taktTeil">lädt</span></div><p class="mitte" id="taktWas">${esc(v.schritt || '')}</p></div>` : `<div class="spalte"><div class="wahl" role="group" aria-label="Welches Instrument?">${[['gitarre', 'Gitarre'], ['bass', 'Bass'], ['schlagzeug', 'Schlagzeug']].map(([k, n]) => `<button data-instr="${k}" aria-pressed="${taktInstr === k}">${n}</button>`).join('')}</div><div class="wahl" role="group" aria-label="Wie schwer?">${TAKT_STUFEN.map(([k, n]) => `<button data-tstufe="${k}" aria-pressed="${d.taktStufe === k}">${n}</button>`).join('')}</div><p class="leise mitte" id="tsWas">${TAKT_STUFEN.find((x) => x[0] === d.taktStufe)[2]}</p><div class="wahl" role="group" aria-label="Welche Musik?"><button data-tganz="1" aria-pressed="${d.taktGanz}">Ganze Lieder</button><button data-tganz="0" aria-pressed="${!d.taktGanz}">Bekannte Bands</button></div><p class="leise mitte">${d.taktGanz ? 'Ganze Lieder von freien Künstlern' : 'Berühmte Lieder, aber nur etwa 30 Sekunden'}</p><form data-form="wunsch"><input id="fWunsch" maxlength="80" autocomplete="off" enterkeyhint="go" placeholder="Lied oder Band" aria-label="Eigener Liedwunsch"><button class="knopf voll">Spielen</button></form><div id="altLieder"></div><div class="richtungen">${(v.richtungen || []).map(([k, n], i) => `<button data-zug="${k}" style="--f:${Object.values(F5)[i % 5]}">${esc(n)}</button>`).join('')}</div></div>`; liederListe(); return;
  }
  if (AKTION[g.art]) return;
  if (g.art === 'raten') { if (!$('#malNr')) ein($('#auftrag')).html = '<div id="malNr" class="leise"></div><div id="malBild"></div>'; $('#malNr').textContent = `Bild ${g.v.runde} von ${g.v.max}`; if (g.fertig || g.v.phase === 'pause') W.querySelectorAll('#malBild path').forEach((p) => p.getAnimations().forEach((a) => a.finish())); }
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
  gesehen = tinte; api({ action: 'raten', bild: malFoto() }).catch(() => { gesehen = 0; });
}, 3000);

const malFoto = () => { const k = document.createElement('canvas'); k.width = k.height = 448; k.getContext('2d').drawImage(cv, 0, 0, 448, 448); return k.toDataURL('image/jpeg', .8); };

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
  ein($('#auftrag')).html = v.phase === 'modus' ? '' : pause ? (g.viele ? '' : punkte2(v, alle ? 'Menschen' : 'Du', 'Artemis')) : g.malt ? `Bild ${v.runde} von ${v.max}. Male, ohne es zu sagen:<b>${esc(g.wort)}</b>` : `Bild ${v.runde} von ${v.max}. Schau zu<b>${esc(v.malt)} malt</b>`;
  let k = $('#mensch'); if (!k) { k = document.createElement('button'); k.id = 'mensch'; k.className = 'knopf voll'; $('#stifte').after(k); }
  k.dataset.zug = pause ? 'weiter' : 'mensch'; k.textContent = pause ? (!alle ? 'Weiter' : 'Nächstes Bild, iPhone weitergeben') : 'Ein Mensch hat es gerufen'; k.hidden = !!g.fertig || !(pause ? v.ichNaechster : alle && malt && g.malt);
  if (g.malt && v.phase !== 'modus') return;
  const neu = [v.phase, v.runde, g.id, g.wirt, !!g.fertig].join(), p = $('#platz');
  if (neu !== bild) { bild = neu; ein(p).html = v.phase === 'modus' ? waehlen(v) : malt && !g.fertig ? `<div class="spalte tippfeld">${tippForm()}<ul class="tipps"></ul></div>` : pause ? warten(!v.naechster && !alle ? 'Als Nächstes malt Artemis.' : v.ichNaechster ? 'Du malst als Nächstes.' : `${v.naechster} malt als Nächstes.`) : ''; }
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
  raten: (g, v) => v.phase === 'pause' ? `<div class="spalte">${g.viele ? '' : punkte2(v, 'Du', 'Artemis')}${v.ichNaechster ? kn('weiter', 'Jetzt male ich', 'voll gross') : warten(`${v.naechster} malt als Nächstes.`)}</div>` : v.phase === 'denken' ? '<div class="platte an"><i></i><i></i><i></i><span></span></div>'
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
  abenteuer: (g, v) => v.phase === 'modus' ? `<div class="spalte"><form data-form="frei"><input id="fFrei" maxlength="90" autocomplete="off" enterkeyhint="go" placeholder="Oder deine eigene Idee …" aria-label="Eigene Idee für ein Abenteuer"><button class="knopf voll">Los</button></form><div class="gross2 orte">${ORTE.map(([k, n, b]) => `<button data-zug="${k}"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${ORT[b]}</svg>${n}</button>`).join('')}</div></div>`
    : `<div class="spalte buch">${schritte(v.nr, v.max)}<div class="bildchen" id="bildchen"></div><p class="geschichte">${esc(v.text)}</p>${g.denkt && v.gewaehlt ? (v.wahl.includes(v.gewaehlt) ? '' : `<div class="satzkarte gewaehlt"><span>${esc(v.gewaehlt)}</span></div>`) : ''}${v.wahl.map((t, i) => `<button class="satzkarte${(g.denkt ? v.gewaehlt : v.meine) === t ? ' gewaehlt' : g.denkt || v.liest ? ' ruht' : ''}" data-zug="${i}"${g.denkt || v.liest ? ' disabled' : ''}><b>${i + 1}</b><span>${esc(t)}</span>${v.stimmen && v.stimmen[i] ? `<em>${v.stimmen[i]} ${v.stimmen[i] === 1 ? 'Stimme' : 'Stimmen'}</em>` : ''}</button>`).join('')}${v.stimmen && v.gestimmt ? `<p class="leise mitte">Gewählt: ${v.gestimmt} von ${v.von}. Die Mehrheit entscheidet.</p>` : ''}${g.denkt || !v.wahl.length ? '' : v.liest ? kn('ruhe', 'Vorlesen überspringen') : `<form data-form="frei"><input id="fFrei" maxlength="120" autocomplete="off" enterkeyhint="send" placeholder="Oder etwas anderes …" aria-label="Eigene Idee"><button class="knopf">Los</button></form>`}</div>`,
  lied: (g, v) => `<div class="spalte">${punkte2(v, 'Du', 'Artemis')}${schritte(v.runde, v.max)}<div class="platte${v.phase === 'spielt' ? ' an' : ''}"><i></i><i></i><i></i><span id="liedRest">${v.phase === 'laden' || v.phase === 'bereit' ? 'lädt' : v.phase === 'spielt' ? v.rest : ''}</span></div>${v.wahl.map((x, i) => { const r = v.richtig, ich = v.ich && v.ich.n === i, sie = v.sie && v.sie.n === i; return `<button class="satzkarte${r === i ? ' wahr' : r !== undefined && ich ? ' luege' : ''}${ich ? ' gewaehlt' : ''}" data-zug="${i}"${v.phase !== 'spielt' || v.ich ? ' disabled' : ''}><span>${esc(x.t)}<small>${esc(x.a)}${sie ? '. Artemis’ Tipp' : ''}</small></span>${r !== undefined && ich ? `<em>+${v.ich.p}</em>` : r !== undefined && sie && v.sie.p ? `<em>+${v.sie.p}</em>` : ''}</button>`; }).join('')}<p class="leise mitte">${v.phase === 'spielt' ? (v.sie ? 'Artemis hat schon geantwortet.' : 'Artemis hört noch zu.') : '&nbsp;'}</p></div>`,
  foto: (g, v) => `<div class="spalte">${punkte2(v, 'Gefunden', 'Verpasst')}<div class="aufgabe"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true">${SP.defs}<circle cx="60" cy="60" r="54" stroke="${F5.tuerkis}" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".7"/>${SP.glut('M34 48V34H48M72 34H86V48M86 72V86H72M48 86H34V72', F5.blau, 3)}${SP.auge(60, 60, 15)}</svg><p>Finde<b>${esc(v.aufgabe)}</b></p></div>${v.phase === 'suchen' && !g.fertig ? `<label class="knopf voll gross${g.denkt ? ' aus' : ''}">${g.denkt ? 'Artemis schaut …' : 'Foto machen'}<input type="file" accept="image/*" capture="environment" id="fFoto"${g.denkt ? ' disabled' : ''}></label>${kn('weiter', 'Finde ich nicht', 'leiser')}<p class="leise mitte">Das Foto geht zur Prüfung an deine KI und wird nicht gespeichert.</p>` : ''}</div>`,
  memory: (g, v) => `<div class="spalte memo">${g.paar ? punkte2(g.paar, esc(g.paar.n[0]), esc(g.paar.n[1])) : punkte2(v, 'Du', esc(g.gegner))}<div class="karten4">${v.karten.map((k, i) => `<button class="${k >= 0 ? 'offen' : ''}${v.wem[i] ? ' weg' + v.wem[i] : ''}${v.auf[v.auf.length - 1] === i ? ' sp-neu' : ''}" data-zug="${i}"${k >= 0 || v.dran !== 1 || v.auf.length > 1 ? ' disabled' : ''} aria-label="Karte ${i + 1}${k >= 0 ? ', offen' : ''}">${k >= 0 ? (svgs && svgs[k]) || '' : `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><use href="#mRueck"/></svg>`}</button>`).join('')}</div><svg width="0" height="0" style="position:absolute" aria-hidden="true">${SP.defs}<defs><g id="mRueck" fill="none">${SP.rueck()}</g></defs></svg></div>`,
  schiffe: (g, v) => v.phase === 'aufstellen' ? `<div class="spalte"><svg class="meer" viewBox="0 0 320 320" fill="none" id="flotte" aria-label="Deine Flotte">${SP.meer(Array(64).fill(0), v.flotte, [], -1, F5.tuerkis)}</svg>${v.bereit ? '' : '<p class="leise mitte">Schiff ziehen verschiebt es, antippen dreht es.</p>'}${v.bereit ? warten(`Warten auf ${g.gegner} …`) : `<div class="paar">${kn('neu', 'Neu verteilen')}${kn('los', 'Los geht’s', 'voll')}</div>`}</div>`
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
  lupe: r(F.gelb) + g('M54 32a20 20 0 1 0 .1 0M69 67L88 88', F.gelb, 3) + g('M46 50q8 -9 16 0', F.rosa, 2.2), auge: r(F.flieder) + SP.auge(60, 60, 28),
  schiff: r(F.gelb) + g('M30 72H90L80 90H40ZM60 70V28M60 32C78 36 82 50 80 62H60M56 38C44 44 40 54 40 62H56', F.gelb, 2.4) + g('M28 98q8 -6 16 0t16 0t16 0t16 0', F.blau, 2.2),
  taucher: r(F.tuerkis) + g('M26 60C36 44 62 42 76 60C62 78 36 76 26 60ZM76 60L92 48V72Z', F.tuerkis, 2.4) + g('M40 56v.1', F.gelb, 5) + g('M82 36a4 4 0 1 0 .1 0M72 26a3 3 0 1 0 .1 0M34 96C30 88 38 86 34 78M46 98C42 90 50 88 46 82', F.blau, 2),
  drache: r(F.rosa) + g('M30 88V52L38 58V46H48V58L60 34L72 58V46H82V58L90 52V88Z', F.flieder, 2.4) + g('M52 88V74Q60 64 68 74V88', F.gelb, 2.4) + g('M34 32Q44 22 52 30Q60 20 70 28Q80 22 88 32', F.rosa, 2.6),
  uhr: r(F.flieder) + g('M60 28a32 32 0 1 0 .1 0M60 40V60L74 70', F.flieder, 2.6) + g('M60 18a42 42 0 0 1 40 30M100 48l-8 -4M100 48l5 -8', F.gelb, 2.4),
  pyramide: r(F.gelb) + g('M22 86L58 34L98 86ZM58 34L70 86', F.gelb, 2.4) + g('M86 26a8 8 0 1 0 .1 0', F.rosa, 2.4) + g('M34 70H64M42 58H62', F.gelb, 1.4),
  tempel: r(F.tuerkis) + g('M32 88H88M38 88V76H82V88M44 76V64H76V76M50 64V52H70V64M54 88V80H66V88', F.gelb, 2.3) + g('M28 60C24 44 34 34 44 34C36 40 36 50 32 60M92 60C96 44 86 34 76 34C84 40 84 50 88 60', F.tuerkis, 2.4),
  geist: r(F.blau) + g('M40 90V54C40 26 80 26 80 54V90L72 82L66 90L60 82L54 90L48 82Z', F.blau, 2.5) + g('M52 52v.1M68 52v.1', F.gelb, 6) + g('M56 66q4 5 8 0', F.rosa, 2.4),
  drachenboot: r(F.blau) + g('M26 66Q60 92 94 66L98 46Q90 44 90 54M26 66L22 48Q32 46 30 56M60 78V30M42 36H78L74 60H46Z', F.gelb, 2.3) + g('M52 36V60M60 36V60M68 36V60', F.rosa, 1.8) + g('M30 96q8 -6 15 0t15 0t15 0t15 0', F.tuerkis, 2.2),
  stadt: r(F.rosa) + g('M26 90V56H42V90M42 90V34H58V90M58 90V48H76V90M76 90V62H94V90M22 90H98', F.rosa, 2.3) + g('M48 44h4M48 54h4M48 64h4M64 58h6M64 68h6M32 66h4M82 72h6', F.tuerkis, 2.4) + g('M66 40V28M50 34V24', F.gelb, 2),
  dino: r(F.tuerkis) + g('M24 78C34 76 36 60 46 54C54 48 62 50 66 42C68 32 74 28 84 30C94 32 96 42 88 44L76 46C78 58 76 70 68 76V90H60V78H48V90H40V76C34 80 28 80 24 78Z', F.tuerkis, 2.3) + g('M82 36v.1', F.gelb, 4.5),
  eis: r(F.blau) + g('M60 26V94M30 43L90 77M90 43L30 77M60 38l-8 -8M60 38l8 -8M60 82l-8 8M60 82l8 8M41 49l-11 2M41 49l-3 -11M79 71l11 -2M79 71l3 11M79 49l11 2M79 49l3 -11M41 71l-11 -2M41 71l-3 11', F.blau, 2.3),
  zelt: r(F.rosa) + g('M60 34L28 58L34 90H86L92 58ZM60 34V22L70 26L60 30M60 34L50 90M60 34L70 90', F.rosa, 2.4) + g('M28 58q8 8 16 0t16 0t16 0t16 0', F.gelb, 2.2),
  kaktus: r(F.gelb) + g('M54 92V40Q54 30 60 30Q66 30 66 40V92M54 70H46Q40 70 40 62V54M66 62H74Q80 62 80 54V46', F.tuerkis, 2.6) + g('M28 92H92', F.gelb, 2.4) + g('M88 28a8 8 0 1 0 .1 0', F.rosa, 2.3),
  zug: r(F.flieder) + g('M38 32H82Q88 32 88 40V72Q88 80 80 80H40Q32 80 32 72V40Q32 32 38 32ZM40 42H56V56H40ZM64 42H80V56H64ZM46 80L38 94M74 80L82 94', F.flieder, 2.4) + g('M44 68v.1M76 68v.1', F.gelb, 6),
  blume: r(F.rosa) + g('M60 94V60M60 80Q46 80 44 68Q58 66 60 80M60 76Q74 76 76 64Q62 62 60 76', F.tuerkis, 2.4) + g('M60 46m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', F.gelb, 2.4) + g('M60 38Q50 24 60 22Q70 24 60 38M68 44Q82 34 84 44Q84 54 68 48M52 44Q38 34 36 44Q36 54 52 48M55 53Q46 66 54 68Q62 66 60 54M65 53Q74 66 66 68', F.rosa, 2.2),
  roboter: r(F.tuerkis) + g('M38 44H82V74H38ZM60 44V32M46 74V88H74V74M30 54V66M90 54V66', F.tuerkis, 2.5) + g('M50 56v.1M70 56v.1M60 28v.1', F.gelb, 6.5) + g('M52 66H68', F.rosa, 2.6),
  held: r(F.gelb) + g('M60 26L88 38V60C88 78 74 88 60 96C46 88 32 78 32 60V38Z', F.blau, 2.5) + g('M66 40L50 62H60L54 80L72 56H61Z', F.gelb, 2.4),
  schluck: r(F.flieder) + g('M50 28H70M54 28V48L36 80Q32 92 44 92H76Q88 92 84 80L66 48V28', F.flieder, 2.5) + g('M42 74H78', F.tuerkis, 2.4) + g('M54 82v.1M66 80v.1M60 66v.1M64 20v.1', F.gelb, 5) }; })();
const ORTE = [['weltraum', 'Raumschiff', 'rakete'], ['wald', 'Zauberwald', 'baum'], ['krimi', 'Alte Villa', 'lupe'], ['traum', 'Artemis’ Traum', 'auge'], ['piraten', 'Pirateninsel', 'schiff'], ['tiefsee', 'Stadt im Meer', 'taucher'], ['drachen', 'Drachenburg', 'drache'], ['zeit', 'Zeitreise', 'uhr'], ['pyramide', 'Pyramide', 'pyramide'], ['dschungel', 'Dschungeltempel', 'tempel'], ['geister', 'Spukschloss', 'geist'], ['wikinger', 'Nordmeer', 'drachenboot'], ['neon', 'Neonstadt', 'stadt'], ['dino', 'Urzeit', 'dino'], ['eis', 'Eisstation', 'eis'], ['zirkus', 'Nachtzirkus', 'zelt'], ['western', 'Goldgräberstadt', 'kaktus'], ['nachtzug', 'Nachtzug', 'zug'], ['winzig', 'Winzig im Garten', 'blume'], ['roboter', 'Roboterfabrik', 'roboter'], ['helden', 'Heldenschule', 'held'], ['labor', 'Hexenküche', 'schluck']];
// Lied erraten: Erst wenn der Ausschnitt wirklich zu hören ist, läuft die Zeit
let liedTon = null, liedNr = '';
function liedStopp() { if (liedTon) { const l = liedTon; liedTon = null; try { l.laut.gain.setTargetAtTime(0, klang.currentTime, .12); l.q.stop(klang.currentTime + .6); } catch (e) {} } }
async function liedSpiel(g) {
  tonKnopf();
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
// Eigene Flotte mit dem Finger stellen: ziehen verschiebt, antippen dreht
let schiff = null;
const schiffPasst = (f, k, n, q) => { const l = f[k].length, x = n % 8, y = n >> 3; if (n < 0 || n > 63 || (q ? x + l > 8 : y + l > 8)) return null; const s = Array.from({ length: l }, (_, i) => n + i * (q ? 1 : 8)), zu = f.filter((_, i) => i !== k).flat(); return s.some((a) => zu.some((b) => Math.abs(a % 8 - b % 8) < 2 && Math.abs((a >> 3) - (b >> 3)) < 2)) ? null : s; };
$('#platz').addEventListener('pointerdown', (e) => {
  const m = e.target.closest && e.target.closest('#flotte'), v = d && d.spiel && d.spiel.v; if (!m || !v || v.bereit || v.phase !== 'aufstellen' || schiff) return; const r = m.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
  // Auch knapp daneben greifen
  let k = v.flotte.findIndex((s) => s.includes(y * 8 + x)); if (k < 0) k = v.flotte.findIndex((s) => s.some((c) => Math.abs(c % 8 - x) + Math.abs((c >> 3) - y) === 1)); if (k < 0) return;
  e.preventDefault(); const s = v.flotte[k]; schiff = { p: e.pointerId, k, q: s[1] - s[0] === 1, von: s, x, y, zog: false }; try { m.setPointerCapture(e.pointerId); } catch (x) {} pling(520, .05, 'triangle', .06);
});
const flotteNeu = (s) => { const v = d.spiel.v; v.flotte[schiff.k] = s; const m = $('#flotte'); if (m) ein(m).html = SP.meer(Array(64).fill(0), v.flotte, [], -1, F5.tuerkis); };
$('#platz').addEventListener('pointermove', (e) => {
  if (!schiff || e.pointerId !== schiff.p) return; const m = $('#flotte'), v = d.spiel && d.spiel.v; if (!m || !v) { schiff = null; return; } const r = m.getBoundingClientRect(), dx = Math.floor((e.clientX - r.left) / r.width * 8) - schiff.x, dy = Math.floor((e.clientY - r.top) / r.height * 8) - schiff.y, l = schiff.von.length; if (dx || dy) schiff.zog = true; if (!schiff.zog) return;
  const x = Math.max(0, Math.min(8 - (schiff.q ? l : 1), schiff.von[0] % 8 + dx)), y = Math.max(0, Math.min(8 - (schiff.q ? 1 : l), (schiff.von[0] >> 3) + dy)), s = schiffPasst(v.flotte, schiff.k, y * 8 + x, schiff.q); if (s && s[0] !== v.flotte[schiff.k][0]) { flotteNeu(s); pling(440, .04, 'triangle', .04); }
});
const schiffLos = (e) => {
  if (!schiff || e.pointerId !== schiff.p) return; const v = d.spiel && d.spiel.v; if (!v || !v.flotte) { schiff = null; return; }
  if (!schiff.zog && e.type === 'pointerup') { const l = schiff.von.length, n = schiff.von[0], X = n % 8, Y = n >> 3; let s = null; for (const o of [0, 1, -1, 2, -2, 3, -3]) for (const p of [0, 1, -1, 2, -2]) { if (s) break; const x = Math.max(0, Math.min(8 - (schiff.q ? 1 : l), X + (schiff.q ? o : p))), y = Math.max(0, Math.min(8 - (schiff.q ? l : 1), Y + (schiff.q ? p : o))); s = schiffPasst(v.flotte, schiff.k, y * 8 + x, !schiff.q); } if (s) { schiff.q = !schiff.q; flotteNeu(s); pling(700, .07, 'triangle', .08); } else { pling(170, .15, 'triangle', .1); hinweis('Hier ist zum Drehen zu wenig Platz.'); } }
  const k = schiff.k, s = v.flotte[k], gleich = s.join() === schiff.von.join(); schiff = null; if (!gleich) tun({ action: 'zug', id: d.spiel.id, zug: 'stelle', i: k, n: s[0], q: s[1] - s[0] === 1 });
};
$('#platz').addEventListener('pointerup', schiffLos); $('#platz').addEventListener('pointercancel', schiffLos);
function feld2(g) {
  if (schiff && g.art === 'schiffe' && g.v.phase === 'aufstellen') return;
  if (RAETSEL[g.art]) { if (R.zieh && !g.fertig) return; if (R.id !== g.id) R = { id: g.id, zahl: '' }; const n = SPIELE.find((x) => x[0] === g.art)[1] + (g.v.stufeName ? ', ' + g.v.stufeName : ''); if ($('#titel').textContent !== n) $('#titel').textContent = n; }
  const v = g.v, ruht = Object.assign({}, v, { rest: Array.isArray(v.rest) ? v.rest : 0, hoert: 0 }), neu = JSON.stringify([g.id, ruht, g.denkt, !!g.fertig, svgs && svgs.length, RAETSEL[g.art] ? R : 0]);
  $('#rede').classList.toggle('hoert', v.hoert);
  if (g.art === 'lied') liedSpiel(g);
  if (g.art === 'lied' && v.phase === 'spielt' && $('#liedRest')) $('#liedRest').textContent = v.rest;
  if (neu === bild) return; const alt = $('#platz .spalte') ? $('#platz .spalte').scrollTop : 0, kapitel = (v.nr || 0) + v.phase, gleich = feld2.k === g.id + kapitel; bild = neu; feld2.k = g.id + kapitel;
  ein($('#platz')).html = (v.grund && v.nochmal ? `<div class="spalte">${kn('nochmal', 'Noch einmal versuchen', 'voll')}</div>` : ANSICHT[g.art](g, v));
  const s = $('#platz .spalte'); if (s && gleich) s.scrollTop = alt;
  if (g.art === 'abenteuer' && v.bildNr) holeBilder(g.id + v.bildNr, () => { const b = $('#bildchen'); if (b && svgs) ein(b).html = svgs[0] || ''; });
  if (g.art === 'raten' && v.phase === 'malen') holeBilder(g.id + 'malt', () => { if (svgs && svgs[0] && $('#malBild')) zeichnet(svgs[0], g.fertig ? 0 : g.sek * .72); });
  if (g.art === 'memory') holeBilder(g.id, () => { bild = ''; if (d && d.spiel) feld2(d.spiel); });
  if (g.art === 'memory' && v.auf.length) { const i = v.auf[v.auf.length - 1]; blick((i % 4 - 1.5) / 1.5, -.7, 1.5); } if (g.art === 'schiffe' && v.letzter) blick((v.letzter.i % 8 - 3.5) / 3.5, -.7, 1.5);
}
// Artemis malt: erst nacheinander alle Linien, zuletzt die Flächen
function zeichnet(svg, sek) {
  ein($('#malBild')).html = `<div class="maltbild">${svg}</div>`; const alle = [...W.querySelectorAll('#malBild path')], linien = []; if (!sek) return;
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
  abenteuer: (g, v) => g.denkt ? 'Artemis denkt sich aus, wie es weitergeht …' : v.phase === 'modus' ? g.satz : v.liest ? 'Hör zu, gleich darfst du wählen.' : 'Was machst du?', lied: (g, v) => v.phase === 'laden' || v.phase === 'bereit' ? 'Artemis sucht ein Lied aus …' : v.phase === 'spielt' ? (v.ich ? 'Mal sehen, ob das stimmt.' : 'Welches Lied ist das?') : g.satz,
  foto: (g) => g.denkt ? `Artemis schaut sich ${g.viele ? 'ein' : 'dein'} Foto an …` : g.satz, memory: (g, v) => g.duell ? dranSatz(g, v) : g.satz || werDran(g, v.dran), schiffe: (g, v) => g.duell && v.phase === 'kampf' ? dranSatz(g, v) : g.satz,
  malenalle: (g, v) => malRede(g, v)
};
const malRede = (g, v) => v.phase !== 'malen' ? g.satz : g.fehler ? (g.grund || 'Die KI antwortet gerade nicht.') + (g.art === 'malen' ? ' Ich versuche es weiter.' : ' Ihr könnt weiterspielen.') : g.denkt ? 'Artemis schaut sich das Bild an …' : g.satz || 'Mal einfach los.';
$('#platz').addEventListener('submit', async (e) => {
  e.preventDefault(); if (warte) return; const a = e.target.dataset.form, z = { action: 'zug', zug: '', nr: schrittNr() };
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
const zahl = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), AKTION = { flipper: 1, jagd: 1, bloecke: 1, schlange: 1, takt: 1, folge: 1, tetris: 1, mond: 1, invasion: 1, pong: 1, strasse: 1, zwei: 1 }, MALT = { malen: 1, malenalle: 1 };
// Safari macht Spieltöne stumm, wenn das iPhone auf lautlos steht. Als „Wiedergabe“ angemeldet sind sie trotzdem zu hören.
// Ältere Geräte brauchen dafür einen leisen Klang, der nebenher läuft
let klang = null, stille = null;
function tonAuf(gleich) {
  if (!klang) klang = new (window.AudioContext || window.webkitAudioContext)();
  const musik = gleich === true || offen && (art === 'takt' || art === 'lied'); try { if (musik && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (klang.state !== 'running' && klang.resume) klang.resume().catch(() => {});
  if (!stille && musik && /iP(?:hone|ad|od)/.test(navigator.userAgent) && !navigator.audioSession) {
    const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = (o, x) => [...x].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    stille = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); stille.loop = true; stille.setAttribute('playsinline', '');
  }
  if (stille && stille.paused && musik) stille.play().catch(() => {});
}
// Schon der Tipp auf ein Musikspiel gibt den Ton frei. Sonst bleibt das iPhone stumm, wenn sein Stummschalter an ist
for (const n of ['pointerdown', 'touchend', 'click']) W.addEventListener(n, (e) => { if (offen || e.target.closest('[data-spiel]')) try { tonAuf(!!(e.target.closest && e.target.closest('[data-spiel=lied],[data-spiel=takt]'))); } catch (x) {} }, true);
function pling(hz, s, form, laut) { if (!ton) return; try { tonAuf(); const o = klang.createOscillator(), g = klang.createGain(), t = klang.currentTime; o.type = form || 'triangle'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * .55, t + s); g.gain.setValueAtTime(laut || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + s); o.connect(g); g.connect(klang.destination); o.start(t); o.stop(t + s); } catch (e) {} }
const TON = { dreh: [640, .06, 'triangle', .05], setz: [170, .09, 'triangle', .09], plumps: [110, .16, 'triangle', .13], reihe: [880, .35], vierer: [1320, .8], happs: [560, .05, 'square', .018], kraft: [420, .5, 'sawtooth', .06], geist: [1400, .35, 'square', .05], hopp: [520, .07, 'triangle', .06], heim: [1180, .5], schlag: [740, .08, 'square', .045], ihrs: [430, .08, 'square', .045], tor: [1250, .6], misch: [660, .12, 'triangle', .08], ziel: [1240, .14, 'triangle', .09], kreisel: [900, .1, 'square', .03], auftrag: [880, .35], geschafft: [1320, .7], offen: [330, .8, 'sine', .14], verschluckt: [90, 1.2, 'sine', .2], multi: [1760, .8], jackpot: [1500, .3, 'square', .07], strahl: [520, .5, 'sawtooth', .06], multiaus: [260, .4], schuss: [180, .25], pilz: [760, .16, 'square', .07], schleuder: [420, .1], licht: [1100, .2], name: [1500, .7], retter: [600, .4], weg: [240, .6], aus: [160, .9], arm: [120, .05], feuer: [900, .05, 'triangle', .025], bumm: [150, .25, 'sawtooth', .08], auge: [1300, .06, 'triangle', .05], zwinkert: [1500, .6], autsch: [200, .6, 'sawtooth', .1], gabe: [1200, .3], welle: [500, .4], geschuetzt: [700, .4], bruch: [980, .12, 'triangle', .07], hart: [620, .1, 'square', .04], wand: [320, .04, 'triangle', .03], loch: [140, .5, 'sine', .12], daneben: [150, .12, 'sine', .05] };
const TONBILD = { an: '<path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', aus: '<path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>' };
function tonKnopf() {
  const b = $('#ton'), k = ton ? 'an' : 'aus'; b.hidden = false; if (b.dataset.k === k) return; b.dataset.k = k; b.setAttribute('aria-label', ton ? 'Ton ist an' : 'Ton ist aus');
  ein(b).html = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TONBILD[k]}</svg>`;
}
$('#ton').onclick = () => tonAuswahl();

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
// ===== Klassiker: Tetris, Pac-Man, Space Invaders, Pong, Frogger und 2048 in Artemis' Welt =====
const F7 = [F5.blau, F5.tuerkis, F5.gelb, F5.flieder, F5.rosa, mix(F5.tuerkis, .55), mix(F5.flieder, -.35)];
// Wischen für Spiele mit vier Richtungen. „einmal“: je Wisch nur ein Zug
function wischen(w, einmal, weite) {
  for (const v of fl.finger.values()) { if (v.taste || !('dx' in v)) continue; v.sx = (v.sx || 0) + v.dx; v.sy = (v.sy || 0) + v.dy; v.dx = v.dy = 0; if (einmal && v.zog) continue; if (Math.max(Math.abs(v.sx), Math.abs(v.sy)) > (v.zog ? weite || 20 : 20)) { if (Math.abs(v.sx) > Math.abs(v.sy)) w.lenke(Math.sign(v.sx), 0); else w.lenke(0, Math.sign(v.sy)); v.zog = true; v.sx = v.sy = 0; } }
}
function pfeile(w) { const h = (e) => { const r = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!fl || fl.w !== w) return document.removeEventListener('keydown', h); if (r) { e.preventDefault(); w.lenke(...r); } }; an(document, 'keydown', h); }
const hinweisText = (c, t, bis, s, y) => { if (t < bis) satzMitte(c, s, y || 360, (bis - t) * 2, 21); };
// Ein Leuchtstein mit Facetten, einmal gemalt und dann nur kopiert
const steinBilder = {};
function leuchtStein(f) {
  if (steinBilder[f]) return steinBilder[f]; const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = k.height = 80; c.scale(2, 2);
  const eck = (a, r) => { c.beginPath(); c.moveTo(a + r, a); c.arcTo(40 - a, a, 40 - a, 40 - a, r); c.arcTo(40 - a, 40 - a, a, 40 - a, r); c.arcTo(a, 40 - a, a, a, r); c.arcTo(a, a, 40 - a, a, r); c.closePath(); };
  const v = c.createLinearGradient(0, 0, 40, 40); v.addColorStop(0, mix(f, .5)); v.addColorStop(.45, f); v.addColorStop(1, mix(f, -.6)); eck(1.5, 7); c.fillStyle = v; c.fill();
  eck(8, 4); const i = c.createLinearGradient(0, 8, 0, 32); i.addColorStop(0, mix(f, -.35)); i.addColorStop(1, mix(f, .1)); c.fillStyle = i; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, 13); c.quadraticCurveTo(6, 5.5, 14, 5.5); c.stroke(); eck(1.5, 7); c.strokeStyle = mix(f, .25); c.lineWidth = 1; c.stroke(); return (steinBilder[f] = k);
}

// ----- Sternenblöcke (Tetris) -----
const TEILE7 = [[4, [0, 1], [1, 1], [2, 1], [3, 1]], [3, [0, 0], [0, 1], [1, 1], [2, 1]], [3, [2, 0], [0, 1], [1, 1], [2, 1]], [2, [0, 0], [1, 0], [0, 1], [1, 1]], [3, [1, 0], [2, 0], [0, 1], [1, 1]], [3, [1, 0], [0, 1], [1, 1], [2, 1]], [3, [0, 0], [1, 0], [1, 1], [2, 1]]];
const teilZellen = (art, r) => { const [n, ...z] = TEILE7[art]; return z.map(([x, y]) => { for (let i = 0; i < r; i++) [x, y] = [n - 1 - y, x]; return [x, y]; }); };
function tetrisWelt(zufall, stufe) {
  const rnd = zufall || Math.random, B = 10, H = 20, start = stufe === 'stark' ? 4 : stufe === 'leicht' ? 1 : 2;
  const w = { B, H, punkte: 0, kugel: 1, von: 1, welle: start, zeit: 0, aus: false, ev: [], feld: Array(B * H).fill(0), stein: null, naechste: [], reihen: 0, weg: null, fall: 0, liegt: 0, folge: 0, halt: 0, haltAb: 0, schnell: false };
  let beutel = [], geschoben = 0; const ziehen = () => { if (!beutel.length) { beutel = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [beutel[i], beutel[j]] = [beutel[j], beutel[i]]; } } return beutel.pop(); };
  const frei = (s) => teilZellen(s.art, s.r).every(([x, y]) => { x += s.x; y += s.y; return x >= 0 && x < B && y < H && (y < 0 || !w.feld[y * B + x]); });
  const neu = () => { while (w.naechste.length < 4) w.naechste.push(ziehen()); const art = w.naechste.shift(); w.stein = { art, r: 0, x: Math.floor((B - TEILE7[art][0]) / 2), y: art === 0 ? -1 : 0 }; w.fall = w.liegt = geschoben = 0; if (!frei(w.stein)) { w.aus = true; w.ev.push({ art: 'autsch' }, { art: 'aus' }); } };
  const setzen = () => {
    const s = w.stein; for (const [x, y] of teilZellen(s.art, s.r)) if (y + s.y >= 0) w.feld[(y + s.y) * B + x + s.x] = s.art + 1; else { w.stein = null; w.aus = true; w.ev.push({ art: 'autsch' }, { art: 'aus' }); return; }
    w.stein = null; const voll = []; for (let y = 0; y < H; y++) if (w.feld.slice(y * B, y * B + B).every(Boolean)) voll.push(y);
    if (!voll.length) { w.folge = 0; w.ev.push({ art: 'setz', x: s.x, y: s.y }); return neu(); }
    w.folge++; const n = [0, 100, 300, 500, 800][voll.length] * w.welle + (w.folge > 1 ? 50 * (w.folge - 1) * w.welle : 0); w.punkte += n; w.weg = { reihen: voll, bis: w.zeit + .32 }; w.ev.push({ art: voll.length === 4 ? 'vierer' : 'reihe', reihen: voll, n });
  };
  const ruecke = (x, y) => { if (!w.stein) return false; const s = Object.assign({}, w.stein, { x: w.stein.x + x, y: w.stein.y + y }); if (!frei(s)) return false; w.stein = s; if (x && w.liegt && geschoben++ < 12) w.liegt = .001; return true; };
  w.ziel = () => { const s = Object.assign({}, w.stein); while (frei(Object.assign({}, s, { y: s.y + 1 }))) s.y++; return s; };
  w.seit = (x) => { if (ruecke(x, 0)) w.ev.push({ art: 'arm' }); };
  w.drehen = (d) => { const s = w.stein; if (!s || w.aus) return; const r = (s.r + (d || 1) + 4) % 4; for (const [x, y] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]]) { const n = { art: s.art, r, x: s.x + x, y: s.y + y }; if (frei(n)) { w.stein = n; if (w.liegt && geschoben++ < 12) w.liegt = .001; w.ev.push({ art: 'dreh' }); return; } } };
  w.runter = () => { if (ruecke(0, 1)) { w.punkte++; w.fall = 0; return true; } return false; };
  w.fallen = () => { if (!w.stein || w.aus) return; const z = w.ziel(); w.punkte += 2 * (z.y - w.stein.y); w.ev.push({ art: 'plumps', x: z.x, y: z.y, von: w.stein.y, n: TEILE7[z.art][0] }); w.stein = z; setzen(); };
  // Gedrückt halten schiebt weiter
  w.druecke = (x, y) => { w.schnell = y > 0; if (x !== w.halt) { w.halt = x; w.haltAb = w.zeit + .19; if (x) w.seit(x); } }; w.knopf = (n, an) => { if (!an) return; if (n === 'dreh') w.drehen(1); else if (n === 'zurueck') w.drehen(-1); else if (n === 'fall') w.fallen(); };
  w.lenke = (x, y) => { if (x) w.seit(x); else if (y > 0) w.runter(); else w.drehen(1); };
  w.schritt = (dt) => {
    if (w.aus) return; w.zeit += dt;
    if (w.weg) { if (w.zeit < w.weg.bis) return; for (const y of w.weg.reihen) { w.feld.splice(y * B, B); w.feld.unshift(...Array(B).fill(0)); } w.reihen += w.weg.reihen.length; w.weg = null; const st = start + Math.floor(w.reihen / 8); if (st > w.welle) { w.welle = st; w.ev.push({ art: 'welle' }); } neu(); return; }
    if (!w.stein) return; if (w.halt && w.zeit > w.haltAb) { w.haltAb = w.zeit + .05; w.seit(w.halt); }
    w.fall += dt / (w.schnell ? .045 : Math.max(.06, .85 * Math.pow(.84, w.welle - 1)));
    while (w.fall >= 1 && w.stein) { w.fall--; if (ruecke(0, 1)) { w.liegt = 0; if (w.schnell) w.punkte++; } else { w.fall = 0; break; } }
    if (w.stein && !frei(Object.assign({}, w.stein, { y: w.stein.y + 1 }))) { w.liegt += dt; if (w.liegt > .45) setzen(); } else w.liegt = 0;
  };
  neu(); return w;
}
function tetrisSpiel(w, f) {
  const Z = 32, X0 = 12, Y0 = 62, R = 366; himmel(f, 170, 360); f.fillStyle = 'rgba(3,4,12,.62)'; f.fillRect(X0, Y0, 320, 640);
  f.strokeStyle = 'rgba(255,255,255,.055)'; f.lineWidth = 1; f.beginPath(); for (let x = 1; x < 10; x++) { f.moveTo(X0 + x * Z, Y0); f.lineTo(X0 + x * Z, Y0 + 640); } for (let y = 1; y < 20; y++) { f.moveTo(X0, Y0 + y * Z); f.lineTo(X0 + 320, Y0 + y * Z); } f.stroke();
  neon(f, (c) => { c.moveTo(X0 - 3, Y0 - 6); c.lineTo(X0 - 3, Y0 + 643); c.lineTo(X0 + 323, Y0 + 643); c.lineTo(X0 + 323, Y0 - 6); }, F5.blau, 2.4); pfeile(w); let spur = [];
  return {
    tipp: (v) => { if (v.taste) { if (!v.s) return; if (v.s > 0 && !fl.finger.has('ArrowRight')) w.fallen(); return; } v.ab = performance.now(); v.weg = 0; v.rx = v.ry = 0; },
    // Kurz tippen dreht, schnell nach unten wischen lässt fallen
    los: (v) => { if (v.taste || v.ab === undefined) return; const z = performance.now() - v.ab; if (v.weg < 14 && z < 350) w.drehen(v.cx < 90 ? -1 : 1); else if (v.gy > 60 && z < 320 && v.gy > Math.abs(v.gx || 0) * 1.6) w.fallen(); },
    rechnen: (dt) => {
      for (const v of fl.finger.values()) { if (v.taste || v.ab === undefined) continue; v.weg += Math.abs(v.dx) + Math.abs(v.dy); v.rx += v.dx; v.ry += v.dy; v.gx = (v.gx || 0) + v.dx; v.gy = (v.gy || 0) + v.dy; v.dx = v.dy = 0; const lang = performance.now() - v.ab > 200; while (Math.abs(v.rx) > 30 && Math.abs(v.gx) > Math.abs(v.gy) * .5) { w.seit(Math.sign(v.rx)); v.rx -= Math.sign(v.rx) * 30; v.ry = 0; } if (lang) while (v.ry > 26) { w.runter(); v.ry -= 26; } }
      w.schritt(dt); if (w.stein) blick((w.stein.x - 7) / 6, (w.stein.y - 2) / 12, .5);
    },
    ereignis: (e) => {
      if (e.art === 'reihe' || e.art === 'vierer') { for (const y of e.reihen) for (let x = 0; x < 10; x += 2) fl.fx.funken(X0 + (x + .5) * Z, Y0 + (y + .5) * Z, F7[(x + y) % 5], 5, 220); fl.fx.zahl(172, Y0 + e.reihen[0] * Z, '+' + zahl(e.n)); if (e.art === 'vierer') { frohBis = performance.now() + 2000; fl.fx.welle(172, Y0 + (e.reihen[0] + 2) * Z, 60, F5.gelb); } auge.blinz = .3; }
      if (e.art === 'plumps') spur.push({ x: X0 + e.x * Z, b: e.n * Z, y1: Y0 + Math.max(0, e.von) * Z, y2: Y0 + (e.y + 1) * Z, t: .25 });
    },
    malen: (c, dt) => {
      const t = w.zeit, zelle = (x, y, i, a) => { if (y < 0) return; if (a) c.globalAlpha = a; c.drawImage(leuchtStein(F7[i]), X0 + x * Z, Y0 + y * Z, Z, Z); if (a) c.globalAlpha = 1; };
      for (const s of spur) { s.t -= dt; const v = c.createLinearGradient(0, s.y1, 0, s.y2); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, `rgba(255,255,255,${Math.max(0, s.t) * .9})`); c.fillStyle = v; c.fillRect(s.x, s.y1, s.b, s.y2 - s.y1); } spur = spur.filter((s) => s.t > 0);
      const zu = w.weg ? new Set(w.weg.reihen) : null, k = w.weg ? Math.max(0, (w.weg.bis - t) / .32) : 0;
      for (let i = 0; i < 200; i++) if (w.feld[i]) { const x = i % 10, y = (i / 10) | 0; if (zu && zu.has(y)) { zelle(x, y, w.feld[i] - 1, k); c.fillStyle = `rgba(255,255,255,${k * .8})`; const b = Z * k; c.fillRect(X0 + x * Z + (Z - b) / 2, Y0 + y * Z + (Z - b) / 2, b, b); } else zelle(x, y, w.feld[i] - 1); }
      if (w.stein) { const z = w.ziel(); c.strokeStyle = hexa(F7[z.art], .75); c.fillStyle = hexa(F7[z.art], .1); c.lineWidth = 1.6; for (const [x, y] of teilZellen(z.art, z.r)) if (y + z.y >= 0) { c.fillRect(X0 + (x + z.x) * Z + 3, Y0 + (y + z.y) * Z + 3, Z - 6, Z - 6); c.strokeRect(X0 + (x + z.x) * Z + 3, Y0 + (y + z.y) * Z + 3, Z - 6, Z - 6); } for (const [x, y] of teilZellen(w.stein.art, w.stein.r)) zelle(x + w.stein.x, y + w.stein.y, w.stein.art); }
      augeMalen(c, R, 96, 27); c.textAlign = 'center'; c.fillStyle = '#C9CCE4'; c.font = '500 13px ' + FAM; c.fillText('Als Nächstes', R, 152, 62);
      w.naechste.slice(0, 3).forEach((a, i) => { const s = i ? 11 : 14, z = teilZellen(a, 0), bx = Math.max(...z.map((q) => q[0])) + 1, by = Math.min(...z.map((q) => q[1])), hy = Math.max(...z.map((q) => q[1])) + 1; c.globalAlpha = i ? .6 : 1; for (const [x, y] of z) c.drawImage(leuchtStein(F7[a]), R + (x - bx / 2) * s, 194 + i * 52 + (y - (by + hy) / 2) * s, s, s); }); c.globalAlpha = 1;
      for (const [y, n, s] of [[388, w.welle, 'Stufe'], [452, w.reihen, 'Reihen']]) { c.fillStyle = '#fff'; c.font = '600 24px ' + FAM; c.fillText(n, R, y, 60); c.fillStyle = '#A9ACC4'; c.font = '400 13px ' + FAM; c.fillText(s, R, y + 22, 60); }
      fl.fx.malen(c, dt); c.save(); c.translate(-28, 0); hinweisText(c, t, 4, $('.pad') ? 'Los geht’s' : 'Ziehen schiebt, Tippen dreht', 300); hinweisText(c, t, 4, $('.pad') ? '' : 'Schnell runter: fallen lassen', 332); c.restore();
    }
  };
}

// ----- Mondhunger (Pac-Man) -----
function irrgarten(rnd, B, H) {
  const g = Array.from({ length: H }, () => Array(B).fill(1)), m = (B - 1) / 2, auf = (x, y) => { g[y][x] = 0; g[y][B - 1 - x] = 0; }, R4 = [[2, 0], [-2, 0], [0, 2], [0, -2]], drin = (x, y) => x > 0 && y > 0 && x <= m && y < H - 1;
  const st = [[1, 1]]; auf(1, 1); while (st.length) { const [x, y] = st[st.length - 1], n = R4.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => drin(a, b) && g[b][a]); if (!n.length) { st.pop(); continue; } const [a, b] = n[Math.floor(rnd() * n.length)]; auf((x + a) / 2, (y + b) / 2); auf(a, b); st.push([a, b]); }
  const my = (H - 1) / 2 | 1; auf(0, my); auf(1, my);
  // Sackgassen öffnen, dazu noch ein paar Durchgänge. So gibt es immer einen Fluchtweg
  const wege = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !(g[y + b] || [])[(x + a + B) % B] && g[y + b]); for (let v = 0; v < 6; v++) for (let y = 1; y < H; y += 2) for (let x = 1; x <= m; x += 2) { const zu = R4.filter(([a, b]) => x + a > 0 && x + a < B - 1 && y + b > 0 && y + b < H - 1 && g[y + b / 2][x + a / 2]); if (wege(x, y).length < 2 || (v === 0 && rnd() < .16)) if (zu.length) { const [a, b] = zu[Math.floor(rnd() * zu.length)]; auf(x + a / 2, y + b / 2); } }
  return g.map((z) => z.join(''));
}
function mondWelt(zufall, stufe) {
  const rnd = zufall || Math.random, B = 15, H = 25, S = { leicht: 0, normal: 1, stark: 2 }[stufe] ?? 1;
  const w = { B, H, punkte: 0, kugel: 1, von: 3, welle: 1, zeit: 0, aus: false, ev: [], wand: [], futter: [], rest: 0, ich: null, will: [0, 0], geister: [], angst: 0, kette: 0, pause: 0, tot: 0, stern: null, gegessen: 0 };
  const frei = (x, y) => w.wand[y] && w.wand[y][(x + B) % B] === '0', my = (H - 1) / 2 | 1;
  const plaetze = () => { w.ich = { x: 7, y: H - 2, dx: 0, dy: 0, k: 0, sx: 1, sy: 0 }; if (!frei(7, H - 2)) w.ich.x = 5; w.will = [0, 0]; w.geister = Array.from({ length: S ? 4 : 3 }, (_, i) => ({ nr: i, x: 7, y: Math.min(H - 2, 1 + 2 * i), dx: 0, dy: 0, k: 0, heim: false, frei: 0 })); w.angst = 0; w.pause = w.zeit + 1.6; };
  const aufbau = () => { w.wand = irrgarten(rnd, B, H); w.futter = []; for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) w.futter.push(w.wand[y][x] === '0' ? 1 : 0); for (const [x, y] of [[1, 3], [13, 3], [1, H - 4], [13, H - 4]]) w.futter[y * B + x] = 2; plaetze(); w.futter[w.ich.y * B + w.ich.x] = 0; w.rest = w.futter.filter(Boolean).length; w.gegessen = 0; w.stern = null; };
  w.lenke = (x, y) => { w.will = [x, y]; const p = w.ich; if (p && p.k > 0 && (p.dx || p.dy) && x === -p.dx && y === -p.dy) { p.x = (p.x + p.dx + B) % B; p.y += p.dy; p.dx = x; p.dy = y; p.k = 1 - p.k; } if (x || y) { p.sx = x; p.sy = y; } };
  const ort = (p) => [p.x + p.dx * p.k, p.y + p.dy * p.k];
  const schieb = (p, weg, waehle) => { while (weg > 0) { if (p.k === 0 || (!p.dx && !p.dy)) { waehle(p); if (!p.dx && !p.dy) { p.k = 0; return; } } const n = Math.min(weg, 1 - p.k); p.k += n; weg -= n; if (p.k >= .9999) { p.x = (p.x + p.dx + B) % B; p.y += p.dy; p.k = 0; if (p === w.ich) essen(); } } };
  const essen = () => { const p = w.ich, i = p.y * B + p.x, f = w.futter[i]; if (f) { w.futter[i] = 0; w.rest--; w.gegessen++; w.punkte += f === 2 ? 50 : 10; w.ev.push({ art: f === 2 ? 'kraft' : 'happs', p: [p.x, p.y] }); if (f === 2) { w.angst = w.zeit + Math.max(2.5, 8 - S - w.welle * .6); w.kette = 0; for (const g of w.geister) if (!g.heim && (g.dx || g.dy) && g.k > 0) { g.x = (g.x + g.dx + B) % B; g.y += g.dy; g.dx = -g.dx; g.dy = -g.dy; g.k = 1 - g.k; } } if (w.gegessen === 60 || w.gegessen === 120) w.stern = { x: 7, y: my, bis: w.zeit + 9 }; } if (w.stern && w.stern.x === p.x && w.stern.y === p.y) { const n = 100 * w.welle + 100; w.punkte += n; w.stern = null; w.ev.push({ art: 'zwinkert', p: [p.x, p.y], n }); } };
  const ichWahl = (p) => { const [x, y] = w.will; if ((x || y) && frei(p.x + x, p.y + y)) { p.dx = x; p.dy = y; } else if (!frei(p.x + p.dx, p.y + p.dy)) p.dx = p.dy = 0; };
  const geistWahl = (g) => {
    const I = w.ich, ruhe = w.zeit % 26 < 5, ecken = [[13, 1], [1, 1], [13, H - 2], [1, H - 2]]; let z; if (g.heim) { z = [7, my]; if (Math.abs(g.x - 7) + Math.abs(g.y - my) < 2) { g.heim = false; g.frei = w.angst; } }
    if (!g.heim) z = ruhe ? ecken[g.nr] : g.nr === 0 ? [I.x, I.y] : g.nr === 1 ? [I.x + I.dx * 4, I.y + I.dy * 4] : g.nr === 2 ? [2 * I.x - w.geister[0].x, 2 * I.y - w.geister[0].y] : Math.hypot(I.x - g.x, I.y - g.y) > 6 ? [I.x, I.y] : ecken[3];
    let l = [[0, -1], [-1, 0], [0, 1], [1, 0]].filter(([a, b]) => frei(g.x + a, g.y + b)); const vor = l.filter(([a, b]) => a !== -g.dx || b !== -g.dy || (!g.dx && !g.dy)); if (vor.length) l = vor;
    const flucht = !g.heim && w.zeit < w.angst && g.frei !== w.angst, dumm = !g.heim && rnd() < [.4, .18, .05][S]; const r = flucht || dumm ? l[Math.floor(rnd() * l.length)] : l.sort((a, b) => Math.hypot(g.x + a[0] - z[0], g.y + a[1] - z[1]) - Math.hypot(g.x + b[0] - z[0], g.y + b[1] - z[1]))[0]; g.dx = r ? r[0] : 0; g.dy = r ? r[1] : 0;
  };
  w.scheu = (g) => !g.heim && w.zeit < w.angst && g.frei !== w.angst;
  w.schritt = (dt) => {
    if (w.aus) return; w.zeit += dt; if (w.zeit < w.pause) return;
    if (w.tot) { w.tot = 0; if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); return; } w.kugel++; plaetze(); return; }
    if (w.stern && w.zeit > w.stern.bis) w.stern = null;
    schieb(w.ich, dt * 6.2, ichWahl); if (!w.rest) { w.welle++; w.punkte += 200; w.ev.push({ art: 'welle' }); aufbau(); return; }
    for (const g of w.geister) schieb(g, dt * (g.heim ? 13 : w.scheu(g) ? 3.2 : Math.min(6.6, [4.2, 5, 5.6][S] + w.welle * .22)), geistWahl);
    const [x, y] = ort(w.ich); for (const g of w.geister) { if (g.heim) continue; const [a, b] = ort(g); if (Math.hypot(a - x, b - y) > .7) continue; if (w.scheu(g)) { const n = 200 * Math.pow(2, Math.min(3, w.kette++)); w.punkte += n; g.heim = true; w.ev.push({ art: 'geist', p: [a, b], n, f: g.nr }); } else { w.tot = 1; w.pause = w.zeit + 1.3; w.ev.push({ art: 'autsch', p: [x, y] }); break; } }
  };
  aufbau(); return w;
}
function mondSpiel(w, f) {
  const Z = 26, X0 = 5, Y0 = 48, ort = (x, y) => [X0 + (x + .5) * Z, Y0 + (y + .5) * Z], GF = [F5.rosa, F5.flieder, F5.tuerkis, F5.blau]; himmel(f, 200, 360); f.fillStyle = 'rgba(2,3,10,.55)'; f.fillRect(0, 0, 400, 720); pfeile(w); let schl = '', bild = null, mund = 0;
  // Wände als leuchtende Röhren, nur beim neuen Irrgarten gemalt
  const waende = () => { bild = document.createElement('canvas'); bild.width = 400 * GENAU; bild.height = 720 * GENAU; const c = bild.getContext('2d'); c.scale(GENAU, GENAU); const zu = (x, y) => x >= 0 && y >= 0 && x < w.B && y < w.H && w.wand[y][x] === '1'; const F = [F5.blau, F5.flieder, F5.tuerkis][(w.welle - 1) % 3]; c.lineCap = c.lineJoin = 'round'; for (const [b, k] of [[17, hexa(F, .13)], [11, F], [7.500, mix(F, -.86)]]) { c.strokeStyle = k; c.fillStyle = k; c.lineWidth = b; c.beginPath(); for (let y = 0; y < w.H; y++) for (let x = 0; x < w.B; x++) if (zu(x, y)) { const [a, q] = ort(x, y); c.moveTo(a, q); c.lineTo(a + .01, q); if (zu(x + 1, y)) { c.moveTo(a, q); c.lineTo(a + Z, q); } if (zu(x, y + 1)) { c.moveTo(a, q); c.lineTo(a, q + Z); } } c.stroke(); } };
  const lage = (p) => { const [x, y] = ort(p.x + p.dx * p.k, p.y + p.dy * p.k); return [x, y]; };
  return {
    rechnen: (dt) => { wischen(w); w.schritt(dt); blick((w.ich.x - 7) / 7, (w.ich.y - 12) / 12, .5); mund += dt * (w.ich.dx || w.ich.dy ? 13 : 0); },
    ereignis: (e) => { const p = e.p && ort(...e.p); if (e.art === 'kraft') { fl.fx.welle(...p, 12, F5.gelb); fl.fx.funken(...p, F5.gelb, 14, 170); } if (e.art === 'geist') { fl.fx.funken(...p, GF[e.f], 22, 220); fl.fx.zahl(...p, '+' + e.n); auge.blinz = .3; } if (e.art === 'zwinkert') { fl.fx.funken(...p, F5.gelb, 16, 180); fl.fx.zahl(...p, '+' + e.n); } if (e.art === 'autsch') { fl.fx.funken(...p, F5.gelb, 40, 240); fl.fx.welle(...p, 14, F5.gelb); } if (e.art === 'welle') frohBis = performance.now() + 1500; },
    malen: (c, dt) => {
      const t = w.zeit, s = w.wand.join(); if (s !== schl) { schl = s; waende(); } c.globalAlpha = .2; augeMalen(c, 200, 373, 90); c.globalAlpha = 1; c.drawImage(bild, 0, 0, 400, 720);
      c.fillStyle = mix(F5.gelb, .6); c.beginPath(); for (let i = 0; i < w.futter.length; i++) if (w.futter[i] === 1) { const [x, y] = ort(i % w.B, (i / w.B) | 0); c.moveTo(x + 2.4, y); c.arc(x, y, 2.4, 0, 7); } c.fill();
      for (let i = 0; i < w.futter.length; i++) if (w.futter[i] === 2) { const [x, y] = ort(i % w.B, (i / w.B) | 0), r = 7 + Math.sin(t * 6) * 1.500; c.fillStyle = verl(c, x, y, 0, 19, [[0, hexa(F5.gelb, .7)], [1, hexa(F5.gelb, 0)]]); c.fillRect(x - 19, y - 19, 38, 38); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      if (w.stern) { const [x, y] = ort(w.stern.x, w.stern.y); c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = F5.gelb; c.shadowColor = F5.gelb; c.shadowBlur = 14; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i / 10 * 6.283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); }
      // Der hungrige Mond
      const [x, y] = lage(w.ich), wi = Math.atan2(w.ich.sy, w.ich.sx), tot = w.tot ? Math.max(0, (w.pause - t) / 1.3) : 1, m = w.tot ? Math.PI * (1 - tot * .8) : .12 + Math.abs(Math.sin(mund)) * .62; c.fillStyle = verl(c, x, y, 5, 28, [[0, hexa(F5.gelb, .5 * tot)], [1, hexa(F5.gelb, 0)]]); c.fillRect(x - 28, y - 28, 56, 56); c.save(); c.translate(x, y); c.rotate(wi); c.fillStyle = verl(c, 0, 0, 0, 13, [[0, '#fff'], [.35, mix(F5.gelb, .45)], [1, F5.gelb]], -3, -4); c.beginPath(); c.moveTo(-1, 0); c.arc(0, 0, 12.500, m, Math.PI * 2 - m); c.closePath(); if (m < 3.05) c.fill(); c.fillStyle = mix(F5.gelb, -.85); if (!w.tot) { c.beginPath(); c.arc(1, wi > 1.6 || wi < -1.6 ? 6 : -6, 1.900, 0, 7); c.fill(); } c.restore();
      // Artemis' kleine Wächter: jeder mit einem Auge, das dich ansieht
      if (!w.tot) for (const g of w.geister) { const [a, b] = lage(g), sch = w.scheu(g), ende = sch && w.angst - t < 2 && Math.sin(t * 18) > 0, k = sch ? ende ? '#ffffff' : mix(F5.blau, -.35) : GF[g.nr]; if (!g.heim) { c.fillStyle = verl(c, a, b, 4, 24, [[0, hexa(k, .4)], [1, hexa(k, 0)]]); c.fillRect(a - 24, b - 24, 48, 48); const v = c.createLinearGradient(0, b - 13, 0, b + 13); v.addColorStop(0, mix(k, .45)); v.addColorStop(1, mix(k, -.35)); c.fillStyle = v; c.beginPath(); c.arc(a, b - 1, 11.500, Math.PI, 0); c.lineTo(a + 11.500, b + 10); for (let i = 0; i < 4; i++) c.quadraticCurveTo(a + 11.500 - 5.750 * i - 2.875, b + 10 + (i % 2 ? -5 : 5) * Math.cos(t * 9 + g.nr), a + 11.500 - 5.750 * (i + 1), b + 10); c.closePath(); c.fill(); } const q = Math.atan2(y - b, x - a), qx = sch ? 0 : g.heim ? g.dx * 2.500 : Math.cos(q) * 2.500, qy = sch ? 1 : g.heim ? g.dy * 2.500 : Math.sin(q) * 2.500; c.fillStyle = '#fff'; c.beginPath(); c.arc(a, b - 2, sch ? 4 : 6.500, 0, 7); c.fill(); c.fillStyle = sch ? '#101430' : mix(GF[g.nr], -.3); c.beginPath(); c.arc(a + qx, b - 2 + qy, sch ? 1.800 : 3.800, 0, 7); c.fill(); c.fillStyle = '#05060f'; c.beginPath(); c.arc(a + qx, b - 2 + qy, sch ? 1 : 1.900, 0, 7); c.fill(); }
      c.textAlign = 'left'; c.font = '500 15px ' + FAM; c.fillStyle = '#C9CCE4'; c.fillText('Stufe ' + w.welle, 16, 24); for (let i = 0; i < w.von - w.kugel; i++) { c.fillStyle = F5.gelb; c.beginPath(); c.moveTo(378 - i * 24, 24); c.arc(378 - i * 24, 24, 8, .5, 5.78); c.fill(); }
      fl.fx.malen(c, dt); if (t < w.pause && !w.tot) satzMitte(c, t < 2 ? 'Iss alle Punkte' : 'Bereit?', 373, 1, 26); hinweisText(c, t, 3.500, $('.pad') ? '' : 'Wischen lenkt den Mond', 410);
    }
  };
}

// ----- Invasion (Space Invaders) -----
function invasionWelt(zufall, stufe) {
  const rnd = zufall || Math.random, S = { leicht: .75, normal: 1, stark: 1.3 }[stufe] || 1;
  const w = { punkte: 0, kugel: 1, von: 3, welle: 1, zeit: 0, aus: false, ev: [], x: 200, zx: 200, feinde: [], dir: 1, takt: 0, bein: 0, schuss: [], bomben: [], mauer: [], ufo: null, sicher: 2, pause: 0 }; let feuer = 0, wurf = 1.5, bald = 9;
  const mauern = () => { w.mauer = []; for (let m = 0; m < 3; m++) for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if (!(y === 2 && (x === 2 || x === 3)) && !(y === 0 && (x === 0 || x === 5))) w.mauer.push({ x: 41 + m * 126 + x * 11, y: 566 + y * 11, hp: 2 }); };
  const aufbau = () => { w.feinde = []; for (let r = 0; r < 5; r++) for (let s = 0; s < 8; s++) w.feinde.push({ x: 48 + s * 38, y: 118 + r * 36 + Math.min(4, w.welle - 1) * 18, r }); w.dir = 1; w.schuss = []; w.bomben = []; w.pause = w.zeit + .8; };
  mauern(); aufbau();
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus) return; const t = w.zeit; w.x += (Math.max(24, Math.min(376, w.zx)) - w.x) * (1 - Math.exp(-dt * 18));
    if ((feuer -= dt) <= 0 && w.hand !== 0 && w.schuss.length < 3 && t > w.pause) { feuer = .36; w.schuss.push({ x: w.x, y: 630 }); w.ev.push({ art: 'feuer' }); }
    const n = w.feinde.length, v = (14 + (40 - n) * 2.1 + (n < 4 ? 50 : 0)) * S * (1 + (w.welle - 1) * .12); if (t > w.pause) { let kante = false; for (const q of w.feinde) { q.x += w.dir * v * dt; if (q.x < 22 || q.x > 378) kante = true; } if (kante) { w.dir = w.feinde.some((q) => q.x < 22) ? 1 : -1; for (const q of w.feinde) q.y += 13; } } w.takt += v * dt; w.bein = Math.floor(w.takt / 16) % 2;
    if (t > w.pause && (wurf -= dt) <= 0 && n) { wurf = Math.max(.35, 1.35 - w.welle * .1) / S * (.6 + rnd() * .8); const unten = {}; for (const q of w.feinde) { const k = Math.round((q.x - w.feinde[0].x) / 38); if (!unten[k] || unten[k].y < q.y) unten[k] = q; } const l = Object.values(unten).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)), q = l[rnd() < .45 ? 0 : Math.floor(rnd() * l.length)]; w.bomben.push({ x: q.x, y: q.y + 12, v: 150 + w.welle * 14 }); }
    if (!w.ufo && (bald -= dt) <= 0) { bald = 14 + rnd() * 8; const s = rnd() < .5 ? 1 : -1; w.ufo = { x: s > 0 ? -30 : 430, s }; } if (w.ufo) { w.ufo.x += w.ufo.s * 80 * dt; if (w.ufo.x < -40 || w.ufo.x > 440) w.ufo = null; }
    const mauer = (s) => { const m = w.mauer.find((q) => q.hp > 0 && Math.abs(q.x + 5.5 - s.x) < 8 && Math.abs(q.y + 5.5 - s.y) < 9); if (m) { m.hp--; s.weg = true; w.ev.push({ art: 'hart', x: s.x, y: s.y }); } };
    for (const s of w.schuss) { s.y -= 560 * dt; mauer(s); if (s.weg) continue; if (w.ufo && s.y < 84 && Math.abs(s.x - w.ufo.x) < 28) { const p = [100, 150, 200, 300][Math.floor(rnd() * 4)]; w.punkte += p; w.ev.push({ art: 'zwinkert', x: w.ufo.x, y: 70, n: p }); w.ufo = null; s.weg = true; continue; } const q = w.feinde.find((q) => !q.weg && Math.abs(q.x - s.x) < 15 && Math.abs(q.y - s.y) < 14); if (q) { q.weg = s.weg = true; const p = [30, 20, 20, 10, 10][q.r]; w.punkte += p; w.ev.push({ art: 'bruch', x: q.x, y: q.y, f: q.r, n: p }); } }
    for (const b of w.bomben) { b.y += b.v * dt; mauer(b); if (!b.weg && t > w.sicher && Math.abs(b.x - w.x) < 17 && Math.abs(b.y - 650) < 14) { b.weg = true; w.treffer(); if (w.aus) return; } }
    w.schuss = w.schuss.filter((s) => !s.weg && s.y > 40); w.bomben = w.bomben.filter((s) => !s.weg && s.y < 715); w.feinde = w.feinde.filter((q) => !q.weg); w.mauer = w.mauer.filter((q) => q.hp > 0);
    for (const q of w.feinde) if (q.y > 552) w.mauer = w.mauer.filter((m) => Math.abs(m.x - q.x) > 22 || m.y > q.y + 14); if (w.feinde.some((q) => q.y > 632)) { w.kugel = w.von; w.treffer(); return; }
    if (!w.feinde.length) { w.welle++; w.punkte += 100; w.ev.push({ art: 'welle' }); mauern(); aufbau(); }
  };
  w.treffer = () => { w.ev.push({ art: 'autsch', x: w.x, y: 650 }); if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else { w.kugel++; w.sicher = w.zeit + 2.2; w.bomben = []; } };
  return w;
}
function invasionSpiel(w, f) {
  himmel(f, 200, 200); rahmen(f, F5.flieder); const GF = [F5.rosa, F5.flieder, F5.blau, F5.tuerkis, F5.gelb];
  const wesen = GF.map((k, r) => [0, 1].map((bein) => { const m = WESEN[[0, 1, 1, 2, 2][r]], q = document.createElement('canvas'), c = q.getContext('2d'); q.width = q.height = 96; c.scale(2, 2); c.shadowColor = k; c.shadowBlur = 7; m.forEach((z, y) => { if (bein && y > 5) z = [...z].reverse().map((_, i) => z[(i + 1) % 8]).join(''); [...z].forEach((p, x) => { if (p !== '#') return; c.fillStyle = mix(k, .45 - y * .1); c.fillRect(10 + x * 3.5, 10 + y * 3.5, 3.6, 3.6); }); }); return q; }));
  let bis = 3.5;
  return {
    rechnen: (dt) => { for (const v of fl.finger.values()) if (v.dx) { w.zx = Math.max(24, Math.min(376, w.zx + v.dx)); v.dx = v.dy = 0; } else if (v.taste) w.zx = Math.max(24, Math.min(376, w.zx + v.s * 380 * dt)); fl.rest += dt; while (fl.rest >= 1 / 120) { w.schritt(1 / 120); fl.rest -= 1 / 120; } blick((w.x - 200) / 190, .8, .5); },
    ereignis: (e) => { if (e.art === 'bruch') { fl.fx.funken(e.x, e.y, GF[e.f], 12, 170); fl.fx.zahl(e.x, e.y, '+' + e.n); } if (e.art === 'hart') fl.fx.funken(e.x, e.y, F5.tuerkis, 4, 80); if (e.art === 'zwinkert') { fl.fx.funken(e.x, e.y, F5.gelb, 24, 220); fl.fx.zahl(e.x, e.y + 34, 'Aua! +' + e.n); auge.blinz = .3; } if (e.art === 'autsch') { fl.fx.funken(e.x, e.y, F5.rosa, 34, 240); fl.fx.welle(e.x, e.y, 16, F5.rosa); } if (e.art === 'welle') frohBis = performance.now() + 1500; },
    malen: (c, dt) => {
      const t = w.zeit; if (w.ufo) { augeMalen(c, w.ufo.x, 66, 21); c.strokeStyle = F5.gelb; c.lineWidth = 2; c.beginPath(); c.ellipse(w.ufo.x, 72, 31, 8, 0, 0, 7); c.stroke(); }
      for (const q of w.feinde) c.drawImage(wesen[q.r][w.bein], q.x - 24, q.y - 24, 48, 48);
      for (const m of w.mauer) { c.fillStyle = m.hp > 1 ? F5.tuerkis : mix(F5.tuerkis, -.5); c.fillRect(m.x, m.y, 10, 10); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(m.x, m.y, 10, 2); }
      c.lineCap = 'round'; for (const s of w.schuss) { c.strokeStyle = hexa(F5.tuerkis, .35); c.lineWidth = 7; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y + 14); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); }
      for (const b of w.bomben) { c.strokeStyle = F5.rosa; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(b.x + (i % 2 ? 4 : -4) * Math.sin(t * 20 > 0 ? 1 : 1), b.y - 10 + i * 5); c.stroke(); }
      if (t > w.sicher || Math.sin(t * 22) > 0) { const x = w.x, y = 650; c.fillStyle = verl(c, x, y, 4, 32, [[0, hexa(F5.blau, .45)], [1, hexa(F5.blau, 0)]]); c.fillRect(x - 32, y - 32, 64, 64); const v = c.createLinearGradient(0, y - 14, 0, y + 12); v.addColorStop(0, '#fff'); v.addColorStop(.4, mix(F5.blau, .3)); v.addColorStop(1, mix(F5.blau, -.5)); c.fillStyle = v; c.beginPath(); c.moveTo(x - 3, y - 16); c.lineTo(x + 3, y - 16); c.lineTo(x + 4, y - 5); c.lineTo(x + 17, y + 1); c.lineTo(x + 19, y + 11); c.lineTo(x - 19, y + 11); c.lineTo(x - 17, y + 1); c.lineTo(x - 4, y - 5); c.closePath(); c.fill(); c.fillStyle = F5.gelb; c.beginPath(); c.arc(x, y + 3, 3, 0, 7); c.fill(); }
      c.textAlign = 'left'; c.font = '500 15px ' + FAM; c.fillStyle = '#C9CCE4'; c.fillText('Welle ' + w.welle, 20, 30); for (let i = 0; i < w.von - w.kugel; i++) { c.fillStyle = F5.blau; c.beginPath(); c.moveTo(374 - i * 26, 22); c.lineTo(383 - i * 26, 37); c.lineTo(365 - i * 26, 37); c.fill(); }
      fl.fx.malen(c, dt); hinweisText(c, t, bis, $('.pad') ? 'Halte Artemis’ Truppe auf' : 'Ziehen steuert, geschossen wird von allein', 460);
    }
  };
}

// ----- Lichtball (Pong gegen Artemis) -----
function pongWelt(zufall, stufe) {
  const rnd = zufall || Math.random, S = { leicht: 0, normal: 1, stark: 2 }[stufe] ?? 1;
  const w = { punkte: 0, kugel: 1, von: 3, welle: 0, zeit: 0, aus: false, ev: [], x: 200, zx: 200, a: { x: 200, z: 200 }, b: { x: 200, y: 360, vx: 0, vy: 0 }, haelt: 'ihr', ab: 0, kette: 0, tempo: 1, an: 0, sieAn: 0 }; let fehler = 0;
  const v0 = () => 330 + S * 35 + Math.min(130, w.welle * 14); w.los = () => { if (w.haelt !== 'ihr' || w.aus) return; w.haelt = ''; const v = v0(); w.b.vx = (rnd() - .5) * v * .7; w.b.vy = -Math.sqrt(v * v - w.b.vx * w.b.vx); w.ev.push({ art: 'schuss' }); };
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus) return; const alt = w.x, b = w.b; w.x += (Math.max(46, Math.min(354, w.zx)) - w.x) * (1 - Math.exp(-dt * 26)); const zug = (w.x - alt) / dt;
    // Artemis schaut dem Ball nach. Je besser sie eingestellt ist, desto genauer
    const ziel = w.haelt === 'sie' ? 200 + Math.sin(w.zeit * 2) * 90 : b.vy < 0 || w.haelt ? b.x + fehler : 200 + (b.x - 200) * .35, vm = ([175, 225, 285][S] + w.welle * 9) * dt; w.a.x += Math.max(-vm, Math.min(vm, ziel - w.a.x)); w.a.x = Math.max(42, Math.min(358, w.a.x));
    if (w.haelt === 'ihr') { b.x = w.x; b.y = 636; return; } if (w.haelt === 'sie') { b.x = w.a.x; b.y = 98; if (w.zeit > w.ab) { w.haelt = ''; const v = v0(); b.vx = (rnd() - .5) * v * .8; b.vy = Math.sqrt(v * v - b.vx * b.vx); w.ev.push({ art: 'schuss' }); } return; }
    b.x += b.vx * dt; b.y += b.vy * dt; if ((b.x < 18 && b.vx < 0) || (b.x > 382 && b.vx > 0)) { b.vx = -b.vx; w.ev.push({ art: 'wand', x: b.x, y: b.y }); }
    const ab = (px, br, s, extra) => { const d = (b.x - px) / br, v = Math.min(720, Math.hypot(b.vx, b.vy) * 1.035), wi = Math.max(-1.05, Math.min(1.05, d * .95 + extra)); b.vx = Math.sin(wi) * v; b.vy = s * Math.cos(wi) * v; };
    if (b.vy > 0 && b.y > 640 && b.y < 664 && Math.abs(b.x - w.x) < 46) { b.y = 640; ab(w.x, 46, -1, Math.max(-.25, Math.min(.25, zug / 2200))); w.kette++; const n = 5 * Math.min(6, w.kette); w.punkte += n; w.an = w.zeit + .15; w.ev.push({ art: 'schlag', x: b.x, y: b.y, n }); fehler = (rnd() - .5) * [92, 72, 50][S] * (1 + Math.min(1.2, w.kette * .09)); }
    else if (b.vy < 0 && b.y < 94 && b.y > 70 && Math.abs(b.x - w.a.x) < 42) { b.y = 94; ab(w.a.x, 42, 1, 0); w.sieAn = w.zeit + .15; w.ev.push({ art: 'ihrs', x: b.x, y: b.y }); }
    if (b.y < 30) { w.welle++; const n = 100 + 10 * Math.min(10, w.kette); w.punkte += n; w.ev.push({ art: 'tor', x: b.x, n }); w.haelt = 'sie'; w.ab = w.zeit + 1.3; w.kette = 0; fehler = 0; }
    if (b.y > 704) { w.ev.push({ art: 'autsch', x: b.x, y: 690 }); w.kette = 0; if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else { w.kugel++; w.haelt = 'ihr'; } }
  };
  return w;
}
function pongSpiel(w, f) {
  himmel(f, 200, 360); rahmen(f, F5.tuerkis); neon(f, (c) => { c.moveTo(24, 360); c.lineTo(150, 360); c.moveTo(250, 360); c.lineTo(376, 360); }, F5.flieder, 1.4, .5); neon(f, (c) => c.arc(200, 360, 50, 0, 7), F5.flieder, 1.6, .5); const k = kugelNeu(); let spur = [];
  const schlaeger = (c, x, y, b, f1, an, r) => { c.save(); c.translate(x, y); c.scale(1, .4); c.fillStyle = verl(c, 0, 0, 4, b * 1.4, [[0, hexa(f1, an ? .9 : .5)], [1, hexa(f1, 0)]]); c.beginPath(); c.arc(0, 0, b * 1.4, 0, 7); c.fill(); c.restore(); const v = c.createLinearGradient(0, y - 8, 0, y + 8); v.addColorStop(r ? 1 : 0, '#fff'); v.addColorStop(.5, f1); v.addColorStop(r ? 0 : 1, mix(f1, -.6)); c.strokeStyle = v; c.lineCap = 'round'; c.lineWidth = 13; c.beginPath(); c.moveTo(x - b + 7, y); c.lineTo(x + b - 7, y); c.stroke(); };
  return {
    tipp: () => w.los(),
    rechnen: (dt) => { for (const v of fl.finger.values()) if (v.dx) { w.zx = Math.max(46, Math.min(354, w.zx + v.dx)); v.dx = v.dy = 0; } else if (v.taste) w.zx = Math.max(46, Math.min(354, w.zx + v.s * 480 * dt)); fl.rest += dt; while (fl.rest >= 1 / 240) { w.schritt(1 / 240); fl.rest -= 1 / 240; } blick((w.b.x - w.a.x) / 160, (w.b.y - 60) / 420, .5); },
    ereignis: (e) => { if (e.art === 'schlag') { fl.fx.funken(e.x, 646, F5.tuerkis, 8, 140); fl.fx.zahl(e.x, 636, '+' + e.n); } if (e.art === 'ihrs') fl.fx.funken(e.x, 88, F5.rosa, 8, 140); if (e.art === 'wand') fl.fx.funken(e.x, e.y, '#fff', 3, 70); if (e.art === 'tor') { fl.fx.funken(e.x, 34, F5.gelb, 40, 280); fl.fx.welle(e.x, 34, 20, F5.gelb); fl.fx.zahl(200, 200, 'Tor! +' + e.n); auge.blinz = .4; } if (e.art === 'autsch') { fl.fx.funken(e.x, 690, F5.rosa, 26, 220); frohBis = performance.now() + 1300; } },
    malen: (c, dt) => {
      const t = w.zeit, b = w.b; augeMalen(c, w.a.x, 48, 25); schlaeger(c, w.a.x, 82, 42, F5.rosa, w.sieAn > t, true); schlaeger(c, w.x, 652, 46, F5.tuerkis, w.an > t);
      c.textAlign = 'center'; c.font = '300 58px ' + FAM; c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText(w.welle, 200, 362); c.font = '400 13px ' + FAM; c.fillStyle = '#A9ACC4'; c.fillText(w.welle === 1 ? 'Tor' : 'Tore', 200, 394);
      if (!w.haelt) { spur.push([b.x, b.y]); if (spur.length > 14) spur.shift(); } else spur = []; spur.forEach(([x, y], i) => { c.fillStyle = hexa(F5.blau, i / 14 * .4); c.beginPath(); c.arc(x, y, 3 + i * .45, 0, 7); c.fill(); }); kugelMalen(c, k, b.x, b.y, 9);
      for (let i = 0; i < w.von - w.kugel; i++) kugelMalen(c, kugelNeu(), 28 + i * 20, 696, 6.500); fl.fx.malen(c, dt); if (w.haelt === 'ihr' && !w.aus) satzMitte(c, w.kugel === w.von ? 'Letzter Ball' : w.zeit < 4 ? 'Schlag Artemis' : 'Dein Aufschlag', 500, 1, 24); if (w.haelt === 'ihr' && !w.aus) satzMitte(c, $('.pad') ? 'Start drücken' : 'Tippen zum Start, ziehen zum Steuern', 532, .8, 18);
    }
  };
}

// ----- Sternenstraße (Frogger) -----
function strasseWelt(zufall, stufe) {
  const rnd = zufall || Math.random, B = 9, Z = 44, S = { leicht: .75, normal: 1, stark: 1.25 }[stufe] || 1;
  const w = { B, punkte: 0, kugel: 1, von: 3, welle: 1, zeit: 0, aus: false, ev: [], bahnen: [], p: null, ziele: [0, 0, 0, 0], frist: 0, tot: 0, hoch: 14 };
  const start = () => { w.p = { x: 4 * Z + 22, y: 14, vx: 4 * Z + 22, vy: 14, ab: -1, r: 0 }; w.hoch = 14; w.frist = w.zeit + 40; };
  // Oben schwebende Inseln, auf denen man mitfährt, unten Verkehr
  const aufbau = () => { w.bahnen = []; const v = S * (1 + (w.welle - 1) * .13); [[1, 3, 160, 38, 1], [2, 2, 140, -52, 1], [3, 4, 210, 44, 1], [4, 2, 130, -36, 1], [5, 3, 180, 58, 1], [6, 3, 165, -42, 1], [8, 1, 165, -78, 0], [9, 2, 200, 54, 0], [10, 1, 140, -46, 0], [11, 1, 175, 92, 0], [12, 2, 190, -58, 0], [13, 1, 150, 40, 0]].forEach(([y, l, a, g, insel]) => { const n = Math.ceil((B * Z + l * Z) / a), schnitt = n * a; w.bahnen.push({ y, l: l * Z - (insel ? 0 : 6), a, n, um: schnitt, v: g * v, o: rnd() * a, insel, f: Math.floor(rnd() * 5) }); }); };
  w.dinge = (b) => Array.from({ length: b.n }, (_, i) => ((i * b.a + b.o + b.v * w.zeit) % b.um + b.um) % b.um - b.l);
  w.lenke = (x, y) => { const p = w.p; if (w.aus || w.tot || w.zeit < p.ab) return; const nx = p.x + x * Z, ny = p.y + y; if (nx < 8 || nx > B * Z - 8 || ny > 14) return; p.vx = p.x; p.vy = p.y; p.x = ny >= 7 || ny === 0 ? (Math.floor(Math.max(0, Math.min(B * Z - 1, nx)) / Z) + .5) * Z : nx; p.y = ny; p.ab = w.zeit + .11; p.r = x ? x * 1.57 : y > 0 ? 3.14 : 0; w.ev.push({ art: 'hopp' }); if (ny < w.hoch) { w.hoch = ny; w.punkte += 10; } };
  const aua = (wie) => { w.ev.push({ art: 'autsch', x: w.p.x, y: w.p.y, wie }); w.tot = w.zeit + 1; };
  w.schritt = (dt) => {
    if (w.aus) return; w.zeit += dt; const p = w.p, t = w.zeit; if (w.tot) { if (t > w.tot) { w.tot = 0; if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else { w.kugel++; start(); } } return; }
    if (t > w.frist) return aua('zeit'); const b = w.bahnen.find((q) => q.y === p.y);
    if (b && b.insel) { if (t >= p.ab) { if (!w.dinge(b).some((x) => p.x > x - 6 && p.x < x + b.l + 6)) return aua('leer'); p.x += b.v * dt; if (p.x < -4 || p.x > B * Z + 4) return aua('leer'); } }
    else if (b) { if (w.dinge(b).some((x) => p.x + 12 > x + 3 && p.x - 12 < x + b.l - 3)) return aua('stoss'); }
    if (p.y === 0 && t >= p.ab) { const z = Math.floor(p.x / Z), i = (z - 1) / 2; if (z % 2 === 0 || w.ziele[i]) return aua('wand'); w.ziele[i] = 1; const n = 50 + 5 * Math.floor(w.frist - t); w.punkte += n; w.ev.push({ art: 'heim', x: p.x, y: 0, n }); if (w.ziele.every(Boolean)) { w.ziele = [0, 0, 0, 0]; w.welle++; w.punkte += 200; w.ev.push({ art: 'welle' }); aufbau(); } start(); }
  };
  aufbau(); start(); return w;
}
function strasseSpiel(w, f) {
  const Z = 44, X0 = 2, Y0 = 46, my = (y) => Y0 + (y + .5) * Z; himmel(f, 200, 220); const st = (y, h, a, b) => { const v = f.createLinearGradient(0, Y0 + y * Z, 0, Y0 + (y + h) * Z); v.addColorStop(0, a); v.addColorStop(1, b); f.fillStyle = v; f.fillRect(0, Y0 + y * Z, 400, h * Z); };
  st(1, 6, hexa(F5.flieder, .16), hexa(F5.blau, .12)); st(8, 6, 'rgba(8,9,22,.9)', 'rgba(14,16,34,.9)'); for (const y of [7, 14]) { st(y, 1, mix(F5.tuerkis, -.72), mix(F5.tuerkis, -.85)); neon(f, (c) => { c.moveTo(0, Y0 + y * Z); c.lineTo(400, Y0 + y * Z); }, F5.tuerkis, 1.2, .5); }
  f.strokeStyle = 'rgba(255,255,255,.22)'; f.lineWidth = 2; f.setLineDash([14, 16]); for (let y = 9; y < 14; y++) { f.beginPath(); f.moveTo(0, Y0 + y * Z); f.lineTo(400, Y0 + y * Z); f.stroke(); } f.setLineDash([]); st(0, 1, mix(F5.flieder, -.75), mix(F5.flieder, -.85));
  const eck = (c, x, y, b, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); }; pfeile(w);
  const frosch = (c, x, y, r, s, an) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fillStyle = verl(c, 0, 0, 4, 26, [[0, hexa(F5.gelb, .4)], [1, hexa(F5.gelb, 0)]]); c.fillRect(-26, -26, 52, 52); c.strokeStyle = mix(F5.tuerkis, -.1); c.lineCap = 'round'; c.lineWidth = 5; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 7, 6); c.lineTo(q * (an ? 9 : 14), an ? 18 : 9); c.moveTo(q * 7, -4); c.lineTo(q * (an ? 9 : 13), an ? -14 : -8); c.stroke(); } c.fillStyle = verl(c, 0, 0, 0, 15, [[0, mix(F5.tuerkis, .7)], [.6, F5.tuerkis], [1, mix(F5.tuerkis, -.45)]], -3, -4); c.beginPath(); c.ellipse(0, 0, 10.500, 13, 0, 0, 7); c.fill(); for (const q of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(q * 5.500, -9, 4.200, 0, 7); c.fill(); c.fillStyle = '#0A0A12'; c.beginPath(); c.arc(q * 5.500, -10, 2, 0, 7); c.fill(); } c.restore(); };
  return {
    tipp: (v) => { if (!v.taste) v.ab = performance.now(); }, los: (v) => { if (!v.taste && !v.zog && performance.now() - v.ab < 400) w.lenke(0, -1); },
    rechnen: (dt) => { wischen(w, false, 62); w.schritt(dt); blick((w.p.x - 200) / 190, (w.p.y - 4) / 9, .5); },
    ereignis: (e) => { const x = X0 + (e.x || 0), y = my(e.y || 0); if (e.art === 'heim') { fl.fx.funken(x, y, F5.gelb, 30, 220); fl.fx.welle(x, y, 14, F5.gelb); fl.fx.zahl(x, y + 40, '+' + e.n); frohBis = performance.now() + 1200; } if (e.art === 'autsch') { fl.fx.funken(x, y, e.wie === 'leer' ? F5.flieder : F5.rosa, 30, 210); fl.fx.welle(x, y, 12, F5.rosa); } },
    malen: (c, dt) => {
      const t = w.zeit, p = w.p; for (let i = 0; i < 9; i++) { const x = X0 + i * Z; if (i % 2) { c.fillStyle = '#05060F'; eck(c, x + 3, Y0 + 3, Z - 6, Z - 6, 12); c.fill(); c.strokeStyle = F5.gelb; c.lineWidth = 1.800; c.globalAlpha = .7 + .25 * Math.sin(t * 3 + i); c.stroke(); c.globalAlpha = 1; if (w.ziele[(i - 1) / 2]) frosch(c, x + 22, Y0 + 22, 0, .85); } }
      for (const b of w.bahnen) for (const x of w.dinge(b)) { const X = X0 + x, y = Y0 + b.y * Z, k = [F5.rosa, F5.gelb, F5.blau, F5.flieder, F5.tuerkis][(b.f + b.y) % 5]; if (X > 402 || X + b.l < -2) continue;
        if (b.insel) { const v = c.createLinearGradient(0, y + 5, 0, y + 39); v.addColorStop(0, mix(F5.blau, .35)); v.addColorStop(.3, mix(F5.blau, -.25)); v.addColorStop(1, mix(F5.blau, -.75)); eck(c, X + 1, y + 6, b.l - 2, 32, 15); c.fillStyle = v; c.fill(); c.strokeStyle = hexa(F5.tuerkis, .8); c.lineWidth = 1.500; c.stroke(); c.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < b.l / 22 - 1; i++) { c.beginPath(); c.ellipse(X + 18 + i * 22, y + 18 + (i * 7 + b.y) % 11, 4.500, 3, 0, 0, 7); c.fill(); } }
        else { const vor = b.v > 0; eck(c, X, y + 8, b.l, 28, 11); const v = c.createLinearGradient(0, y + 8, 0, y + 36); v.addColorStop(0, mix(k, .5)); v.addColorStop(.5, k); v.addColorStop(1, mix(k, -.6)); c.fillStyle = v; c.fill(); eck(c, X + (vor ? b.l - 19 : 6), y + 13, 13, 18, 5); c.fillStyle = 'rgba(6,8,24,.85)'; c.fill(); const q = vor ? X + b.l : X, l = c.createLinearGradient(q, 0, q + (vor ? 34 : -34), 0); l.addColorStop(0, 'rgba(255,255,220,.4)'); l.addColorStop(1, 'rgba(255,255,220,0)'); c.fillStyle = l; c.beginPath(); c.moveTo(q, y + 14); c.lineTo(q + (vor ? 34 : -34), y + 7); c.lineTo(q + (vor ? 34 : -34), y + 37); c.lineTo(q, y + 30); c.fill(); const s = vor ? X : X + b.l; c.fillStyle = verl(c, s, y + 22, 0, 13, [[0, hexa(F5.rosa, .8)], [1, hexa(F5.rosa, 0)]]); c.beginPath(); c.arc(s, y + 22, 13, 0, 7); c.fill(); } }
      if (!w.tot) { const k = Math.max(0, Math.min(1, (p.ab - t) / .11)), x = p.x + (p.vx - p.x) * k, y = p.y + (p.vy - p.y) * k; frosch(c, X0 + x, my(y), p.r, 1 + Math.sin(k * Math.PI) * .25, k > 0); }
      augeMalen(c, 200, 23, 17); c.textAlign = 'left'; c.font = '500 15px ' + FAM; c.fillStyle = '#C9CCE4'; c.fillText('Stufe ' + w.welle, 14, 24); for (let i = 0; i < w.von - w.kugel; i++) frosch(c, 382 - i * 26, 24, 0, .6); const z = Math.max(0, (w.frist - t) / 40); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(14, 712, 372, 4); c.fillStyle = z < .25 ? F5.rosa : F5.gelb; c.fillRect(14, 712, 372 * z, 4);
      fl.fx.malen(c, dt); hinweisText(c, t, 4, $('.pad') ? 'Bring die Frösche nach oben' : 'Tippen hüpft vor, Wischen zur Seite', 377);
    }
  };
}

// ----- 2048 -----
function zweiWelt(zufall, stufe) {
  const rnd = zufall || Math.random, w = { punkte: 0, kugel: 1, von: 1, welle: 2, zeit: 0, aus: false, ev: [], steine: [], nr: 0, zug: -1 };
  const bei = (x, y) => w.steine.find((s) => !s.weg && s.x === x && s.y === y), neu = () => { const l = []; for (let i = 0; i < 16; i++) if (!bei(i % 4, i >> 2)) l.push(i); if (!l.length) return; const i = l[Math.floor(rnd() * l.length)]; w.steine.push({ id: ++w.nr, x: i % 4, y: i >> 2, ax: i % 4, ay: i >> 2, w: rnd() < (stufe === 'leicht' ? .25 : .1) ? 4 : 2, neu: w.zeit + .1, puls: 0, weg: 0 }); };
  w.lenke = (dx, dy) => {
    if (w.aus) return; w.steine = w.steine.filter((s) => !s.weg); for (const s of w.steine) { s.ax = s.x; s.ay = s.y; } let zog = false, summe = 0; const fertig = new Set(), reihe = w.steine.slice().sort((a, b) => (b.x - a.x) * dx + (b.y - a.y) * dy);
    for (const s of reihe) { for (;;) { const x = s.x + dx, y = s.y + dy; if (x < 0 || y < 0 || x > 3 || y > 3) break; const o = bei(x, y); if (!o) { s.x = x; s.y = y; zog = true; continue; } if (o.w === s.w && !fertig.has(o.id)) { s.x = x; s.y = y; s.weg = w.zeit + .1; o.w *= 2; o.puls = w.zeit + .1; fertig.add(o.id); summe += o.w; zog = true; w.ev.push({ art: 'misch', x, y, n: o.w }); if (o.w > w.welle) { w.welle = o.w; if (o.w >= 128) w.ev.push({ art: 'welle' }); } } break; } }
    if (!zog) return; w.zug = w.zeit; w.punkte += summe; if (!summe) w.ev.push({ art: 'arm' }); neu();
    const l = w.steine.filter((s) => !s.weg); if (l.length === 16 && !l.some((s) => l.some((o) => o.w === s.w && Math.abs(o.x - s.x) + Math.abs(o.y - s.y) === 1))) { w.aus = true; w.ev.push({ art: 'autsch' }, { art: 'aus' }); }
  };
  w.schritt = (dt) => { w.zeit += dt; }; neu(); neu(); return w;
}
function zweiSpiel(w, f) {
  const Z = 90, X0 = 20, Y0 = 236, FA = (n) => { const i = Math.log2(n); return [mix(F5.blau, -.45), F5.blau, F5.tuerkis, mix(F5.tuerkis, .3), F5.flieder, mix(F5.flieder, -.2), F5.rosa, mix(F5.rosa, -.2), F5.gelb, mix(F5.gelb, .3), '#FFFFFF'][Math.min(10, i - 1)]; }; himmel(f, 200, 130);
  const eck = (c, x, y, b, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + b, r); c.arcTo(x + b, y + b, x, y + b, r); c.arcTo(x, y + b, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); };
  neon(f, (c) => eck(c, X0 - 6, Y0 - 6, 372, 24), F5.blau, 2.2); f.fillStyle = 'rgba(3,4,12,.7)'; eck(f, X0 - 6, Y0 - 6, 372, 24); f.fill(); f.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 16; i++) { eck(f, X0 + (i % 4) * Z + 4, Y0 + (i >> 2) * Z + 4, Z - 8, 16); f.fill(); } pfeile(w);
  return {
    rechnen: (dt) => { wischen(w, true); w.schritt(dt); },
    ereignis: (e) => { const x = X0 + (e.x + .5) * Z, y = Y0 + (e.y + .5) * Z; if (e.art === 'misch') { fl.fx.funken(x, y, FA(e.n), Math.min(24, 5 + Math.log2(e.n) * 2), 150); if (e.n >= 32) fl.fx.zahl(x, y - 20, '+' + zahl(e.n)); blick((x - 200) / 180, .8, 1); } if (e.art === 'welle') { frohBis = performance.now() + 1800; auge.blinz = .3; fl.fx.welle(200, 130, 74, F5.gelb); } },
    malen: (c, dt) => {
      const t = w.zeit; augeMalen(c, 200, 128, 72); c.textAlign = 'center';
      for (const s of w.steine.slice().sort((a, b) => (b.weg ? 1 : 0) - (a.weg ? 1 : 0))) { if (s.weg && t > s.weg) continue; if (s.neu > t && t < s.neu) { if (s.neu - t > .07) continue; } const k = Math.max(0, Math.min(1, (t - w.zug) / .1)), g = 1 - (1 - k) * (1 - k), x = X0 + (s.ax + (s.x - s.ax) * g + .5) * Z, y = Y0 + (s.ay + (s.y - s.ay) * g + .5) * Z, p = s.puls && t > s.puls - .1 && t < s.puls + .12 ? 1 + Math.sin((t - s.puls + .1) / .22 * Math.PI) * .13 : 1, gr = (s.neu > t ? .5 : Math.min(1, .5 + (t - s.neu) * 6)) * p, b = (Z - 8) * gr, F = FA(s.w), v = c.createLinearGradient(x - b / 2, y - b / 2, x + b / 2, y + b / 2); v.addColorStop(0, mix(F, .4)); v.addColorStop(.5, F); v.addColorStop(1, mix(F, -.4)); if (s.w >= 64) { c.fillStyle = verl(c, x, y, b * .4, b * .85, [[0, hexa(F, .5)], [1, hexa(F, 0)]]); c.fillRect(x - b, y - b, b * 2, b * 2); } eck(c, x - b / 2, y - b / 2, b, 16 * gr); c.fillStyle = v; c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.300; c.stroke(); c.font = `600 ${(s.w > 999 ? 28 : s.w > 99 ? 33 : 40) * gr}px ${FAM}`; c.fillStyle = s.w === 2 ? '#fff' : '#0A0A12'; c.fillText(s.w, x, y + 1); }
      c.font = '400 16px ' + FAM; c.fillStyle = '#A9ACC4'; c.fillText('Größte Zahl', 200, 640); c.font = '300 40px ' + FAM; c.fillStyle = '#fff'; c.fillText(zahl(w.welle), 200, 674); fl.fx.malen(c, dt); hinweisText(c, t, 4, $('.pad') ? 'Gleiche Zahlen verschmelzen' : 'Wischen schiebt alle Steine', 216);
    }
  };
}

const ACTIONS = {
  tetris: [tetrisWelt, tetrisSpiel, 'Fallende Steine. Ziehen schiebt, Tippen dreht.', ''], mond: [mondWelt, mondSpiel, 'Irrgarten. Wischen lenkt den Mond.', ''], invasion: [invasionWelt, invasionSpiel, 'Weltraum. Ziehen steuert das Schiff.', ''],
  pong: [pongWelt, pongSpiel, 'Spielfeld. Ziehen steuert den Schläger.', ''], strasse: [strasseWelt, strasseSpiel, 'Sternenstraße. Tippen hüpft vor.', ''], zwei: [zweiWelt, zweiSpiel, 'Vier mal vier Felder. Wischen schiebt die Steine.', ''],
  flipper: [flipperWelt, flipperSpiel, 'Flippertisch. Links und rechts tippen bewegt die Hebel.', 'Zerschlage Kristalle, dann öffnet sich das Schwarze Loch.'], jagd: [jagdWelt, jagdSpiel, 'Weltraum. Mit dem Finger ziehen steuert das Schiff.', 'Ziehen steuert, geschossen wird von allein.'],
  bloecke: [bloeckeWelt, bloeckeSpiel, 'Kristalle. Mit dem Finger ziehen steuert den Schläger.', 'Räum alle Kristalle ab.'], schlange: [schlangeWelt, schlangeSpiel, 'Weltraum. Wischen lenkt den Kometen.', 'Sammle Sterne. Dein Schweif und die Löcher sind gefährlich.'],
  takt: [taktWelt, taktSpiel, 'Griffbrett. Tippe in die Bahn, wenn ein Stein unten ankommt.', 'Tippe, wenn die Steine unten ankommen.'], folge: [folgeWelt, folgeSpiel, 'Vier Planeten zum Nachtippen.', 'Merk dir die Reihenfolge.'] };
const GENAU = 2;   // Bildpunkte je Spielpunkt
// ----- Musik zu den Spielen: auf dem Gerät berechnet, nichts wird geladen. Jede Zeile ist ein kleines Stück -----
let musikAn = merk.musik !== false;
// t: Tempo, a: Akkorde als Grundton und Moll, s: Schritte je Takt für Bass, Bassdrum, Snare und Becken, r: Rhythmus der Melodie, f: Klang
const MUSIK = {
  tetris: { t: 138, folge: 1, a: ['Am', 'Am', 'E', 'Am', 'Dm', 'C', 'E', 'Am'], b: 'x.o.x.o.x.o.x.o.', k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', f: 'square', mel: 'e5:4 b4:2 c5:2 d5:4 c5:2 b4:2 a4:4 a4:2 c5:2 e5:4 d5:2 c5:2 b4:6 c5:2 d5:4 e5:4 c5:4 a4:4 a4:8 -:2 d5:4 f5:2 a5:4 g5:2 f5:2 e5:6 c5:2 e5:4 d5:2 c5:2 b4:4 b4:2 c5:2 d5:4 e5:4 c5:4 a4:4 a4:8' },
  mond: { t: 128, folge: 1, saat: 5, a: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'], b: 'x..x..x.x..x..x.', k: 'x.....x...x.....', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', r: 'x.xx.x.xx.x.x...', f: 'square' },
  invasion: { t: 116, folge: 1, saat: 11, a: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'Am', 'B'], b: 'x...x...x...x...', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...xx', r: 'x.....x.x.......', f: 'sawtooth', dunkel: 1 },
  pong: { t: 122, folge: 1, saat: 3, a: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'], b: '..x...x...x...x.', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', r: 'x..x..x...x..x..', f: 'triangle' },
  strasse: { t: 132, folge: 1, saat: 21, a: ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D'], b: 'x...o...x...o...', k: 'x.......x.x.....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', r: 'x.x.xx.xx.x.x...', f: 'triangle' },
  zwei: { t: 84, saat: 8, a: ['Fj', 'Em', 'Am', 'G', 'Fj', 'C', 'Dm', 'G'], b: 'x.........x.....', k: 'x.........x.....', s: '........x.......', h: '..x...x...x...x.', r: 'x.....x...x.....', f: 'sine', leise: 1 },
  flipper: { t: 134, saat: 14, a: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'], b: 'x.xx.xx.x.xx.xx.', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', r: 'x..x..x.x..x....', f: 'sawtooth' },
  jagd: { t: 142, folge: 1, saat: 17, a: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A'], b: 'xxoxxxoxxxoxxxox', k: 'x...x...x...x.x.', s: '....x.......x...', h: '..x...x...x...x.', r: 'x..x..x.....x.x.', f: 'sawtooth' },
  bloecke: { t: 118, folge: 1, saat: 26, a: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B'], b: 'x..x..x...x.x...', k: 'x..x......x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', r: 'x...x.x...x.x...', f: 'triangle' },
  schlange: { t: 104, saat: 31, a: ['Am', 'Em', 'F', 'C', 'Am', 'Em', 'Dm', 'E'], b: 'x.....x.x.......', k: 'x.........x.....', s: '....x.......x...', h: '..x...x...x...x.', r: 'x.x...x...x.x...', f: 'triangle', leise: 1 }
};
const HALB = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, hzVon = (n) => 440 * Math.pow(2, (n - 69) / 12);
function stueck(m) {
  const akk = m.a.map((x) => { const g = HALB[x[0].toLowerCase()] + (x[1] === 'b' ? -1 : 0), moll = x.endsWith('m'); return [g, g + (moll ? 3 : 4), g + 7, x.endsWith('j') ? g + 11 : g + 12]; }), mel = {};
  if (m.mel) { let p = 0; for (const x of m.mel.split(' ')) { const [n, l] = x.split(':'); if (n !== '-') mel[p] = [HALB[n[0]] + 12 * (+n[1] + 1), +l]; p += +l; } }
  else {
    // Ein Motiv, seine Antwort, ein Mittelteil und wieder das Motiv: so bleibt es im Ohr
    const z = RAND(m.saat * 7919), form = Array.from({ length: 3 }, () => Array.from({ length: 32 }, () => z())); for (let t = 0; t < 16; t++) { const teil = [0, 0, 1, 0][t >> 2], a = akk[t % 8], v = form[teil]; let alt = 74; for (let i = 0; i < 16; i++) { if (m.r[i] !== 'x' || (t % 4 === 3 && i > 9)) continue; const q = v[(t % 2) * 16 + i], wahl = a.flatMap((n) => [n + 60, n + 72]).filter((n) => Math.abs(n - alt) < 10); let n = wahl.length ? wahl[Math.floor(q * wahl.length)] : a[0] + 72; if (i % 4 && q > .8) n = n + (q > .9 ? 2 : -2); alt = n; let l = 1; while (i + l < 16 && m.r[i + l] !== 'x' && l < 4) l++; mel[t * 16 + i] = [n, l]; } }
  }
  return { akk, mel, takte: m.mel ? 8 : 16 };
}
// Alle Noten eines Stücks, Schritt für Schritt: [0 Note | 1 Becken und Snare | 2 Bassdrum, Tonhöhe, Länge, Klang, Lautstärke, ab Schritt]
const WELLEN = ['square', 'sawtooth', 'triangle', 'sine'];
function noten(m) {
  const s = stueck(m), GL = { square: .1, sawtooth: .095, triangle: .3, sine: .3 }[m.f], n2 = WELLEN.indexOf(m.f); if (m.fertig) return m.fertig;
  return (m.fertig = Array.from({ length: s.takte * 16 }, (_, i) => {
    const k = i % 16, a = s.akk[(i >> 4) % s.akk.length], da = s.mel[i], l = []; if (m.b[k] !== '.') l.push([0, a[0] + (m.b[k] === 'o' ? 48 : 36), 1.7, 2, .5, 0]); if (da) l.push([0, da[0], da[1], n2, GL, m.mel ? 0 : 32]);
    if (k % 2 === 0 && !m.leise) l.push([0, a[[0, 2, 1, 3][(k >> 1) % 4]] + 60, 1.2, 2, .1, 64]); if (m.leise && k === 0) a.forEach((n) => l.push([0, n + 60, 14, 3, .075, 0]));
    if (m.k[k] === 'x') l.push([2, 1, 1, 3, .75, 0]); if (m.s[k] === 'x') l.push([1, 1400, .045, 0, m.leise ? .12 : .3, 16]); if (m.h[k] === 'x') l.push([1, 7000, .014, 0, m.leise ? .04 : .08, 0]); return l;
  }));
}
const tempoVon = (m, w, start) => 1 + (m && m.folge ? Math.min(.3, Math.max(0, w.welle - start) * .025) : 0);
let spielMusik = null, rausch = null;
function musikStopp(weich) { if (!spielMusik) return; const x = spielMusik; spielMusik = null; clearInterval(x.uhr); try { x.laut.gain.cancelScheduledValues(klang.currentTime); x.laut.gain.setTargetAtTime(0, klang.currentTime, weich ? .25 : .04); setTimeout(() => { try { x.laut.disconnect(); } catch (e) {} }, weich ? 1600 : 400); } catch (e) {} }
function musikStart(art, w) {
  musikStopp(); fl.start = fl.start || w.welle || 1;
  const m = MUSIK[art], start = fl.start; if (!m || !musikAn || tools.musik()) return; try { tonAuf(); } catch (e) { return; }
  const K = klang, laut = K.createGain(), weich = K.createBiquadFilter(), s = noten(m); weich.type = 'lowpass'; weich.frequency.value = m.dunkel ? 2300 : m.leise ? 2800 : 4200; laut.gain.value = 0; weich.connect(laut); laut.connect(K.destination);
  if (!rausch) { rausch = K.createBuffer(1, 8820, 44100); const r = rausch.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; }
  const x = spielMusik = { laut, uhr: 0 }; let i = 0, wann = 0, pegel = -1;
  const note = (n, t, l, f, g) => { const o = K.createOscillator(), h = K.createGain(); o.type = f; o.frequency.value = hzVon(n); h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(g, t + .008); h.gain.setTargetAtTime(g * .55, t + .02, .08); h.gain.setTargetAtTime(0, t + l * .85, .035); o.connect(h); h.connect(weich); o.start(t); o.stop(t + l + .22); };
  const zisch = (t, g, l, hz) => { const q = K.createBufferSource(), h = K.createGain(), p = K.createBiquadFilter(); q.buffer = rausch; p.type = 'highpass'; p.frequency.value = hz; h.gain.setValueAtTime(g, t); h.gain.setTargetAtTime(0, t, l); q.connect(p); p.connect(h); h.connect(laut); q.start(t); q.stop(t + .19); };
  const wumm = (t) => { const o = K.createOscillator(), h = K.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + .1); h.gain.setValueAtTime(.75, t); h.gain.setTargetAtTime(0, t + .03, .05); o.connect(h); h.connect(laut); o.start(t); o.stop(t + .3); };
  x.uhr = jede(() => {
    if (!fl || fl.w !== w || w.aus) return musikStopp(true); if (document.hidden || K.state !== 'running') { wann = 0; return; }
    const p = ton && !tonZu ? m.leise ? .26 : .3 : 0; if (p !== pegel) { pegel = p; laut.gain.setTargetAtTime(p, K.currentTime, .15); } if (tonZu) { wann = 0; return; }
    if (wann < K.currentTime) wann = K.currentTime + .06; const sch = 15 / (m.t * tempoVon(m, w, start));
    while (wann < K.currentTime + .28) { for (const e of s[i % s.length]) { if (i < e[5]) continue; if (e[0] === 0) note(e[1], wann, e[2] * sch, WELLEN[e[3]], e[4]); else if (e[0] === 1) zisch(wann, e[4], e[2], e[1]); else wumm(wann); } wann += sch; i++; }
  }, 80);
}
// ----- Ton, Stimme und Musik, auch mitten in der Runde. Geschicklichkeitsspiele warten so lange -----
let tonZu = false;
function tonAuswahl() { $('#tonGeht').checked = ton; $('#tonSpricht').checked = d.stimme; $('#tonMusik').checked = musikAn; $('#tonMusik').parentNode.hidden = !MUSIK[art]; tonZu = true; $('#tonWahl').hidden = false; $('#tonGeht').focus({ preventScroll: true }); }
function tonSchliessen() { tonZu = false; $('#tonWahl').hidden = true; if (fl) { fl.letzter = 0; anlauf(); } }
// Nach einer Unterbrechung zählt das Spiel kurz herunter, statt sofort weiterzulaufen
function anlauf() { if (fl && AKTION[fl.art] && !['takt', 'zwei', 'folge'].includes(fl.art) && !fl.w.aus && fl.w.zeit > .5) { fl.weiter = performance.now() + 2100; fl.finger.clear(); } }
$('#tonWahl').onclick = (e) => { if (e.target.id === 'tonWahl' || e.target.closest('#tonFertig')) tonSchliessen(); };
an(document, 'keydown', (e) => { if (e.key === 'Escape' && tonZu) tonSchliessen(); });
$('#tonGeht').onchange = (e) => { ton = e.target.checked; merke({ ton: ton ? 'an' : 'aus' }); if (liedTon) liedTon.laut.gain.value = ton ? .95 : 0; tonKnopf(); if (ton) pling(700, .15); };
$('#tonSpricht').onchange = (e) => tun({ action: 'set', stimme: e.target.checked });
$('#tonMusik').onchange = (e) => { $('#musikAn').checked = e.target.checked; $('#musikAn').onchange(e); if (!fl || !AKTION[art] || art === 'takt') return; if (!musikAn) musikStopp(true); else if (!fl.w.aus) musikStart(art, fl.w); };
function aktion(g) {
  const [welt, zeichner, label] = ACTIONS[g.art], w = welt(undefined, g.art === 'takt' ? g.v.stufe : d.stufe);
  ein($('#auftrag')).html = `<b id="flPunkte">0</b><span id="flZiel" class="leise">Artemis’ Ziel: ${zahl(g.ziel)}${g.rekord ? ` · Rekord: ${zahl(g.rekord)}` : ''}</span>`;
  ein($('#platz')).html = `<canvas class="tisch" width="${400 * GENAU}" height="${720 * GENAU}" aria-label="${label}"></canvas>`;
  const cv = $('#platz canvas'), cx = cv.getContext('2d', { alpha: false }), fest = document.createElement('canvas'); fest.width = 400 * GENAU; fest.height = 720 * GENAU; const f = fest.getContext('2d'); f.scale(GENAU, GENAU);
  fl = { id: g.id, art: g.art, w, ziel: g.ziel, finger: new Map(), kraft: 0, letzter: 0, rest: 0, zeigt: -1, gemeldet: '', fx: wirkung() };
  const spiel = fl.spiel = zeichner(w, f);
  const lauf = (z) => {
    if (!fl || fl.w !== w) return;
    if (tonZu && fl.art !== 'takt') { fl.letzter = z; return requestAnimationFrame(lauf); }
    if (fl.weiter > performance.now()) { fl.letzter = z; for (const v of fl.finger.values()) v.dx = v.dy = 0; cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(fest, 0, 0); cx.scale(2, 2); cx.textBaseline = 'middle'; spiel.malen(cx, 0); const r = (fl.weiter - performance.now()) / 700, n = Math.ceil(r); satzMitte(cx, String(n), 210, .35 + (r - n + 1) * .65, 96); if (fl.zaehl !== n) { fl.zaehl = n; pling(n === 1 ? 880 : 587, .12); } return requestAnimationFrame(lauf); }
    const dt = Math.min(.05, (z - (fl.letzter || z)) / 1000); fl.letzter = z;
    padSchritt(dt); spiel.rechnen(dt);
    for (const e of w.ev.splice(0)) { const k = typeof e === 'string' ? { art: e } : e; if (TON[k.art] && g.art !== 'takt') pling(...TON[k.art]); spiel.ereignis(k); }
    if (fl.zeigt !== w.punkte) { fl.zeigt = w.punkte; $('#flPunkte').textContent = zahl(w.punkte); if (w.punkte >= fl.ziel && !fl.da) { fl.da = true; $('#flZiel').textContent = 'Artemis’ Ziel geschafft!'; auge.blinz = .3; } }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(fest, 0, 0); cx.scale(2, 2); cx.textBaseline = 'middle'; spiel.malen(cx, dt); if (!w.aus) requestAnimationFrame(lauf);
  };
  requestAnimationFrame(lauf); tonKnopf(); padBauen(); musikStart(g.art, w);
}
// ----- Gamepad: Im Querformat liegen links und rechts Tasten, die zum Spiel passen -----
const quer = matchMedia('(orientation:landscape) and (max-height:560px)'), PFEIL = (w) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${w}deg)"><path d="M12 6l7 10H5z" fill="currentColor"/></svg>`;
const knuppel = '<div class="stick" data-p="stick"><i></i></div>', taste = (p, k, f, t, name) => `<button type="button" class="${k}" data-p="${p}" style="--f:${f}" aria-label="${name}">${t || ''}</button>`;
const KREUZ = `<div class="kreuz" data-p="kreuz">${[[0, 'oben'], [90, 'rechts'], [180, 'unten'], [270, 'links']].map(([w, n]) => `<i class="${n}">${PFEIL(w)}</i>`).join('')}</div>`;
const PADS = {
  flipper: () => [taste('l', 'hebel', F5.tuerkis, PFEIL(-90), 'Linker Hebel') + '<small>Halten und loslassen schießt die Kugel ab</small>', taste('r', 'hebel', F5.rosa, PFEIL(90), 'Rechter Hebel')],
  jagd: () => [knuppel + '<small>Steuern</small>', taste('feuer', 'rund', F5.rosa, 'Feuer', 'Feuer')],
  bloecke: () => [knuppel + '<small>Schläger</small>', taste('start', 'rund', F5.gelb, 'Start', 'Kugel starten')],
  tetris: () => [KREUZ + '<small>Schieben, unten schneller</small>', `<div class="paarweg">${taste('k-fall', 'rund klein', F5.gelb, 'Fallen', 'Fallen lassen')}${taste('k-dreh', 'rund', F5.rosa, 'Drehen', 'Drehen')}</div>`],
  mond: () => [KREUZ, KREUZ], strasse: () => [KREUZ, KREUZ], zwei: () => [KREUZ, KREUZ],
  invasion: () => [knuppel + '<small>Steuern</small>', taste('feuer', 'rund', F5.rosa, 'Feuer', 'Feuer')],
  pong: () => [knuppel + '<small>Schläger</small>', taste('start', 'rund', F5.gelb, 'Start', 'Aufschlag')],
  schlange: () => [`<div class="kreuz" data-p="kreuz">${[[0, 'oben'], [90, 'rechts'], [180, 'unten'], [270, 'links']].map(([w, n]) => `<i class="${n}">${PFEIL(w)}</i>`).join('')}</div>`, `<div class="kreuz" data-p="kreuz">${[[0, 'oben'], [90, 'rechts'], [180, 'unten'], [270, 'links']].map(([w, n]) => `<i class="${n}">${PFEIL(w)}</i>`).join('')}</div>`],
  folge: () => ['<small>Merk dir die Reihenfolge und drück sie nach</small>', `<div class="raute">${[[0, 'oben', F5.blau, 'Oben'], [1, 'rechts', F5.rosa, 'Rechts'], [2, 'unten', F5.gelb, 'Unten'], [3, 'links', F5.tuerkis, 'Links']].map(([i, k, f, n]) => taste('f' + i, k, f, '', n)).join('')}</div>`],
  takt: (n) => { const F = n === 3 ? [F5.tuerkis, F5.rosa, F5.gelb] : [F5.tuerkis, F5.rosa, F5.gelb, F5.blau], t = F.map((f, i) => taste('t' + i, 'bund', f, '', `Bahn ${i + 1}`)); return [`<div class="buende">${t.slice(0, 2).join('')}</div>`, `<div class="buende">${t.slice(2).join('')}</div>`]; }
};
let padN = 0;
function padBauen() {
  W.querySelectorAll('.pad').forEach((p) => p.remove()); const an = quer.matches && !!fl && !!AKTION[art] && !!$('#platz canvas.tisch'); $('#spiel').classList.toggle('mitpad', an);
  if (fl) { for (const [k, v] of fl.finger) { fl.finger.delete(k); if (fl.spiel && fl.spiel.los) fl.spiel.los(v); } fl.stick = null; fl.w.hand = an && (art === 'jagd' || art === 'invasion') ? 0 : undefined; if (fl.w.druecke) fl.w.druecke(0, 0); } if (!an) return;
  padN = fl.w.bahnen || 0; PADS[art](padN).forEach((h, i) => { const p = document.createElement('div'); p.className = 'pad ' + (i ? 'rechts' : 'links'); ein(p).html = h; $('#platz')[i ? 'after' : 'before'](p); });
}
an(quer, 'change', () => padBauen());
const stickZug = (e, t) => { const b = t.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / (R * .72), y = (e.clientY - b.top - R) / (R * .72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } fl.stick = l < .12 ? { x: 0, y: 0 } : { x, y }; t.firstChild.style.transform = `translate(${x * R * .5}px,${y * R * .5}px)`; };
const kreuzZug = (e, t) => { const b = t.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; if (Math.hypot(x, y) < 12) return; const q = Math.abs(x) > Math.abs(y), k = q ? x > 0 ? 'rechts' : 'links' : y > 0 ? 'unten' : 'oben'; if (t.dataset.an === k) return; t.dataset.an = k; const z = { oben: [0, -1], unten: [0, 1], links: [-1, 0], rechts: [1, 0] }[k]; if (fl.w.druecke && k !== 'oben') fl.w.druecke(...z); else fl.w.lenke(...z); };
const padFinger = new Map();
$('#spiel').addEventListener('pointerdown', (e) => {
  const t = e.target.closest('[data-p]'); if (!t || !flAn()) return; e.preventDefault(); const p = t.dataset.p, v = { p, t }; padFinger.set(e.pointerId, v); t.classList.add('an'); try { if (t.hasPointerCapture(e.pointerId)) t.releasePointerCapture(e.pointerId); } catch (x) {}
  if (p === 'stick') { stickZug(e, t); if (art === 'bloecke' && fl.w.haelt === false) return; } else if (p === 'kreuz') { t.dataset.an = ''; kreuzZug(e, t); }
  else if (p === 'l' || p === 'r') fl.finger.set(e.pointerId, { s: p === 'l' ? -1 : 1, taste: true }); else if (p === 'feuer') fl.w.hand = 1; else if (p[0] === 'k') fl.w.knopf(p.slice(2), true); else if (p === 'start') { if (fl.w.haelt) fl.spiel.tipp({}); }
  else if (p[0] === 'f') fl.w.tipp(+p[1]); else if (p[0] === 't') { const f = { s: +p[1], taste: true, ts: e.timeStamp }; v.x = e.clientX; fl.finger.set(e.pointerId, f); fl.spiel.tipp(f); }
});
an(window, 'pointermove', (e) => { const v = padFinger.get(e.pointerId); if (!v || !fl) return; if (v.p === 'stick') stickZug(e, v.t); else if (v.p === 'kreuz') kreuzZug(e, v.t); else if (v.p[0] === 't' && fl.spiel.zieh) { const f = fl.finger.get(e.pointerId), t = document.elementFromPoint(e.clientX, e.clientY), n = t && t.closest && t.closest('[data-p]'), dx = e.clientX - v.x; v.x = e.clientX; if (!f) return; const b = n && n.dataset.p[0] === 't' ? +n.dataset.p[1] : null; if (fl.spiel.zieh(f, b === f.bahn ? null : b, dx, e.timeStamp) && n !== v.t) { v.t.classList.remove('an'); v.t = n; n.classList.add('an'); } } });
for (const n of ['pointerup', 'pointercancel']) an(window, n, (e) => { const v = padFinger.get(e.pointerId); if (!v) return; padFinger.delete(e.pointerId); if ([...padFinger.values()].some((q) => q.t === v.t)) return; v.t.classList.remove('an'); if (v.p === 'kreuz') { v.t.dataset.an = ''; if (fl && fl.w.druecke) fl.w.druecke(0, 0); } if (v.p === 'stick') { v.t.firstChild.style.transform = ''; if (fl) fl.stick = null; } if (v.p === 'feuer' && fl) fl.w.hand = 0; });
// Der Knüppel wirkt wie ein Finger, der gleichmäßig zieht. Kleine Ausschläge steuern feiner
function padSchritt(dt) {
  if (fl.w.bahnen && fl.w.bahnen !== padN && $('.pad')) padBauen(); if (!fl.stick) { fl.finger.delete('stick'); return; }
  const k = (v) => v * Math.abs(v) * .6 + v * .4, s = art === 'bloecke' ? 640 : art === 'pong' ? 760 : 520; fl.finger.set('stick', { s: 0, dx: k(fl.stick.x) * s * dt || 1e-6, dy: art === 'jagd' ? k(fl.stick.y) * s * dt : 0 });
}
const augeMalen = (c, x, y, r) => c.drawImage(augeCv, x - r * 1.5, y - r * 1.5, r * 3, r * 3);

// ----- Gemeinsames für die neuen Geschicklichkeitsspiele -----
const rahmen = (f, k) => neon(f, (c) => { if (c.roundRect) c.roundRect(6, 6, 388, 708, 26); else c.rect(6, 6, 388, 708); }, k, 2.6);
const satzMitte = (c, s, y, a, g) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.textAlign = 'center'; c.font = `500 ${g || 26}px ${TITEL}`; c.lineWidth = 6; c.strokeStyle = 'rgba(3,4,11,.8)'; c.lineJoin = 'round'; c.strokeText(s, 200, y, 340); c.fillStyle = c.strokeStyle = '#fff'; c.fillText(s, 200, y, 340); c.lineWidth = .7; c.strokeText(s, 200, y, 340); c.globalAlpha = 1; };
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
      if (e.art === 'schuss') bis = Math.min(bis, w.zeit + .3);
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
const taktZiel = (n, stufe) => Math.max(500, Math.round(n * { noob: 18, rookie: 22, amateur: 25, pro: 27, hero: 29 }[stufe] / 100) * 100);
// Rechnet im Hintergrund, damit nichts ruckelt. Geht das nicht, dann eben hier
function faden(fn) {
  let a = null, nr = 0; const offen = new Map(), hier = (o) => { try { o.ja(fn(...o.x)); } catch (e) { o.nein(e); } };
  try {
    a = new Worker(new URL('./takt-worker.js', import.meta.url), { type: 'module' });
    a.onmessage = (e) => { const o = offen.get(e.data[0]); offen.delete(e.data[0]); if (o) { if (e.data[1]) o.ja(e.data[1]); else o.nein(new Error(e.data[2])); } };
    a.onerror = () => { a = null; for (const o of offen.values()) hier(o); offen.clear(); };
  } catch (e) { a = null; }
  return { rufen: (...x) => new Promise((ja, nein) => { const o = { ja, nein, x }; if (!a) return hier(o); offen.set(++nr, o); a.postMessage([nr, fn.name, x]); }), zu: () => { if (a) a.terminate(); a = null; } };
}
// Für das Zuhören reichen 22 kHz, aufgeteilt in Mitte und Seite
function taktKlein(b, bis) {
  const r = b.sampleRate, t = Math.max(1, Math.round(r / 22050)), n = Math.floor(Math.min(b.length, bis * r) / t), l = b.getChannelData(0), q = b.numberOfChannels > 1 ? b.getChannelData(1) : null, m = new Float32Array(n), s = new Float32Array(n);
  for (let i = 0, k = 0; i < n; i++) { let x = 0, y = 0; for (let j = 0; j < t; j++, k++) { const c = l[k], e = q ? q[k] : c; x += c + e; y += c - e; } m[i] = x / t / 2; s[i] = y / t / 2; }
  return [m, s, r / t];
}
let taktInstr = ['gitarre', 'bass', 'schlagzeug'].includes(merk.instr) ? merk.instr : 'gitarre';
// Ein Stein wie auf der großen Bühne: dunkler Fuß mit Metallrand, farbiger Körper, helle Kappe.
// art 1: Lauf (leuchtet, zum Wischen), 2: Stern, 3: beides
function taktStein(q, art, mix) {
  var k = document.createElement('canvas'), c = k.getContext('2d'), v, i, r, hop = art & 1, stern = art & 2; k.width = 220; k.height = 150; c.translate(110, 80); c.lineJoin = 'round';
  var oval = function(y, a, b) { c.beginPath(); c.ellipse(0, y, a, b, 0, 0, 7); }, zack = function(y, a, n) { c.beginPath(); for (i = 0; i < 10; i++) { r = i % 2 ? a * .54 : a; c.lineTo(Math.cos(i / 5 * Math.PI - Math.PI / 2) * r, y + Math.sin(i / 5 * Math.PI - Math.PI / 2) * r * n); } c.closePath(); };
  c.shadowColor = hop ? '#fff' : q; c.shadowBlur = hop ? 26 : 16; if (stern) zack(10, 100, .56); else oval(10, 86, 40); c.fillStyle = '#080A14'; c.fill(); c.shadowBlur = 0;
  v = c.createLinearGradient(0, -30, 0, 50); v.addColorStop(0, '#fff'); v.addColorStop(.45, '#8E93A8'); v.addColorStop(1, '#30333F'); c.strokeStyle = hop ? '#fff' : v; c.lineWidth = hop ? 4 : 7; c.stroke();
  v = c.createRadialGradient(0, -14, 4, 0, 4, 76); v.addColorStop(0, mix(q, .6)); v.addColorStop(.5, q); v.addColorStop(1, mix(q, -.55)); c.fillStyle = v; if (stern) zack(3, 84, .54); else oval(3, 70, 31); c.fill();
  oval(-2, hop ? 47 : 36, hop ? 20 : 15); c.fillStyle = mix(q, -.5); c.fill(); v = c.createLinearGradient(0, -26, 0, 12); v.addColorStop(0, '#fff'); v.addColorStop(1, hop ? mix(q, .85) : mix(q, .55)); oval(-8, hop ? 44 : 33, hop ? 18 : 13); c.fillStyle = v; if (hop) { c.shadowColor = '#fff'; c.shadowBlur = 18; } c.fill(); c.shadowBlur = 0;
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 3, 62, 26, 0, 3.5, 5.9); c.stroke(); return k;
}
function taktSpiel(w, f) {
  const B = w.bahnen, C = B === 3 ? [F5.tuerkis, F5.rosa, F5.gelb] : [F5.tuerkis, F5.rosa, F5.gelb, F5.blau], OBEN = 128, L = 578, BR = 384 / B, E0 = .3, VOR = { noob: 2.6, rookie: 2.3, amateur: 2.05, pro: 1.8, hero: 1.55 }[w.stufe], puls = Array(B).fill(0), druck = Array(B).fill(0), eigen = d.spiel.v.richtung === 'eigen', id = fl.id;
  // Echte Perspektive: Ein Stein, der doppelt so weit weg ist, ist halb so groß
  const eng = (y) => Math.min(1, E0 + (1 - E0) * (y - OBEN) / (L - OBEN)), X = (u, y) => 200 + (8 + u * BR - 200) * eng(y), hoehe = (k) => k > 1 ? L + (L - OBEN) * (k - 1) * 2.4 : OBEN + (L - OBEN) * (1 / (1 + (1 - k) * (1 / E0 - 1)) - E0) / (1 - E0);
  let stand = 'laden', band = null, stumm = false, wieder = 0, zi = 0, urteil = '', bis = 0, farbe = '#fff', beat = 0, urteilB = 0, zeiger = .55, malPuls = 0, laedt = false, text = 'Artemis hört das Lied an';
  const instr = d.spiel.v.instr || 'gitarre', RATE = klang.sampleRate, STUECK = 344 * 1024, RAND = 16 * 1024, DAUER = STUECK / RATE, stuecke = []; let teile = 0;
  himmel(f, 200, 58);
  // Das Griffbrett: dunkles Holz, das in die Tiefe läuft, mit Saiten aus Metall und leuchtenden Kanten
  const flaeche = (c, u, v, y1, y2) => { c.beginPath(); c.moveTo(X(u, y1), y1); c.lineTo(X(v, y1), y1); if (y2 > L) { c.lineTo(X(v, L), L); c.lineTo(X(v, L), y2); c.lineTo(X(u, L), y2); c.lineTo(X(u, L), L); } else { c.lineTo(X(v, y2), y2); c.lineTo(X(u, y2), y2); } c.closePath(); };
  { const v = f.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, 'rgba(5,6,14,.15)'); v.addColorStop(.18, 'rgba(8,9,20,.92)'); v.addColorStop(1, 'rgba(15,16,32,.97)'); f.fillStyle = v; flaeche(f, 0, B, OBEN, 714); f.fill(); f.save(); f.clip(); f.lineWidth = 1; for (let i = 0; i < 46; i++) { const u = Math.random() * B; f.strokeStyle = `rgba(150,160,220,${.02 + Math.random() * .035})`; f.beginPath(); f.moveTo(X(u, OBEN), OBEN); f.lineTo(X(u + (Math.random() - .5) * .05, L), L); f.stroke(); } f.restore(); }
  for (let i = 0; i < B; i++) {
    let v = f.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, hexa(C[i], 0)); v.addColorStop(.55, hexa(C[i], .03)); v.addColorStop(1, hexa(C[i], .2)); f.fillStyle = v; flaeche(f, i, i + 1, OBEN, L); f.fill();
    v = f.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, 'rgba(200,205,230,0)'); v.addColorStop(.3, 'rgba(200,205,230,.35)'); v.addColorStop(1, 'rgba(235,238,255,.75)'); f.fillStyle = v; f.beginPath(); f.moveTo(X(i + .5, OBEN) - .4, OBEN); f.lineTo(X(i + .5, OBEN) + .4, OBEN); f.lineTo(X(i + .5, L) + 1.5, L); f.lineTo(X(i + .5, L) - 1.5, L); f.fill();
    if (i) { v = f.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,.14)'); f.strokeStyle = v; f.lineWidth = 1; f.beginPath(); f.moveTo(X(i, OBEN), OBEN); f.lineTo(X(i, L), L); f.lineTo(X(i, L), 714); f.stroke(); }
  }
  const kante = (c, farbe, hell) => { for (const u of [0, B]) for (const [b, a] of [[13, .08], [6, .22], [2.4, 1]]) { const v = c.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, hexa(farbe, 0)); v.addColorStop(.25, hexa(farbe, a * hell)); v.addColorStop(1, hexa(farbe, a * hell)); c.strokeStyle = v; c.lineWidth = b; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(u, OBEN), OBEN); c.lineTo(X(u, L), L); c.lineTo(X(u, L), 712); c.stroke(); } };
  kante(f, F5.flieder, 1);
  const rund = (c, x, y, b, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x - b / 2, y - h / 2, b, h, r); else c.rect(x - b / 2, y - h / 2, b, h); };
  // Steine einmal zeichnen, danach nur kopieren. Bei Sternenkraft wird alles eisblau
  const EIS = mix(F5.tuerkis, .35), steine = {}, stein = (b, art) => { const k = w.brennt ? 9 : b, n = k * 4 + art; return steine[n] || (steine[n] = taktStein(k === 9 ? EIS : C[b], art, mix)); };
  // Die Greiftasten: ein Metallring, in dem der farbige Kopf hoch- und runtergeht
  const RING = C.map((q) => { const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = 220; k.height = 130; c.translate(110, 65); const v = c.createLinearGradient(0, -44, 0, 44); v.addColorStop(0, '#5C6078'); v.addColorStop(.5, '#C9CDE0'); v.addColorStop(1, '#3A3D4E'); c.shadowColor = q; c.shadowBlur = 18; c.beginPath(); c.ellipse(0, 0, 92, 44, 0, 0, 7); c.fillStyle = v; c.fill(); c.shadowBlur = 0; c.beginPath(); c.ellipse(0, 1, 80, 36, 0, 0, 7); c.fillStyle = mix(q, -.15); c.fill(); c.beginPath(); c.ellipse(0, 3, 68, 29, 0, 0, 7); c.fillStyle = '#05060E'; c.fill(); return k; });
  // Kleine Bilder für die Anzeige: Stern und Flamme
  const stern5 = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
  let flammen = [], blitz = 0, ansage = '', ansageBis = 0, wackelAlt = 0, wackelZeit = 0, schluss = 0, jubelte = 0, laufTipp = 0;
  const sag = (s, z) => { ansage = s; ansageBis = performance.now() + (z || 1700); };
  const aktiv = () => !!fl && fl.w === w && !w.aus, warten = (ms) => new Promise((ja) => setTimeout(ja, ms));
  const uhr = () => band && klang.state === 'running' ? (klang.currentTime - band.start) - Math.max(0, Math.min(.3, klang.outputLatency || klang.baseLatency || 0)) - versatz : null;
  // Woher die Musik kommt: ein Lied, das hier zerlegt wird, oder Artemis’ eigenes Stück
  const lied = async () => {
    const b = await tonHolen(id, 0), L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, ohr = faden(taktHoeren), messer = faden(taktTrennen); let mi = 0, se = 0, roh = false; fl.zu = () => { ohr.zu(); messer.zu(); };
    for (let i = 0; i < b.length; i += 37) { mi += Math.abs(L[i] + R[i]); se += Math.abs(L[i] - R[i]); } const breit = se > mi * .1;
    const ganz = b.duration < 70, lang = ganz ? null : ohr.rufen(...taktKlein(b, 48), w.stufe, instr), fein = (s) => { taktFein(s.noten, w.stufe, instr, s.bahnen); s.dauer = b.duration; return s; }, alles = async () => fein(await ohr.rufen(...taktKlein(b, 1e9), w.stufe, instr));
    return { teile: Math.ceil(b.length / STUECK), dauer: b.duration, erste: async () => { return lang ? fein(await lang) : alles(); }, alles: ganz ? null : alles,
      hol: async (i, eilt) => {
        const nur = () => ({ rl: L.slice(i * STUECK, (i + 1) * STUECK), rr: R.slice(i * STUECK, (i + 1) * STUECK) }); if (roh || eilt) return nur();
        const l = new Float32Array(STUECK + 2 * RAND), r = new Float32Array(STUECK + 2 * RAND), von = i * STUECK - RAND, a = Math.max(0, von), e = Math.min(b.length, von + l.length); l.set(L.subarray(a, e), a - von); r.set(R.subarray(a, e), a - von);
        const t = performance.now(); try { const x = await messer.rufen(l, r, RATE, instr, breit, RAND, STUECK); if (performance.now() - t > DAUER * 1000 * .75 && i) roh = true; return x; } catch (e) { return nur(); }
      } };
  };
  const eigenes = async () => { const f = faden(taktRiff), saat = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) / 9973, o = await f.rufen(w.stufe, instr, RATE, saat); f.zu(); taktFein(o.noten, w.stufe, instr, o.bahnen); const z = (k, i) => o[k].slice(i * STUECK, (i + 1) * STUECK); return { teile: Math.ceil(o.rl.length / STUECK), erste: async () => o, alles: null, hol: async (i) => ({ rl: z('rl', i), rr: z('rr', i), sl: z('sl', i), sr: z('sr', i) }) }; };
  const legen = (i, x) => { if (band) band.stueck(i, x.rl, x.rr, x.sl, x.sr); };
  const losHandy = () => {
    band = fl.band = taktBand(klang, klang.destination, RATE, STUECK, instr); band.laut.gain.value = ton ? 1 : 0; band.start = Math.ceil((klang.currentTime + 2.2) * RATE) / RATE; stuecke.forEach((x, i) => band.stueck(i, x.rl, x.rr, x.sl, x.sr)); w.zeit = -2.2; stand = 'an';
  };
  const nachlegen = (s) => { w.nachlegen(s, w.zeit < 34 && w.zeit > -3 ? 38 : w.zeit + 4); zi = 0; while (zi < w.noten.length && w.noten[zi].t + .06 < w.zeit) zi++; };
  const zielNeu = (s) => { fl.noten = s.noten.length; fl.ziel = taktZiel(fl.noten, w.stufe); $('#flZiel').textContent = `Artemis’ Ziel: ${zahl(fl.ziel)}`; };
  const laden = async () => {
    const da = (d.spiel && d.spiel.v.lieder || [])[0]; fl.titel = da ? da.a ? `${da.t}, ${da.a}` : da.t : 'Artemis’ Stück'; $('#satz').textContent = fl.titel;
    const q = eigen ? await eigenes() : await lied(); teile = q.teile; if (!aktiv()) return;
    const [erst, eins] = await Promise.all([q.erste(), q.hol(0)]); let s = erst; if (!aktiv()) return; stuecke[0] = eins;
    let alles = q.alles ? q.alles() : null; if (alles) alles.catch(() => {}); if (s.noten.length < 8 && alles) { s = await alles; alles = null; } if (!aktiv()) return; if (s.noten.length < 8) throw new Error('zu wenig');
    w.setzen(s); if (!alles) zielNeu(s);
    fl.lied = 0; losHandy(); if (!aktiv()) return;
    if (alles) alles.then((s) => { if (!aktiv()) return; nachlegen(s); zielNeu(s); }).catch(() => zielNeu(s));
    for (let i = 1; i < teile; i++) { while (aktiv() && i * DAUER - Math.max(0, w.zeit) > 22) await warten(300); if (!aktiv()) return; const x = await q.hol(i, i * DAUER < w.zeit + .3); if (!aktiv()) return; legen(i, x); }
  };
  const auf = (n, gut) => { stumm = false; wieder = 0; if (band) band.auf(gut, n && n.lang); }, zu = () => { if (stumm) return; stumm = true; if (band) band.zu(); };
  fl.stopp = () => { if (band) band.stopp(); if (fl.zu) fl.zu(); };
  const jubel = (s, l) => { if (performance.now() - jubelte < 1200) return; jubelte = performance.now(); if (band) band.jubel(s, l); };
  const wo = (v) => { if (v.taste) return [Math.min(B - 1, v.s), 0]; const u = Math.max(0, Math.min(B - .01, (v.cx - 8) / BR)), i = Math.floor(u); return [i, (u - i) * 2 - 1]; };
  const spaet = (ts) => fl.letzter ? Math.max(-.03, Math.min(.05, ((ts || performance.now()) - fl.letzter) / 1000)) : 0;
  return {
    tipp: (v) => {
      // Oben ist nichts zu greifen: Dort zündet ein Tipp die Sternenkraft. Im Querformat gilt das ganze Bild
      if (!v.taste && (v.cy < 340 || $('.pad'))) { v.oben = true; if (w.zuenden()) return; if (w.spielt && w.kraft < .5) sag('Triff ganze Sternreihen'); return; }
      const [b, r] = wo(v); v.bahn = b; puls[b] = Math.max(puls[b], .6); w.tipp(b, r, spaet(v.ts)); },
    // Finger rutscht: in leuchtende Steine hinein, oder er zieht am gehaltenen Ton
    zieh: (v, bahn, dx, ts) => {
      if (v.oben || v.bahn === undefined) return false; const haelt = w.haelt.some((n) => n.finger === v.bahn); if (haelt) w.wackel = Math.min(1, w.wackel + Math.abs(dx) * .03); const b = v.taste ? bahn : wo(v)[0]; if (b === null || b === undefined || b === v.bahn || (haelt && !w.kommtLauf(b))) return false;
      if (haelt) w.los(v.bahn); v.bahn = b; v.lauf = b; puls[b] = Math.max(puls[b], .35); w.wisch(b, spaet(ts)); return true;
    },
    los: (v) => { if (v.bahn === undefined) return; if (w.haelt.some((n) => n.finger === v.bahn && n.t + n.lang - w.zeit > .3)) zu(); w.los(v.bahn); },
    rechnen: (dt) => {
      if (stand === 'laden') { if (!laedt) { laedt = true; laden().catch((e) => { if (!fl || fl.w !== w) return; console.warn(e); w.aus = true; fl.stumm = true; if (fl.zu) fl.zu(); hinweis('Dieses Lied konnte das iPhone nicht lesen. Nimm bitte ein anderes.'); tun({ action: 'zug', zug: 'kaputt' }); }); } return; }
      const soll = uhr(); if (soll !== null) { const ab = soll - w.zeit - dt; w.schritt(Math.max(0, Math.abs(ab) > .06 ? soll - w.zeit : dt + ab * .12)); }
      // Wer einen Ton auslässt, hört sein Instrument nicht mehr, bis er wieder trifft
      while (zi < w.noten.length && w.noten[zi].t + .06 < w.zeit) { const n = w.noten[zi++]; if (!n.fertig && !(n.wer < 2 && instr !== 'schlagzeug')) zu(); }
      if (wieder && w.zeit > wieder) { wieder = 0; if (!stumm) { if (band) band.offen(); } }
      // Kommt länger kein Stein, spielt die Band allein weiter, auch bis zum Schluss des Liedes
      if (stumm && zi && w.zeit - w.noten[zi - 1].t > 1.5 && !(zi < w.noten.length && w.noten[zi].t - w.zeit < 3)) { stumm = false; if (band) band.offen(); }
      w.liegt = {}; for (let i = 0; i < B; i++) druck[i] = 0; for (const v of fl.finger.values()) if (v.bahn !== undefined) { druck[v.bahn] = 1; if (v.lauf === v.bahn) w.liegt[v.bahn] = 1; }
      w.wackel = w.haelt.length ? Math.max(0, w.wackel - dt * 2.2) : 0; { const q = Math.round(w.wackel * 3); if (band && Math.abs(w.wackel - wackelAlt) > .06) { wackelAlt = w.wackel; band.wackel(w.wackel); } }
      if (schluss && performance.now() - schluss > 2900 && !w.aus) { w.aus = true; w.ev.push({ art: 'aus' }); }
      beat = Math.max(0, beat - dt * 3.5);
      if (band && !w.aus) { const z = ton ? schluss && performance.now() - schluss > 1900 ? 0 : 1 : 0; band.laut.gain.value += (z - band.laut.gain.value) * Math.min(1, dt * 14); }
    },
    ereignis: (e) => {
      if (e.art === 'schlag') beat = 1;
      if (e.art === 'treffer') auf(w.haelt.find((n) => n.bahn === e.bahn) || { bahn: e.bahn }, e.gut);
      if (e.art === 'leer') { if (band) { band.kratz(e.bahn); if (!stumm) { band.zu(); wieder = w.zeit + .22; } } else if (!stumm) wieder = w.zeit + .22; }
      if (e.art === 'treffer') { puls[e.bahn] = 1; const x = X(e.bahn + .5, L); fl.fx.funken(x, L, w.brennt ? EIS : C[e.bahn], e.gut ? 16 : 7, 230); if (flammen.length < 10) flammen.push({ b: e.bahn, t: 0, gut: e.gut }); urteilB = e.bahn; urteil = e.gut ? 'Perfekt' : e.d < 0 ? 'Etwas früh' : 'Etwas spät'; farbe = e.gut ? F5.gelb : '#fff'; bis = w.zeit + .4; if (e.mal) malPuls = 1; if (e.serie) { sag(`${e.serie} in Folge!`); jubel(1.8, .7); } if (e.gut) blick((e.bahn + .5) / B * 2 - 1, .7, .4); }
      // Tippt jemand immer gleich viel zu spät oder zu früh, verschiebt sich das Spiel langsam passend dazu. So passt es auch mit Bluetooth-Kopfhörern
      if (e.art === 'treffer' && w.abw.length >= 24) { const l = w.abw.slice().sort((a, b) => a - b), m = l[l.length >> 1], neu = (v) => Math.max(-.12, Math.min(.4, v + Math.max(-.03, Math.min(.03, m * .5)))); w.abw = []; versatz = neu(versatz); merke({ versatz: +versatz.toFixed(3) }); }
      if (e.art === 'daneben') { urteilB = e.bahn; urteil = 'Verpasst'; farbe = '#A9A9C0'; bis = w.zeit + .35; }
      if (e.art === 'sternreihe') { blitz = 1; const x = X(e.bahn + .5, L); fl.fx.welle(x, L, 40, EIS); fl.fx.funken(x, L, EIS, 26, 300); frohBis = performance.now() + 900; if (e.bereit) sag($('.pad') ? 'Sternenkraft! Tippe aufs Bild' : 'Sternenkraft! Tippe oben', 2400); jubel(1.5, .45); }
      if (e.art === 'brennt') { blitz = 1; sag('Sternenkraft!'); for (let i = 0; i < B; i++) { fl.fx.funken(X(i + .5, L), L, EIS, 16, 340); flammen.push({ b: i, t: 0, gut: true }); } if (band) band.kraft(true); jubel(2.6, 1); }
      if (e.art === 'erloschen') { if (band) band.kraft(false); }
      if (e.art === 'liedaus') { schluss = performance.now(); if (band) { band.wackel(0); band.kraft(false); } if (!w.durch) { jubel(3, taktNote(w).sterne > 2 ? 1.2 : .6); frohBis = performance.now() + 2500; } }
      if (e.art === 'aus' && fl.stopp) fl.stopp();
    },
    malen: (c, dt) => {
      const t = w.zeit, jz = performance.now(), an = stand === 'an', ks = w.brennt ? EIS : null; blitz = Math.max(0, blitz - dt * 1.6);
      // Lied, Rest und Fortschritt ganz oben
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(24, 6, 352, 3); c.fillStyle = ks || F5.flieder; c.fillRect(24, 6, 352 * Math.max(0, Math.min(1, an ? Math.max(0, t) / (w.dauer || 1) : 0)), 3);
      augeMalen(c, 200, 58, 38 * (1 + beat * .09 + blitz * .1));
      // Wie findet das Publikum dich?
      if (an) { const x0 = 142, b = 116, y = 112, v = c.createLinearGradient(x0, 0, x0 + b, 0); v.addColorStop(0, '#F0506E'); v.addColorStop(.5, F5.gelb); v.addColorStop(1, '#5FE08C'); rund(c, 200, y, b + 6, 13, 6.5); c.fillStyle = 'rgba(3,4,12,.85)'; c.fill(); rund(c, 200, y, b, 7, 3.5); c.fillStyle = v; c.globalAlpha = .85; c.fill(); c.globalAlpha = 1; const z = x0 + b * (zeiger += (w.publikum - zeiger) * Math.min(1, dt * 5)); c.fillStyle = w.publikum < .22 && Math.sin(jz * .012) > 0 ? '#F0506E' : '#fff'; c.beginPath(); c.moveTo(z, y + 4); c.lineTo(z - 5.500, y - 11); c.lineTo(z + 5.500, y - 11); c.fill(); }
      // Griffbrett in Bewegung: Taktstriche laufen mit, bei Sternenkraft glüht alles
      if (ks) { const v = c.createLinearGradient(0, OBEN, 0, L); v.addColorStop(0, hexa(ks, 0)); v.addColorStop(1, hexa(ks, .2 + .07 * Math.sin(jz * .008) + beat * .1)); c.fillStyle = v; flaeche(c, 0, B, OBEN, L); c.fill(); kante(c, ks, .9); }
      if (an) { const strich = (s, stark) => { const k = 1 - (s - t) / VOR; if (k < 0 || k > 1) return; const y = hoehe(k), g = eng(y); c.strokeStyle = stark ? `rgba(225,230,255,${.55 * Math.min(1, k * 4)})` : `rgba(200,205,235,${.2 * Math.min(1, k * 4)})`; c.lineWidth = (stark ? 3.2 : 1.6) * g; c.beginPath(); c.moveTo(X(0, y), y); c.lineTo(X(B, y), y); c.stroke(); }; for (const s of w.schlaege) strich(s); for (const s of w.haupt) strich(s, true); }
      if (an && stumm) { c.fillStyle = 'rgba(3,4,12,.45)'; flaeche(c, 0, B, OBEN, L); c.fill(); }
      for (let i = 0; i < B; i++) if (puls[i] > .05 && !stumm) { const p = puls[i], z = Math.sin(jz * .09) * 8 * p, m = OBEN + (L - OBEN) * .5; for (const r of [1, -1]) { c.strokeStyle = r > 0 ? hexa(ks || C[i], .25 + .6 * p) : `rgba(255,255,255,${.65 * p})`; c.lineWidth = r > 0 ? 1.5 + 2.5 * p : 1.1; c.beginPath(); c.moveTo(X(i + .5, OBEN + 30), OBEN + 30); c.quadraticCurveTo(X(i + .5, m) + z * r, m, X(i + .5, L), L); c.stroke(); } }
      // Greiftasten und darunter die großen Tastflächen für die Finger
      const pad = !!$('.pad'); for (let i = 0; i < B; i++) {
        puls[i] = Math.max(0, puls[i] - dt * 4.5); const q = Math.max(puls[i], druck[i] * .6), x = X(i + .5, L), f1 = ks || C[i];
        const v = c.createLinearGradient(0, L - 170, 0, L); v.addColorStop(0, hexa(f1, 0)); v.addColorStop(1, hexa(f1, .42 * q)); c.fillStyle = v; flaeche(c, i, i + 1, L - 170, L); c.fill();
        if (!pad) { const h = c.createLinearGradient(0, 612, 0, 708); h.addColorStop(0, hexa(C[i], .3 + q * .45)); h.addColorStop(1, hexa(C[i], .07 + q * .25)); rund(c, x, 661, BR - 9, 94, 22); c.fillStyle = h; c.fill(); c.strokeStyle = hexa(C[i], .6 + q * .4); c.lineWidth = 1.8 + q; c.stroke(); if (instr === 'schlagzeug') { c.textAlign = 'center'; c.font = '600 13px ' + FAM; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(i === 0 ? 'Bassdrum' : i === 1 ? 'Snare' : 'Becken', x, 688, BR - 16); } else { for (const g of [-9, 0, 9]) { c.strokeStyle = `rgba(255,255,255,${.16 + q * .4})`; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 15, 661 + g); c.lineTo(x + 15, 661 + g); c.stroke(); } } }
        const g = BR / 176; c.drawImage(RING[i], x - 110 * g, L - 65 * g, 220 * g, 130 * g); const hub = 7 * (1 - druck[i]) + puls[i] * 5;
        c.fillStyle = mix(C[i], -.6); c.beginPath(); c.ellipse(x, L + 1, 27 * BR / 96, 11.5 * BR / 96, 0, 0, 7); c.fill(); c.fillStyle = verl(c, x, L - hub, 0, 30, [[0, mix(f1, .55 + q * .4)], [.6, mix(f1, q * .4)], [1, mix(f1, -.4)]], x - 6, L - hub - 5); c.beginPath(); c.ellipse(x, L - hub, 25 * BR / 96, 10.5 * BR / 96, 0, 0, 7); c.fill();
      }
      if (an) for (let i = w.noten.length - 1; i >= 0; i--) {
        const n = w.noten[i]; if (n.t > t + VOR) continue; if (n.t + n.lang < t - 1) break;
        const k = 1 - (n.t - t) / VOR, ende = n.lang ? 1 - (n.t + n.lang - t) / VOR : k; if (ende > 1.12 || (n.fertig > 0 && (!n.lang || n.ab))) continue; const st1 = n.stern && w.verloren[n.stern] !== 1, F1 = ks || C[n.bahn];
        if (n.lang) {
          const y1 = hoehe(Math.max(0, ende)), y2 = n.fertig > 0 ? L : hoehe(Math.min(1.05, k)); if (y2 > y1) {
            // Der gehaltene Ton ist ein Lichtband, das beim Ziehen schlingert
            const zug = n.fertig > 0 ? 3 + w.wackel * 15 : 0, li = [], re = [], N = zug ? 14 : 1; for (let j = 0; j <= N; j++) { const y = y1 + (y2 - y1) * j / N, g = eng(y), m = X(n.bahn + .5, y) + (zug ? Math.sin(jz * .022 - j * 1.1) * zug * g * (1 - j / N * .8) : 0); li.push([m - 8 * g, y]); re.unshift([m + 8 * g, y]); }
            for (const [d, a] of [[1, n.fertig < 0 ? .13 : n.fertig > 0 ? .9 : .6]]) { c.fillStyle = hexa(F1, a * d); c.beginPath(); li.concat(re).forEach((p, j) => j ? c.lineTo(...p) : c.moveTo(...p)); c.fill(); } if (n.fertig >= 0) { c.strokeStyle = `rgba(255,255,255,${n.fertig > 0 ? .85 : .35})`; c.lineWidth = n.fertig > 0 ? 2.4 : 1.4; c.beginPath(); li.forEach((p, j) => { const q = [(p[0] + re[li.length - 1 - j][0]) / 2, p[1]]; j ? c.lineTo(...q) : c.moveTo(...q); }); c.stroke(); }
          }
          if (n.fertig > 0) { if (Math.random() < .5) fl.fx.funken(X(n.bahn + .5, L), L, F1, 1, 150); puls[n.bahn] = Math.max(puls[n.bahn], .7); continue; }
        }
        if (k > 1.12) continue; const y = hoehe(k), g = eng(y) * BR / 178, b = X(n.bahn + .5, y); c.globalAlpha = Math.min(1, k * 7) * (n.fertig < 0 ? .22 : 1);
        // Bei Akkorden verbindet ein Steg die Steine
        if (n.ak && !n.fertig) { const m = w.noten[i - 1]; if (m && m.t === n.t && !m.fertig) { c.strokeStyle = `rgba(255,255,255,.75)`; c.lineWidth = 4.500 * eng(y); c.beginPath(); c.moveTo(X(m.bahn + .5, y), y); c.lineTo(b, y); c.stroke(); } }
        c.drawImage(stein(n.bahn, (n.hop ? 1 : 0) + (st1 ? 2 : 0)), b - 110 * g, y - 80 * g, 220 * g, 150 * g);
      }
      c.globalAlpha = 1;
      // Flammen über den getroffenen Tasten
      c.globalCompositeOperation = 'lighter'; flammen = flammen.filter((p) => { p.t += dt * 3.2; if (p.t >= 1) return false; const x = X(p.b + .5, L), q = 1 - p.t, h = (p.gut ? 150 : 90) * Math.sqrt(q) * (.85 + .15 * Math.sin(jz * .05 + p.b)), F1 = ks || C[p.b], v = c.createLinearGradient(0, L, 0, L - h); v.addColorStop(0, `rgba(255,255,255,${.95 * q})`); v.addColorStop(.18, hexa(mix(F1, .45), .8 * q)); v.addColorStop(.55, hexa(F1, .45 * q)); v.addColorStop(1, hexa(F1, 0)); c.fillStyle = v; c.beginPath(); c.moveTo(x - BR * .34, L); c.bezierCurveTo(x - BR * .36, L - h * .35, x - BR * .1, L - h * .5, x, L - h); c.bezierCurveTo(x + BR * .1, L - h * .5, x + BR * .36, L - h * .35, x + BR * .34, L); c.fill(); if (p.gut) { c.fillStyle = verl(c, x, L, 0, BR * .7, [[0, `rgba(255,255,255,${.8 * q})`], [.4, hexa(F1, .4 * q)], [1, hexa(F1, 0)]]); c.fillRect(x - BR * .7, L - BR * .7, BR * 1.4, BR * 1.4); } return true; }); c.globalCompositeOperation = 'source-over';
      fl.fx.malen(c, dt);
      // Links der Vervielfacher mit den Punkten bis zur nächsten Stufe, rechts die Sternenkraft zum Antippen
      const mal = w.mal(), FM = ks || [ '#8D90A8', F5.blau, F5.gelb, F5.rosa ][Math.min(3, mal - 1)], kx = 52, ky = 214; c.fillStyle = 'rgba(3,4,12,.82)'; c.beginPath(); c.arc(kx, ky, 40, 0, 7); c.fill(); const voll = w.welle >= 30 ? 10 : w.welle % 10; for (let i = 0; i < 10; i++) { c.strokeStyle = i < voll ? FM : 'rgba(255,255,255,.14)'; c.lineWidth = 5; c.lineCap = 'butt'; c.beginPath(); c.arc(kx, ky, 35, -Math.PI / 2 + i * .628 + .05, -Math.PI / 2 + (i + 1) * .628 - .05); c.stroke(); }
      c.textAlign = 'center'; c.fillStyle = mal > 1 ? FM : '#C9CCE4'; c.font = `700 ${Math.round(27 + 7 * malPuls)}px ` + FAM; c.fillText('×' + mal, kx, ky + 1); malPuls = Math.max(0, malPuls - dt * 3); if (w.welle > 1) { c.font = '600 15px ' + FAM; c.fillStyle = '#E4E6F6'; c.fillText(w.welle, kx, ky + 56); c.font = '500 11px ' + FAM; c.fillStyle = '#A9ACC4'; c.fillText('in Folge', kx, ky + 71); }
      { const x = 348, y = 214, da = w.kraft >= .5 && !w.brennt, r = 40 + (da ? 3 * Math.sin(jz * .008) : 0); if (da || w.brennt) { c.fillStyle = verl(c, x, y, 20, 52, [[0, hexa(EIS, .5 + .2 * Math.sin(jz * .008))], [1, hexa(EIS, 0)]]); c.fillRect(x - 52, y - 66, 104, 132); } c.fillStyle = 'rgba(3,4,12,.82)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(x, y, r - 5, 0, 7); c.stroke(); if (w.kraft > 0) { c.strokeStyle = EIS; c.beginPath(); c.arc(x, y, r - 5, -Math.PI / 2, -Math.PI / 2 + Math.min(.9999, w.kraft) * Math.PI * 2); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r - 9); c.lineTo(x, y + r - 1); c.stroke(); stern5(c, x, y, da ? 21 : 18); c.fillStyle = da || w.brennt ? '#fff' : hexa(EIS, .35 + w.kraft * .6); c.fill(); c.font = '600 13px ' + FAM; c.fillStyle = da ? '#fff' : '#A9ACC4'; c.fillText(w.brennt ? 'Doppelt!' : da ? 'Antippen!' : 'Sternkraft', x, y + 58); }
      c.textAlign = 'right'; c.font = '500 13px ' + FAM; c.fillStyle = '#C9CCE4'; if (an) { const r = Math.max(0, Math.ceil((w.dauer || 0) - Math.max(0, t))); c.fillText(`${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`, 376, 28); } c.textAlign = 'left'; c.fillText({ bass: 'Bass', schlagzeug: 'Schlagzeug' }[instr] || 'Gitarre', 24, 28); c.fillStyle = '#9A9DB8'; c.fillText(TAKT_STUFEN.find((x) => x[0] === w.stufe)[1], 24, 46);
      if (an && t < bis) { c.textAlign = 'center'; c.globalAlpha = Math.min(1, (bis - t) * 6); c.fillStyle = farbe; c.font = '700 19px ' + FAM; c.strokeStyle = 'rgba(3,4,11,.85)'; c.lineWidth = 5; const y = L - 62 - (.4 - Math.min(.4, bis - t)) * 40, x = Math.max(44, Math.min(356, X(urteilB + .5, L))); c.strokeText(urteil, x, y); c.fillText(urteil, x, y); c.globalAlpha = 1; }
      if (jz < ansageBis && !schluss && t > 0) satzMitte(c, ansage, 330, (ansageBis - jz) / 300, 30);
      if (stand === 'laden') { if (fl.titel) satzMitte(c, fl.titel, 300, .8, 17); satzMitte(c, text + '.'.repeat(1 + Math.floor(jz / 400) % 3), 350, 1, 23); } else if (klang.state !== 'running') satzMitte(c, 'Tippe zum Weiterspielen', 350, 1, 23);
      else if (t < 0) { if (fl.titel) { const j = fl.titel.lastIndexOf(', '), a = j < 0 ? fl.titel : fl.titel.slice(0, j); satzMitte(c, a, 300, 1, 27); if (j > 0) satzMitte(c, fl.titel.slice(j + 2), 334, .85, 18); } satzMitte(c, String(Math.max(1, Math.ceil(-t / .72))), 430, 1, 70); }
      if (schluss) {
        const z = (jz - schluss) / 1000, N = taktNote(w); c.fillStyle = `rgba(3,4,12,${Math.min(.72, z * 1.5)})`; c.fillRect(0, 0, 400, 720); satzMitte(c, w.durch ? 'Das Publikum ist gegangen' : N.voll ? 'Alles getroffen!' : N.sterne > 3 ? 'Was für eine Show!' : 'Geschafft!', 262, z * 3, 31);
        for (let i = 0; i < 5; i++) { const a = Math.max(0, Math.min(1, (z - .25 - i * .24) * 4)), x = 72 + i * 64, da = i < N.sterne; stern5(c, x, 340, 27); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill(); if (da && a > 0) { stern5(c, x, 340, 27 + 26 * (1 - a)); c.globalAlpha = a; c.fillStyle = N.voll ? '#FFE9A8' : F5.gelb; c.shadowColor = F5.gelb; c.shadowBlur = 24; c.fill(); c.shadowBlur = 0; c.globalAlpha = 1; } }
        satzMitte(c, Math.floor(N.q * 100) + ' % getroffen', 410, (z - .5) * 3, 23);
      }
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
$('#spiel').addEventListener('pointerdown', (e) => { if (!flAn() || e.target.closest('button,[data-p],.pad')) return; e.preventDefault(); const r = $('#platz canvas').getBoundingClientRect(); fl.finger.set(e.pointerId, { ts: e.timeStamp, s: e.clientX < innerWidth / 2 ? -1 : 1, x: e.clientX, y: e.clientY, dx: 0, dy: 0, cx: (e.clientX - r.left) / r.width * 400, cy: (e.clientY - r.top) / r.height * 720 }); if (fl.spiel.tipp) fl.spiel.tipp(fl.finger.get(e.pointerId)); });
an(window, 'pointermove', (e) => { const v = fl && fl.finger.get(e.pointerId); if (!v || v.taste) return; const k = 400 / ($('#platz canvas') || { clientWidth: 400 }).clientWidth * 1.15; v.dx += (e.clientX - v.x) * k; v.dy += (e.clientY - v.y) * k; const dx = e.clientX - v.x; v.x = e.clientX; v.y = e.clientY; if (fl.spiel.zieh) { const r = $('#platz canvas').getBoundingClientRect(); v.cx = (e.clientX - r.left) / r.width * 400; fl.spiel.zieh(v, null, dx / r.width * 400, e.timeStamp); } });
for (const n of ['pointerup', 'pointercancel']) an(window, n, (e) => { if (fl) { const v = fl.finger.get(e.pointerId); fl.finger.delete(e.pointerId); if (v && fl.spiel.los) fl.spiel.los(v); } });
$('#spiel').addEventListener('touchmove', (e) => { if ((AKTION[art] && fl && !e.target.closest('.spalte')) || (MALT[art] && e.target === cv)) e.preventDefault(); }, { passive: false });
const TASTE = { ArrowLeft: -1, ArrowRight: 1, ' ': 1 }, TASTE3 = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
an(document, 'keydown', (e) => { if (art === 'takt' && e.key === ' ' && flAn()) { e.preventDefault(); fl.w.zuenden(); return; } const T = art === 'takt' ? TASTE3 : TASTE; if (flAn() && T[e.key] !== undefined && !inKnopf(e)) { e.preventDefault(); if (!fl.finger.has(e.key)) { fl.finger.set(e.key, { s: T[e.key], taste: true, ts: e.timeStamp }); if (fl.spiel.tipp) fl.spiel.tipp(fl.finger.get(e.key)); } } }); an(document, 'keyup', (e) => { if (fl) { const v = fl.finger.get(e.key); fl.finger.delete(e.key); if (v && fl.spiel.los) fl.spiel.los(v); } });
an(document, 'visibilitychange', () => { if (fl) { fl.finger.clear(); fl.letzter = 0; if (!document.hidden) anlauf(); if (fl.art === 'takt' && klang) (document.hidden ? klang.suspend() : klang.resume()).catch(() => {}); } if (document.hidden && stille) stille.pause(); });
let flSendet = false; jede(async () => {
  if (!fl || !offen || flSendet || !AKTION[art] || (d.spiel && (d.spiel.fertig || d.spiel.aus))) return;
  const w = fl.w, lichter = w.licht ? w.licht.reduce((a, l, i) => a + (l.an ? 1 << i : 0), 0) : 0, stand = [w.punkte, w.kugel, lichter, w.welle, fl.lied, fl.noten].join(); if (stand === fl.gemeldet && !w.aus) return;
  flSendet = true; const ich = fl;
  try { const j = await api({ action: 'zug', id: fl.id, punkte: w.punkte, kugel: w.kugel, namen: w.welle || w.namen, lichter, lied: fl.lied || 0, noten: fl.noten, aus: w.aus, ...(fl.art === 'takt' && w.aus ? (N => ({ sterne: N.sterne, quote: Math.floor(N.q * 100), durch: w.durch }))(taktNote(w)) : {}) }); if (fl === ich && offen) { ich.gemeldet = stand; d = j; zeigen(); } } catch (e) {} finally { flSendet = false; }
}, 900);

function schliessen() { tonZu = false; $('#tonWahl').hidden = true; const m = $('#mensch'); if (m) m.remove(); $('#rede').classList.remove('hoert'); if (fl && fl.stopp) fl.stopp(); liedStopp(); musikStopp(); if (stille) stille.pause(); fl = null; padBauen(); offen = false; spielId = ''; art = ''; $('#spiel').hidden = true; $('#ende').hidden = true; }
async function starten(k, stufe) { if (warte) return; warte = true; await tun({ action: 'start', spiel: k, stufe }); warte = false; }
// Namen ändern
function dabeiAuf() { $('#dabeiT').textContent = zuZweit ? 'Wer spielt?' : 'Wie heißt du?'; $('#zweiZeile').hidden = !zuZweit; $('#fName').value = ichName; $('#fZwei').value = zweiName; $('#dabei').hidden = false; $(ichName && zuZweit ? '#fZwei' : '#fName').focus(); }
$('#dabei form').onsubmit = async (e) => { e.preventDefault(); ichName = $('#fName').value.replace(/[<>]/g, '').trim().slice(0, 14); if (zuZweit) zweiName = $('#fZwei').value.replace(/[<>]/g, '').trim().slice(0, 14); merke({ name: ichName, zwei: zweiName }); if (W.activeElement) W.activeElement.blur(); $('#dabei').hidden = true; if (paar()) kern._spielNamen = { [ICH]: ichName || 'Eins', [ZWEI]: zweiName || 'Zwei' }; await tun({}); };
$('#dabeiNein').onclick = () => { $('#dabei').hidden = true; };
$('#nameAuf').onclick = () => dabeiAuf();
$('#leute').onclick = (e) => { if (e.target.closest('#meinName')) dabeiAuf(); };
W.addEventListener('click', async (e) => {
  const s = e.target.closest('[data-spiel]'), z = e.target.closest('[data-zug]'), t = e.target.closest('[data-stufe]'), ts = e.target.closest('[data-tstufe]'), tg = e.target.closest('[data-tganz]');
  const ins = e.target.closest('[data-instr]'); if (ins) { taktInstr = ins.dataset.instr; merke({ instr: taktInstr }); W.querySelectorAll('[data-instr]').forEach((b) => b.setAttribute('aria-pressed', b === ins)); liederListe(); return; }
  const al = e.target.closest('[data-altlied]'); if (al) { const x = !warte && d && d.spiel && d.spiel.v && (d.spiel.v.gespielt || [])[+al.dataset.altlied]; if (x) taktLied(x.t + ' ' + x.a); return; }
  const pa = e.target.closest('[data-paar]'); if (pa) { zuZweit = !!pa.dataset.paar; merke({ zuZweit }); uebersicht(); if (zuZweit && !zweiName) dabeiAuf(); return; }
  if (s) starten(s.dataset.spiel);
  else if (t) tun({ action: 'set', stufe: t.dataset.stufe });
  else if (tg) tun({ action: 'set', taktGanz: tg.dataset.tganz === '1' });
  else if (ts) tun({ action: 'set', taktStufe: ts.dataset.tstufe });
  else if (z && !warte && d && d.spiel && !d.spiel.fertig) { if (zuFrueh()) return; warte = true; await tun(Object.assign({ action: 'zug', zug: z.dataset.zug, nr: schrittNr() }, art === 'takt' ? { instr: taktInstr } : {})); warte = false; }
});
an(document, 'keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && ziel(e).matches && ziel(e).matches('rect[data-zug]')) { e.preventDefault(); ziel(e).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); } });
const taktLied = async (was) => { if (warte) return; warte = true; await tun(was ? { action: 'zug', zug: 'wunsch', wunsch: was, nr: schrittNr(), instr: taktInstr } : { action: 'zug', zug: 'eigen', nr: schrittNr(), instr: taktInstr }); warte = false; };
$('#nochmal').onclick = async () => {
  const g = d.spiel, nm = art === 'takt' && g && g.wirt && nochDa(g); await starten(art, MALT[art] ? g && g.stufe : undefined);
  if (nm && d.spiel && art === 'takt' && d.spiel.v && d.spiel.v.phase === 'modus') await taktLied(nm === 1 ? '' : nm);
};
$('#anderes').onclick = () => starten('takt');
// Welches Lied lief gerade? 1 ist Artemis’ Stück
const nochDa = (g) => g.v && (g.v.richtung === 'eigen' ? 1 : g.v.lieder && g.v.lieder[0] ? g.v.lieder[0].t + ' ' + g.v.lieder[0].a : 0);
$('#zurueck').onclick = $('#schluss').onclick = () => { schliessen(); tun({ action: 'zu' }); };
$('#trost').onclick = async () => { try { d = await api({ action: 'trost' }); uebersicht(); if (d.trost) hinweis('Artemis: ' + d.trost); } catch (e) { hinweis(e.message); } };
$('#stimmeAn').onchange = (e) => tun({ action: 'set', stimme: e.target.checked });
$('#musikAn').checked = musikAn; $('#musikAn').onchange = (e) => { musikAn = e.target.checked; merke({ musik: musikAn }); };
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
