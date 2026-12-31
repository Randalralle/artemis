// Die Geschicklichkeitsspiele als reine Rechnung, ohne Anzeige und ohne Ton
// Der Flippertisch: reine Rechnung ohne Anzeige, 400 × 720 Einheiten
export function flipperWelt(zufall) {
  const R = 11, rnd = zufall || Math.random, S = (x) => 368 - x;
  const waende = [[12, 200, 12, 735], [388, 200, 388, 735], [356, 230, 356, 735], [40, 520, 40, 575], [40, 575, 107, 634], [328, 520, 328, 575], [328, 575, 261, 634]].map((s) => ({ s, e: .45 }));
  for (const f of [(x) => x, S]) waende.push({ s: [f(76), 492, f(76), 556], e: .4 }, { s: [f(76), 556, f(116), 588], e: .4 }, { s: [f(76), 492, f(116), 588], e: .5, kick: 330, art: 'schleuder' });
  const tor = { s: [356, 230, 387, 180], e: .3 };
  const pilze = [[116, 238, 24], [252, 238, 24], [184, 322, 34]].map(([x, y, r]) => ({ x, y, r, an: 0 }));
  const licht = [[42, 300], [72, 158], [128, 128], [184, 175], [240, 128], [296, 158], [326, 300]].map(([x, y], i) => ({ x, y, b: 'ARTEMIS'[i], an: false }));
  const arm = (x, li) => ({ x, y: 640, li, w: .5, v: 0, an: false });
  const w = { R, waende, pilze, licht, tor, arme: [arm(109, 1), arm(259, -1)], punkte: 0, mal: 1, namen: 0, kugel: 1, von: 3, zeit: 0, aus: false, ev: [], b: null, retter: 0,
    // Extras: Kristalle an den Wänden, Schwarzes Loch, Kreisel, Aufträge von Artemis und ein Rettungsstrahl in den Außenbahnen
    mehr: [], ziele: [[23, 366], [23, 396], [23, 426], [345, 366], [345, 396], [345, 426]].map(([x, y], i) => ({ x, y, li: i < 3, weg: 0 })), loch: { x: 184, y: 112, r: 19, auf: false, bis: 0 }, kreisel: { x: 296, y: 418, w: 0, v: 0, nah: null }, auftrag: null, geschafft: 0, strahl: true, ruf: 9, multi: 0, reihen: 0, lauf: 0 };
  const AUFTRAG = [['auge', 'Triff mein Auge', 4], ['planet', 'Triff die Planeten', 6], ['licht', 'Sammle Buchstaben', 3], ['ziel', 'Zerschlage Kristalle', 3], ['kreisel', 'Dreh den Kreisel', 12], ['schleuder', 'Nutze die Schleudern', 5]];
  const dran = (was, n) => { const a = w.auftrag; if (!a || a.was !== was) return; a.da = Math.min(a.von, a.da + (n || 1)); if (a.da >= a.von) { w.geschafft++; const lohn = 500 + 250 * Math.min(6, w.geschafft); w.punkte += lohn * w.mal; if (w.geschafft % 2) w.strahl = true; w.auftrag = null; w.ruf = w.zeit + 7; w.ev.push({ art: 'geschafft', n: lohn * w.mal }); } };
  const L = 65;
  w.spitze = (a) => [a.x + a.li * Math.cos(a.w) * L, a.y + Math.sin(a.w) * L];
  w.neu = () => { w.lauf = 0; w.b = { x: 372, y: 690, vx: 0, vy: 0, bahn: true, ruhe: 0 }; };
  w.bereit = () => !!w.b && w.b.bahn && w.b.y > 680 && Math.abs(w.b.vy) < 30;
  w.schuss = (k) => { if (!w.bereit()) return; w.b.vy = -(890 + 210 * Math.max(0, Math.min(1, k)) + rnd() * 30); w.retter = w.gerettet === w.kugel ? 0 : w.zeit + 14; w.ev.push('schuss'); };
  const plus = (n) => { w.punkte += n * w.mal; };
  // Kugel gegen eine Strecke mit Dicke d; (ux, uy) ist die Geschwindigkeit der Wand an der Stelle
  const stoss = (b, x1, y1, x2, y2, d, e, kick, tempo) => {
    const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy))), px = x1 + dx * t, py = y1 + dy * t;
    let nx = b.x - px, ny = b.y - py; const a = Math.hypot(nx, ny); if (a >= R + d || !a) return false;
    nx /= a; ny /= a; b.x = px + nx * (R + d); b.y = py + ny * (R + d);
    const [ux, uy] = tempo ? tempo(px, py) : [0, 0], v = (b.vx - ux) * nx + (b.vy - uy) * ny;
    if (v < 0) { const f = kick && v < -40 ? kick - v * .3 : -v * (1 + (v < -25 ? e : 0)); b.vx += nx * f; b.vy += ny * f; }
    return v < -40;
  };
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus) return; const t = w.zeit;
    // Ab dem dritten Auftrag bleibt ihr Auge nicht mehr stehen, bei mehreren Kugeln auch nicht
    const p = w.pilze[2], zx = 184 + (w.geschafft > 1 || w.mehr.length ? Math.sin(t * 1.1) * 34 : 0); p.x += (zx - p.x) * Math.min(1, dt * 3);
    if (w.auftrag && t > w.auftrag.bis) { w.auftrag = null; w.ruf = t + 6; w.ev.push('verpasst'); }
    if (!w.auftrag && t > w.ruf && w.b && !w.b.bahn && !w.mehr.length) { let k; do k = AUFTRAG[Math.floor(rnd() * AUFTRAG.length)]; while (k[0] === w.letzter); w.letzter = k[0]; w.auftrag = { was: k[0], text: k[1], von: k[2], da: 0, bis: t + 32, sek: 32 }; w.ev.push('auftrag'); }
    w.kreisel.w += w.kreisel.v * dt; w.kreisel.v *= 1 - 1.1 * dt;
    for (const z of w.ziele) if (z.weg && t > z.weg) z.weg = 0;
    if (w.haelt) { if (t > w.haelt) { w.haelt = 0; w.multi++; const o = w.loch; w.b = { x: o.x, y: o.y + 22, vx: (rnd() - .5) * 160, vy: 190, ruhe: 0 }; for (const s of [-1, 1]) w.mehr.push({ x: o.x + s * 26, y: o.y + 8, vx: s * (230 + rnd() * 80), vy: 40, ruhe: 0 }); w.retter = t + 8; w.ev.push('multi'); } }
    for (const a of w.arme) { const vor = a.w; a.w = Math.max(-.52, Math.min(.5, a.w + (a.an ? -19 : 12) * dt)); a.v = (a.w - vor) / dt; }
    if (!w.b) return;
    for (const b of [w.b, ...w.mehr]) if (!w.haelt) kugelLauf(b, dt);
    const K = [w.b, ...w.mehr]; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], b = K[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y); if (d < 2 * R && d > 0) { const nx = x / d, ny = y / d, q = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, s = (2 * R - d) / 2; a.x -= nx * s; a.y -= ny * s; b.x += nx * s; b.y += ny * s; if (q < 0) { a.vx += nx * q * .95; a.vy += ny * q * .95; b.vx -= nx * q * .95; b.vy -= ny * q * .95; } } }
  };
  const kugelLauf = (b, dt) => {
    // Je länger eine Kugel läuft, desto steiler wird der Tisch
    w.lauf += dt; b.vy += (480 + Math.min(260, w.lauf * 2.2)) * dt; b.vx *= 1 - .06 * dt; b.vy *= 1 - .06 * dt;
    const v = Math.hypot(b.vx, b.vy); if (v > 1100) { b.vx *= 1100 / v; b.vy *= 1100 / v; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.bahn) { if (b.y > 690) { b.y = 690; b.vy = b.vy > 60 ? -b.vy * .2 : 0; } if (b.x < 335 && b.y < 240) b.bahn = false; }
    if (b.y < 200) { const x = b.x - 200, y = b.y - 200, a = Math.hypot(x, y), g = 188 - R; if (a > g) { const nx = x / a, ny = y / a, q = b.vx * nx + b.vy * ny; b.x = 200 + nx * g; b.y = 200 + ny * g; if (q > 0) { b.vx -= nx * q * 1.05; b.vy -= ny * q * 1.05; } } }
    for (const s of w.waende) if (stoss(b, ...s.s, 2, s.e, s.kick) && s.kick) { plus(20); s.an = w.zeit + .12; w.ev.push('schleuder'); dran('schleuder'); }
    if (!b.bahn) stoss(b, ...tor.s, 2, tor.e);
    for (const p of w.pilze) { const x = b.x - p.x, y = b.y - p.y, a = Math.hypot(x, y) || 1; if (a < p.r + R) { const nx = x / a, ny = y / a; b.x = p.x + nx * (p.r + R); b.y = p.y + ny * (p.r + R); const q = b.vx * nx + b.vy * ny; if (q < 0) { const f = -q + Math.max(300, -q * .85); b.vx += nx * f + (rnd() - .5) * 30; b.vy += ny * f; const auge = p === w.pilze[2], jack = auge && w.mehr.length; plus(jack ? 300 : 100); p.wert = jack ? 300 : 100; p.an = w.zeit + .15; w.ev.push(jack ? 'jackpot' : 'pilz'); dran(auge ? 'auge' : 'planet'); } } }
    for (const a of w.arme) stoss(b, a.x, a.y, ...w.spitze(a), 6, .25, 0, (px, py) => [-(py - a.y) * a.v * a.li, (px - a.x) * a.v * a.li]);
    for (const l of w.licht) if (!l.an && Math.hypot(b.x - l.x, b.y - l.y) < 21) { l.an = true; plus(200); w.ev.push('licht'); dran('licht'); if (w.licht.every((x) => x.an)) { const lohn = 2000 * w.mal; w.punkte += lohn; w.namen++; w.mal = Math.min(4, w.mal + 1); w.licht.forEach((x) => { x.an = false; }); w.ev.push({ art: 'name', n: lohn }); } }
    // Kristalle: Sind alle drei einer Seite weg, öffnet sich das Schwarze Loch
    if (!b.bahn) for (const z of w.ziele) if (!z.weg && stoss(b, z.x, z.y - 10, z.x, z.y + 10, 5, .5)) {
      plus(150); z.weg = Infinity; w.ev.push({ art: 'ziel', x: z.x, y: z.y, li: z.li }); dran('ziel'); const reihe = w.ziele.filter((x) => x.li === z.li);
      if (reihe.every((x) => x.weg)) { plus(600); reihe.forEach((x) => { x.weg = w.zeit + 8; }); if (!w.mehr.length && !w.loch.auf && ++w.reihen > w.multi) { w.reihen = 0; w.loch.auf = true; w.ev.push('offen'); } }
    }
    const k = w.kreisel, nah = Math.hypot(b.x - k.x, b.y - k.y) < 24; if (nah && k.nah !== b) { const n = Math.max(1, Math.min(9, Math.round(Math.hypot(b.vx, b.vy) / 90))); k.nah = b; k.v = (b.vy < 0 ? -1 : 1) * (8 + n * 5); plus(10 * n); w.ev.push({ art: 'kreisel', n }); dran('kreisel', n); } else if (!nah && k.nah === b) k.nah = null;
    // Das Schwarze Loch zieht an und verschluckt sie. Kurz darauf kommen drei zurück
    if (w.loch.auf && !b.bahn && !w.mehr.length) { const x = w.loch.x - b.x, y = w.loch.y - b.y, a = Math.hypot(x, y) || 1; if (a < 70) { b.vx += x / a * 1500 * dt; b.vy += y / a * 1500 * dt; } if (a < w.loch.r) { w.loch.auf = false; b.x = w.loch.x; b.y = w.loch.y; b.vx = b.vy = 0; w.haelt = w.zeit + 1.6; plus(500); w.ev.push('verschluckt'); } }
    // Rettungsstrahl: einmal je Kugel zurück ins Spiel, neu geladen durch jeden zweiten Auftrag
    if (w.strahl && !b.bahn && b.y > 640 && b.vy > 0 && (b.x < 60 || (b.x > 308 && b.x < 356))) { w.strahl = false; const li = b.x < 180; b.x = li ? 26 : 342; b.y = Math.min(b.y, 700); b.vx = 0; b.vy = -(760 + rnd() * 60); b.hoch = li ? 26 : 342; w.ev.push({ art: 'strahl', x: b.x, y: 690 }); }
    if (b.hoch) { if (b.y > 505 && b.vy < 0) { b.x = b.hoch; b.vx = 0; } else { b.vx = b.hoch < 180 ? 70 : -70; b.hoch = 0; } }
    // Liegt sie irgendwo fest, bekommt sie einen Schubs
    b.ruhe = Math.hypot(b.vx, b.vy) < 25 && !b.bahn && !w.arme.some((a) => a.an) ? b.ruhe + dt : 0;
    if (b.ruhe > 2) { b.vx = (rnd() - .5) * 300; b.vy = -260; b.ruhe = 0; }
    if (b.y > 728 || b.x < -20 || b.x > 420 || b.y < -20 || !(b.x === b.x)) {
      if (w.mehr.length) { if (b === w.b) w.b = w.mehr.shift(); else w.mehr.splice(w.mehr.indexOf(b), 1); w.ev.push(w.mehr.length ? 'eineweg' : 'multiaus'); }
      else if (w.zeit < w.retter) { w.gerettet = w.kugel; w.retter = 0; w.ev.push('retter'); w.neu(); }
      else if (w.kugel >= w.von) { w.aus = true; w.b = null; w.ev.push('aus'); }
      else { w.kugel++; w.strahl = true; w.mal = 1; w.auftrag = null; w.ruf = w.zeit + 9; w.ev.push('weg'); w.neu(); }
    }
  };
  w.neu();
  return w;
}
// Sternenjagd: reine Rechnung ohne Anzeige, 400 × 720 Einheiten
export function jagdWelt(zufall) {
  const rnd = zufall || Math.random;
  const w = { punkte: 0, kugel: 1, von: 3, welle: 1, zeit: 0, aus: false, ev: [], x: 200, y: 630, zx: 200, zy: 630, schuss: [], steine: [], gaben: [], auge: { x: 200, y: 78, r: 40, an: 0, treffer: 0 }, doppel: 0, schild: 0, sicher: 2 };
  let feuer = 0, wurf = 1.2;
  const stein = (x, y, r, vx, vy) => w.steine.push({ x, y, r, vx, vy, hp: r > 26 ? 4 : r > 15 ? 2 : 1, dreh: rnd() * 6, dv: (rnd() - .5) * 3, form: Array.from({ length: 9 }, () => .78 + rnd() * .3), an: 0 });
  const gabe = (x, y) => w.gaben.push({ x, y, art: rnd() < .45 ? 'stern' : rnd() < .6 ? 'doppel' : 'schild' });
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus) return;
    const neu = 1 + Math.floor(w.zeit / 18); if (neu > w.welle) { w.welle = neu; w.ev.push({ art: 'welle' }); }
    const k = 1 - Math.exp(-dt * 16); w.x += (Math.max(20, Math.min(380, w.zx)) - w.x) * k; w.y += (Math.max(400, Math.min(690, w.zy)) - w.y) * k;
    const a = w.auge, t = w.zeit; a.x = 200 + Math.sin(t * (.5 + w.welle * .05)) * 125; a.y = 78 + Math.sin(t * 1.3) * 12;
    if ((feuer -= dt) <= 0 && w.hand !== 0) { feuer = w.hand ? .15 : .2; if (t < w.doppel) w.schuss.push({ x: w.x - 11, y: w.y - 14 }, { x: w.x + 11, y: w.y - 14 }); else w.schuss.push({ x: w.x, y: w.y - 22 }); w.ev.push({ art: 'feuer' }); }
    if ((wurf -= dt) <= 0) { wurf = Math.max(.42, 1.5 - w.welle * .13) * (.7 + rnd() * .6); const r = rnd() < .3 ? 30 : rnd() < .6 ? 19 : 12, v = (85 + w.welle * 15) * (r > 26 ? .75 : 1) * (.8 + rnd() * .5), zx = rnd() < .5 ? w.x : rnd() * 400, d = Math.hypot(zx - a.x, 560); stein(a.x, a.y + 30, r, (zx - a.x) / d * v, 560 / d * v); w.ev.push({ art: 'wurf' }); }
    for (const s of w.schuss) {
      s.y -= 640 * dt;
      for (const q of w.steine) if (!s.weg && q.hp > 0 && Math.hypot(s.x - q.x, s.y - q.y) < q.r + 5) { s.weg = true; q.an = t + .08; if (--q.hp <= 0) { const n = q.r > 26 ? 50 : q.r > 15 ? 30 : 20; w.punkte += n; w.ev.push({ art: 'bumm', x: q.x, y: q.y, r: q.r, n }); if (q.r > 26) for (const i of [-1, 1]) stein(q.x + i * 12, q.y, 17, q.vx + i * 55, q.vy * .9); if (rnd() < .09) gabe(q.x, q.y); } else w.ev.push({ art: 'treff', x: s.x, y: s.y }); }
      if (!s.weg && Math.hypot(s.x - a.x, s.y - a.y) < a.r) { s.weg = true; a.an = t + .12; a.treffer++; w.punkte += 5; w.ev.push({ art: 'auge', x: s.x, y: s.y }); if (a.treffer % 25 === 0) { w.punkte += 250; w.ev.push({ art: 'zwinkert', x: a.x, y: a.y + 40, n: 250 }); gabe(a.x, a.y + 40); } }
    }
    w.schuss = w.schuss.filter((s) => !s.weg && s.y > -20);
    for (const q of w.steine) {
      q.x += q.vx * dt; q.y += q.vy * dt; q.dreh += q.dv * dt; if ((q.x < q.r && q.vx < 0) || (q.x > 400 - q.r && q.vx > 0)) q.vx *= -1;
      if (q.hp > 0 && t > w.sicher && Math.hypot(q.x - w.x, q.y - w.y) < q.r + 11) {
        q.hp = 0;
        if (t < w.schild) { w.schild = 0; w.sicher = t + 1; w.ev.push({ art: 'geschuetzt', x: w.x, y: w.y }); }
        else { w.ev.push({ art: 'autsch', x: w.x, y: w.y }); w.sicher = t + 2.5; if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else w.kugel++; }
      }
    }
    w.steine = w.steine.filter((q) => q.hp > 0 && q.y < 760);
    for (const g of w.gaben) { g.y += 95 * dt; if (Math.hypot(g.x - w.x, g.y - w.y) < 30) { g.weg = true; if (g.art === 'stern') w.punkte += 200; else w[g.art] = t + (g.art === 'doppel' ? 9 : 14); w.ev.push({ art: 'gabe', x: g.x, y: g.y, n: g.art === 'stern' ? 200 : 0 }); } }
    w.gaben = w.gaben.filter((g) => !g.weg && g.y < 750);
  };
  return w;
}
// Reine Rechnung ohne Anzeige, 400 × 720 Einheiten
// Kristallbrecher: 8 Spalten Kristalle, Artemis' Auge bewacht sie
export function bloeckeWelt(zufall) {
  const rnd = zufall || Math.random;
  const w = { punkte: 0, kugel: 1, von: 3, welle: 1, zeit: 0, aus: false, ev: [], x: 200, zx: 200, y: 646, breit: 0, b: [], bloecke: [], gaben: [], auge: { x: 200, y: 92, r: 38, an: 0 }, haelt: true, kette: 0 };
  const breite = () => (w.zeit < w.breit ? 1.5 : 1) * (44 - Math.min(20, w.welle * 2.5)), tempo = () => 300 + w.welle * 30 + Math.min(90, w.stufeZeit * 1.6);
  const aufbau = () => {
    w.bloecke = []; w.stufeZeit = 0; const reihen = Math.min(7, 4 + w.welle), art = (w.welle - 1) % 4;
    for (let r = 0; r < reihen; r++) for (let s = 0; s < 8; s++) {
      if (art === 1 && (r + s) % 2) continue; if (art === 2 && Math.abs(s - 3.5) > r + .6 && r < 4) continue; if (art === 3 && (s === 3 || s === 4) && r % 3 === 1) continue;
      w.bloecke.push({ x: 24 + s * 44, y: 178 + r * 25, b: 41, h: 21, hp: r < Math.min(3, w.welle - 1) || (r === 0 && w.welle > 0 && s % 3 === 1) ? 2 : 1, f: r % 5, an: 0 });
    }
  };
  const neueKugel = () => { w.b = [{ x: w.x, y: w.y - 16, vx: 0, vy: 0 }]; w.haelt = true; w.kette = 0; };
  const norm = (b, v) => { const n = Math.hypot(b.vx, b.vy) || 1; b.vx *= v / n; b.vy *= v / n; if (Math.abs(b.vy) < v * .24) { b.vy = (b.vy < 0 ? -1 : 1) * v * .24; b.vx = Math.sign(b.vx || 1) * v * .97; } };
  aufbau(); neueKugel();
  w.los = () => { if (!w.haelt || w.aus) return; w.haelt = false; const a = (rnd() - .5) * .9; w.b[0].vx = Math.sin(a) * tempo(); w.b[0].vy = -Math.cos(a) * tempo(); w.ev.push({ art: 'schuss' }); };
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus) return; const R = 8, a = w.auge, t = w.zeit;
    w.x += (Math.max(14 + breite(), Math.min(386 - breite(), w.zx)) - w.x) * (1 - Math.exp(-dt * 26));
    a.x = 200 + Math.sin(t * .6) * (w.welle > 1 ? 110 : 60); if (w.haelt) { w.b[0].x = w.x; w.b[0].y = w.y - 16; return; }
    w.stufeZeit += dt; const v = tempo();
    for (const b of w.b) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 12 + R && b.vx < 0) { b.vx = -b.vx; b.x = 12 + R; w.ev.push({ art: 'wand' }); } if (b.x > 388 - R && b.vx > 0) { b.vx = -b.vx; b.x = 388 - R; w.ev.push({ art: 'wand' }); } if (b.y < 12 + R && b.vy < 0) { b.vy = -b.vy; b.y = 12 + R; w.ev.push({ art: 'wand' }); }
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < a.r + R && dx * b.vx + dy * b.vy < 0) { const nx = dx / d, ny = dy / d, p = b.vx * nx + b.vy * ny; b.vx -= 2 * p * nx; b.vy -= 2 * p * ny; w.punkte += 50; a.an = t + .3; w.ev.push({ art: 'auge', x: b.x, y: b.y }); if (rnd() < .3) w.gaben.push({ x: a.x, y: a.y + 30, art: rnd() < .5 ? 'breit' : 'mehr' }); }
      if (b.vy > 0 && b.y > w.y - 9 - R && b.y < w.y + 6 && Math.abs(b.x - w.x) < breite() + R * .7) { const k = Math.max(-1, Math.min(1, (b.x - w.x) / breite())); b.vx = Math.sin(k * 1.05) * v; b.vy = -Math.cos(k * 1.05) * v; b.y = w.y - 9 - R; w.kette = 0; w.ev.push({ art: 'arm', x: b.x, y: b.y }); }
      for (const q of w.bloecke) {
        if (b.x + R < q.x || b.x - R > q.x + q.b || b.y + R < q.y || b.y - R > q.y + q.h) continue;
        const px = Math.max(q.x, Math.min(q.x + q.b, b.x)), py = Math.max(q.y, Math.min(q.y + q.h, b.y)), ex = b.x - px, ey = b.y - py; if (ex * ex + ey * ey > R * R) continue;
        // Über welche Seite kam die Kugel?
        const sx = b.vx > 0 ? b.x + R - q.x : q.x + q.b - b.x + R, sy = b.vy > 0 ? b.y + R - q.y : q.y + q.h - b.y + R;
        if (sx < sy) b.vx = (b.x < q.x + q.b / 2 ? -1 : 1) * Math.abs(b.vx); else b.vy = (b.y < q.y + q.h / 2 ? -1 : 1) * Math.abs(b.vy);
        q.hp--; q.an = t + .12; w.kette++; const n = 10 * Math.min(5, 1 + (w.kette >> 2)); w.punkte += n; w.ev.push({ art: q.hp ? 'hart' : 'bruch', x: q.x + q.b / 2, y: q.y + q.h / 2, f: q.f, n });
        if (!q.hp && rnd() < .07) w.gaben.push({ x: q.x + q.b / 2, y: q.y, art: rnd() < .5 ? 'breit' : 'mehr' }); break;
      }
      norm(b, v);
    }
    w.bloecke = w.bloecke.filter((q) => q.hp > 0); w.b = w.b.filter((b) => b.y < 740);
    for (const g of w.gaben) { g.y += 120 * dt; if (Math.abs(g.x - w.x) < breite() + 12 && Math.abs(g.y - w.y) < 18) { g.weg = true; w.punkte += 30; w.ev.push({ art: 'gabe', x: g.x, y: g.y, n: 30 }); if (g.art === 'breit') w.breit = t + 12; else { const b = w.b[0]; if (b && w.b.length < 4) for (const s of [-1, 1]) w.b.push({ x: b.x, y: b.y, vx: b.vx * .8 + s * v * .5, vy: b.vy || -v }); } } }
    w.gaben = w.gaben.filter((g) => !g.weg && g.y < 740);
    if (!w.bloecke.length) { w.punkte += 200; w.welle++; w.ev.push({ art: 'welle' }); aufbau(); neueKugel(); }
    else if (!w.b.length) { w.ev.push({ art: 'autsch' }); if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else { w.kugel++; neueKugel(); } }
  };
  return w;
}
// Kometenschweif: 15 × 27 Felder. Über den Rand kommt man auf der anderen Seite wieder heraus
export function schlangeWelt(zufall) {
  const rnd = zufall || Math.random, B = 15, H = 26;
  const w = { B, H, punkte: 0, kugel: 1, von: 1, welle: 4, zeit: 0, aus: false, ev: [], teile: [], alt: [], richtung: [0, -1], plan: [], stern: null, gold: null, loecher: [], anteil: 0, gegessen: 0 };
  for (let i = 0; i < 4; i++) w.teile.push([7, 17 + i]); w.alt = w.teile.map((p) => p.slice());
  const frei = () => { for (;;) { const p = [Math.floor(rnd() * B), Math.floor(rnd() * H)], k = w.teile[0]; if (Math.abs(p[0] - k[0]) + Math.abs(p[1] - k[1]) < 4) continue; if ([...w.teile, ...w.loecher, w.stern, w.gold].some((q) => q && q[0] === p[0] && q[1] === p[1])) continue; return p; } };
  w.stern = frei(); let wachsen = 0;
  w.lenke = (x, y) => { const l = w.plan.length ? w.plan[w.plan.length - 1] : w.richtung; if (w.plan.length < 3 && (x !== 0) !== (l[0] !== 0)) w.plan.push([x, y]); };
  w.schritt = (dt) => {
    if (w.aus) return; w.zeit += dt; w.anteil += dt * Math.min(12, 5.2 + w.gegessen * .13);
    if (w.gold && w.zeit > w.gold.bis) w.gold = null;
    if (w.anteil < 1) return; w.anteil -= 1; if (w.plan.length) w.richtung = w.plan.shift();
    const k = w.teile[0], n = [(k[0] + w.richtung[0] + B) % B, (k[1] + w.richtung[1] + H) % H], ist = (q) => q && q[0] === n[0] && q[1] === n[1];
    w.alt = w.teile.map((p) => p.slice());
    if (w.teile.slice(0, wachsen ? undefined : -1).some(ist) || w.loecher.some(ist)) { w.aus = true; w.ev.push({ art: 'autsch', p: n }, { art: 'aus' }); return; }
    w.teile.unshift(n); if (wachsen) { wachsen--; w.alt.push(w.alt[w.alt.length - 1]); } else w.teile.pop();
    if (ist(w.stern) || ist(w.gold)) {
      const g = ist(w.gold), p = g ? 50 : 10 * (1 + Math.floor(w.gegessen / 10)); w.punkte += p; w.ev.push({ art: g ? 'zwinkert' : 'licht', p: n, n: p }); wachsen += 1; w.gegessen++; w.welle = w.teile.length + wachsen;
      if (g) w.gold = null; else w.stern = frei();
      if (w.gegessen % 6 === 0 && w.loecher.length < 12) { w.loecher.push(frei()); w.ev.push({ art: 'loch' }); } if (!w.gold && w.gegessen % 5 === 0) { w.gold = frei(); w.gold.bis = w.zeit + 7; }
    }
  };
  return w;
}
// Ein eigenes kleines Stück, falls kein Internet da ist
export function taktStueck(stufe, zufall) {
  const rnd = zufall || Math.random, BPM = 112, S8 = 30 / BPM, TAKTE = 30, nr = Math.max(0, ['noob', 'rookie', 'amateur', 'pro', 'hero'].indexOf(stufe)), bahnen = nr ? 4 : 3, v = [.6, .8, 1, 1.25, 1.5][nr], noten = [], schlaege = [], akkorde = [[220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [261.6, 329.6, 392, 523.3], [196, 246.9, 293.7, 392]]; let vor = 1;
  for (let i = 0; i < TAKTE * 8 - 4; i++) { const t = Math.floor(i / 8), dicht = t < 4 ? 0 : (t < 12 ? .2 : t < 22 ? .35 : .45) * v, s = i % 8; if (s % 2 === 0) schlaege.push(i * S8); if (s % 4 === 0 || (s % 2 === 0 && rnd() < (t >= 2 ? .72 : .35) * v) || (s % 2 && rnd() < dicht)) { let b = Math.floor(rnd() * bahnen); if (b === vor && rnd() < .7) b = (b + 1 + Math.floor(rnd() * (bahnen - 1))) % bahnen; vor = b; noten.push({ t: i * S8, bahn: b, lang: 0, hz: akkorde[t % 4][b] * 2 }); } }
  return { noten, schlaege, dauer: TAKTE * 8 * S8, bahnen, bpm: BPM, S8, akkord: (t) => akkorde[Math.floor(Math.max(0, t) / (8 * S8)) % 4] };
}
// Aus guten Noten werden richtige Griffe: Akkorde auf den Betonungen und schnelle Läufe zum Rüberwischen
export function taktFein(N, stufe, instr, bahnen) {
  if (instr === 'schlagzeug') return N; const nr = ['noob', 'rookie', 'amateur', 'pro', 'hero'].indexOf(stufe), st = N.map((n) => n.st || 0).sort((a, b) => a - b), grenze = st[Math.floor(st.length * [1, 1, .9, .82, .74][nr])] || 0, luft = [1, 1, .3, .25, .2][nr], dazu = [];
  if (nr > 1) N.forEach((n, i) => { const v = N[i - 1], x = N[i + 1]; if (n.wer < 3 || !((n.st || 0) >= grenze || n.lang > .9) || (v && n.t - v.t < luft) || (x && x.t - n.t < luft)) return; const q = n.lang ? 2 : 1, b = n.bahn + q < bahnen ? n.bahn + q : n.bahn - q; if (b < 0 || b >= bahnen) return; n.ak = 1; dazu.push({ ...n, bahn: b }); });
  N.push(...dazu); N.sort((a, b) => a.t - b.t || a.bahn - b.bahn);
  N.forEach((n, i) => { const v = N[i - 1]; if (v && !n.ak && !v.ak && !v.lang && n.wer >= 3 && n.t - v.t > .01 && n.t - v.t < .24 && v.bahn !== n.bahn) n.hop = 1; }); return N;
}
// Alle zwanzig Sekunden glänzt eine Reihe Steine als Sterne. Wer sie alle trifft, sammelt Sternenkraft
export function taktSterne(N, ab) {
  for (let k = 0; ; k++) { const von = 8 + k * 20; if (!N.length || von > N[N.length - 1].t) return; if (von < ab) continue; const l = N.filter((n) => n.t >= von && n.t < von + 7).slice(0, 12); for (const n of N) if (n.t >= von && n.t < von + 20) n.stern = 0; if (l.length < 4) continue; const e = l[l.length - 1].t; for (const n of N) if (n.t >= von && n.t <= e) n.stern = k + 1; }
}
// Bis zu fünf Sterne, je nachdem, wie viel getroffen wurde
export const taktNote = (w) => { const n = w.treffer + w.weg, q = n ? w.treffer / n : 0; return { q, sterne: w.durch ? 0 : [.3, .55, .75, .88, .96].filter((g) => q >= g).length, voll: n > 0 && !w.weg && !w.durch, perfekt: w.treffer ? w.perfekt / w.treffer : 0 }; };
// Fünf Stufen: von Stufe zu Stufe etwas mehr Töne, etwas schneller und etwas strenger. Nur Noob hat drei Bahnen
export const TAKT_STUFEN = [['noob', 'Noob', 'Drei Bahnen, wenige Töne, viel Zeit.'], ['rookie', 'Rookie', 'Vier Bahnen, immer nur ein Ton.'], ['amateur', 'Amateur', 'Mehr Töne, ab und zu zwei zugleich.'], ['pro', 'Pro', 'Schneller, dichter und strenger.'], ['hero', 'Hero', 'Alles, was das Lied hergibt. Hier kann dich das Publikum auspfeifen.']];
export function taktWelt(zufall, stufe) {
  const st = TAKT_STUFEN.some((x) => x[0] === stufe) ? stufe : 'amateur', nr = TAKT_STUFEN.findIndex((x) => x[0] === st), weit = [.22, .19, .165, .145, .125][nr], genau = [.1, .085, .072, .06, .05][nr], minus = [.012, .018, .024, .029, .034][nr];
  const w = { stufe: st, punkte: 0, kugel: 1, von: 1, welle: 0, zeit: -2, aus: false, ev: [], noten: [], schlaege: [], haupt: [], bahnen: nr ? 4 : 3, dauer: 0, spielt: false, treffer: 0, perfekt: 0, weg: 0, beste: 0, abw: [], haelt: [], kraft: 0, brennt: false, publikum: .55, verloren: {}, liegt: {}, durch: false, wackel: 0 };
  let schlag = 0, achtel = -5;
  w.mal = () => Math.min(4, 1 + Math.floor(w.welle / 10)) * (w.brennt ? 2 : 1);
  const haupt = (s) => s.schlaege.filter((t, i) => i % 4 === (s.eins || 0));
  w.setzen = (s) => { w.stueck = s; w.noten = s.noten.map((n) => ({ ...n })); taktSterne(w.noten, -9); w.schlaege = s.schlaege; w.haupt = haupt(s); w.dauer = s.dauer; w.bahnen = s.bahnen; w.zeit = -2.2; w.spielt = true; w.haelt = []; schlag = 0; achtel = -5; };
  // Das ganze Lied ist jetzt gelesen: ab der Stelle g gelten die neuen Steine
  w.nachlegen = (s, g) => { w.noten = w.noten.filter((n) => n.t < g).concat(s.noten.filter((n) => n.t >= g).map((n) => ({ ...n }))); taktSterne(w.noten, w.zeit + 1); w.schlaege = w.schlaege.filter((t) => t < g).concat(s.schlaege.filter((t) => t >= g)); w.haupt = w.haupt.filter((t) => t < g).concat(haupt(s).filter((t) => t >= g)); w.dauer = s.dauer; };
  const stimmung = (x) => { w.publikum = Math.max(0, Math.min(1, w.publikum + x)); };
  // Ist die Sternreihe zu Ende und kein Stein daneben, gibt es Sternenkraft
  const reihe = (n) => { if (!n.stern || w.verloren[n.stern]) return; if (n.fertig < 0) { w.verloren[n.stern] = 1; return; } if (w.noten.some((q) => q.stern === n.stern && !q.fertig)) return; w.verloren[n.stern] = 2; const vor = w.kraft; w.kraft = Math.min(1, w.kraft + .25); w.ev.push({ art: 'sternreihe', bahn: n.bahn, bereit: vor < .5 && w.kraft >= .5 && !w.brennt }); };
  const treffer = (n, d, finger) => {
    const gut = Math.abs(d) < genau; n.fertig = gut ? 2 : 1; w.treffer++; w.welle++; w.beste = Math.max(w.beste, w.welle); if (gut) w.perfekt++; stimmung((gut ? .014 : .009) * (w.brennt ? 2 : 1));
    const p = (gut ? 20 : 10) * w.mal(); w.punkte += p; if (n.lang) { n.bis = n.t; w.haelt.push(n); n.finger = finger; } w.ev.push({ art: 'treffer', bahn: n.bahn, gut, d, n: p, hz: n.hz, stern: n.stern && w.verloren[n.stern] !== 1, mal: w.welle % 10 === 0 && w.welle <= 30 ? w.mal() : 0, serie: w.welle === 50 || w.welle % 100 === 0 ? w.welle : 0 }); reihe(n);
  };
  const such = (b, f, t, hop) => { let n = null; for (const q of w.noten) { if (q.t > t + f) break; if (!q.fertig && q.bahn === b && t - q.t < f && (!hop || q.hop) && (!n || Math.abs(q.t - t) < Math.abs(n.t - t))) n = q; } return n; };
  // rand: wie weit links (-1) oder rechts (1) in der Bahn getippt wurde. Knapp daneben zählt für die Nachbarbahn
  w.tipp = (bahn, rand, spaet) => {
    if (!w.spielt || w.aus) return; const t = w.zeit + (spaet || 0); let n = such(bahn, weit, t); if (!n && Math.abs(rand || 0) > .45) n = such(bahn + Math.sign(rand), weit * .75, t);
    if (!n) { if (st === 'hero') { w.welle = 0; stimmung(-.012); } w.ev.push({ art: 'leer', bahn }); return; }
    w.abw.push(t - n.t); treffer(n, t - n.t, bahn);
  };
  // Mit dem Finger in die Bahn gerutscht: gilt nur für leuchtende Steine und kostet nie etwas
  w.wisch = (bahn, spaet) => { if (!w.spielt || w.aus) return false; const n = such(bahn, weit, w.zeit + (spaet || 0), true); if (!n) return false; if (n.t > w.zeit + genau) return false; treffer(n, 0, bahn); return true; };
  w.kommtLauf = (bahn) => !!such(bahn, .3, w.zeit, true);
  w.zuenden = () => { if (w.brennt || w.kraft < .5 || !w.spielt || w.aus) return false; w.brennt = true; w.ev.push({ art: 'brennt' }); return true; };
  w.los = (bahn) => { w.haelt = w.haelt.filter((n) => n.finger !== bahn || (n.ab = w.zeit, false)); };
  w.schritt = (dt) => {
    if (w.aus || !w.spielt) return; w.zeit += dt; const t = w.zeit;
    for (const n of w.noten) { if (n.t > t) break; if (n.fertig) continue; if (n.hop && w.liegt[n.bahn] && w.welle > 0 && t - n.t < weit) { treffer(n, 0, n.bahn); continue; } if (t - n.t > weit) { n.fertig = -1; w.weg++; w.welle = 0; stimmung(-minus); w.ev.push({ art: 'daneben', bahn: n.bahn }); reihe(n); } }
    w.haelt = w.haelt.filter((n) => { const bis = Math.min(t, n.t + n.lang); while (bis - n.bis >= .1) { n.bis += .1; w.punkte += 2 * w.mal(); } if (n.stern && w.verloren[n.stern] !== 1 && w.wackel > .2) w.kraft = Math.min(1, w.kraft + dt * .05); if (t >= n.t + n.lang) { n.ab = t; w.ev.push({ art: 'gehalten', bahn: n.bahn }); return false; } return true; });
    if (w.brennt) { w.kraft = Math.max(0, w.kraft - dt / 18); if (!w.kraft) { w.brennt = false; w.ev.push({ art: 'erloschen' }); } }
    while (schlag < w.schlaege.length && w.schlaege[schlag] <= t) { schlag++; w.ev.push({ art: 'schlag' }); }
    if (w.stueck.S8) { const a = Math.floor(t / w.stueck.S8); if (a > achtel) { achtel = a; if (a >= -4) w.ev.push({ art: 'takt', s: a, t }); } }
    // Nur auf „Hero“ pfeift das Publikum einen von der Bühne
    if (st === 'hero' && !w.publikum && t > 15) { w.durch = true; w.spielt = false; w.ev.push({ art: 'liedaus' }); return; }
    const letzte = w.noten.length ? w.noten[w.noten.length - 1] : null; if (t > w.dauer + .3 || (letzte && t > letzte.t + letzte.lang + 7)) { w.spielt = false; w.ev.push({ art: 'liedaus' }); }
  };
  if (zufall !== undefined) w.setzen(taktStueck(st, zufall));
  return w;
}
// Farbfolge: vier Planeten leuchten auf, nachtippen, jedes Mal einer mehr. Ein Fehler ist erlaubt
export function folgeWelt(zufall) {
  const rnd = zufall || Math.random;
  const w = { punkte: 0, kugel: 1, von: 2, welle: 1, zeit: 0, aus: false, ev: [], folge: [], zeigt: true, i: 0, warte: 1.2, an: [0, 0, 0, 0], ort: [[200, 180], [312, 320], [200, 460], [88, 320]] };
  const mehr = () => { let n = Math.floor(rnd() * 4); const l = w.folge.length; if (l > 1 && w.folge[l - 1] === n && w.folge[l - 2] === n) n = (n + 1) % 4; w.folge.push(n); }; mehr(); mehr();
  const zeig = (s) => { w.zeigt = true; w.i = 0; w.warte = s; };
  w.tipp = (n) => {
    if (w.zeigt || w.aus) return; w.an[n] = w.zeit + .25;
    if (w.folge[w.i] !== n) { w.ev.push({ art: 'autsch', n }); if (w.kugel >= w.von) { w.aus = true; w.ev.push({ art: 'aus' }); } else { w.kugel++; zeig(1.5); } return; }
    w.ev.push({ art: 'ton', n }); if (++w.i < w.folge.length) return; w.punkte += 100; w.welle++; w.ev.push({ art: 'geschafft' }); mehr(); zeig(1.2);
  };
  w.schritt = (dt) => {
    w.zeit += dt; if (w.aus || !w.zeigt || (w.warte -= dt) > 0) return;
    if (w.i >= w.folge.length) { w.zeigt = false; w.i = 0; w.ev.push({ art: 'dran' }); return; }
    const d = Math.max(.24, .56 - w.folge.length * .025); w.an[w.folge[w.i]] = w.zeit + d; w.ev.push({ art: 'ton', n: w.folge[w.i], d }); w.i++; w.warte = d + .14;
  };
  return w;
}
