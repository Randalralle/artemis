// Gezeichnete Bausteine der Spiele: Bretter, Hände, Augen, Karten, Rätselgitter
export const SPIEL_TEILE = function(f) {
  // Leuchten entsteht aus übereinanderliegenden Linien, das kostet fast nichts
  var T = Math.PI * 2, n1 = function(v) { return Math.round(v * 10) / 10; }, S = {};
  var glut = function(d, farbe, b, extra) { return [[4.2, 0.10], [2.3, 0.22], [1, 1]].map(function(s) { return '<path d="' + d + '" stroke="' + farbe + '" stroke-width="' + n1(b * s[0]) + '" stroke-opacity="' + s[1] + '" stroke-linecap="round" stroke-linejoin="round" fill="none"' + (extra || "") + '/>'; }).join("") + '<path d="' + d + '" stroke="#fff" stroke-width="' + n1(b * 0.32) + '" stroke-opacity=".75" stroke-linecap="round" stroke-linejoin="round" fill="none"' + (extra || "") + '/>'; };
  var bogen = function(x, y, r, a, b) { return "M" + n1(x + Math.cos(a) * r) + " " + n1(y + Math.sin(a) * r) + "A" + n1(r) + " " + n1(r) + " 0 " + (b - a > Math.PI ? 1 : 0) + " 1 " + n1(x + Math.cos(b) * r) + " " + n1(y + Math.sin(b) * r); };
  var verlauf = function(id, x, y, st) { return '<radialGradient id="' + id + '" cx="' + x + '" cy="' + y + '" r=".62">' + st.map(function(s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] === undefined ? "" : ' stop-opacity="' + s[2] + '"') + '/>'; }).join("") + '</radialGradient>'; };
  // Aus einer Designfarbe hellere (k > 0) oder dunklere (k < 0) Töne mischen
  S.ton = function(h, k) { var z = k > 0 ? [255, 255, 255] : [5, 6, 14], a = Math.abs(k), n = parseInt(String(h).slice(1, 7), 16) || 0; return "#" + [n >> 16 & 255, n >> 8 & 255, n & 255].map(function(v, i) { return (256 + Math.round(v + (z[i] - v) * a)).toString(16).slice(1); }).join(""); };
  S.glut = glut;
  S.defs = '<defs>' + verlauf("spIris", 0.5, 0.5, [[0.2, f.gelb], [0.38, f.rosa], [0.6, f.flieder], [0.85, S.ton(f.blau, -0.5)], [1, S.ton(f.blau, -0.93)]]) + verlauf("spInnen", 0.5, 0.5, [[0.3, f.flieder, 0.4], [0.8, f.blau, 0.16], [1, "#060818", 0.9]])
      + verlauf("spWelt", 0.33, 0.28, [[0, "#F2FBFF"], [0.16, f.tuerkis], [0.5, S.ton(f.tuerkis, -0.4)], [0.85, S.ton(f.tuerkis, -0.76)], [1, "#050B1E"]]) + verlauf("spMulde", 0.5, 0.62, [[0, S.ton(f.blau, -0.86)], [0.7, S.ton(f.blau, -0.93)], [1, "#04050B"]]) + verlauf("spFeld", 0.5, 0.4, [[0, f.flieder, 0.2], [0.55, f.blau, 0.08], [1, "#000", 0]]) + '</defs>';
  // Der Schmuck um ihre Iris je nach Art: astral mit Umlaufbahn und Sternen, cyber mit Ringen und Strichen, sonst gemischt
  S.ringe = function(x, y, r) {
      if (f.art === "astral") return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + n1(r * 1.2) + '" ry="' + n1(r * 0.34) + '" transform="rotate(-24 ' + x + ' ' + y + ')" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.035) + '" opacity=".65"/>'
          + [[1.2, -0.42, 0.075, f.gelb], [1.2, 2.72, 0.06, "#fff"], [0.86, 1.1, 0.045, "#fff"], [0.85, 4.2, 0.05, f.rosa], [0.82, 3.5, 0.035, "#fff"], [0.86, 5.3, 0.035, f.tuerkis], [0.84, 2.0, 0.035, f.gelb]].map(function(s) { return '<circle cx="' + n1(x + Math.cos(s[1]) * r * s[0]) + '" cy="' + n1(y + Math.sin(s[1]) * r * s[0]) + '" r="' + n1(r * s[2]) + '" fill="' + s[3] + '"/>'; }).join("");
      var i, o = "", c = f.art === "cyber";
      if (c) for (i = 0; i < 24; i++) o += "M" + n1(x + Math.cos(i / 24 * T) * r * 0.74) + " " + n1(y + Math.sin(i / 24 * T) * r * 0.74) + "L" + n1(x + Math.cos(i / 24 * T) * r * (i % 6 ? 0.8 : 0.96)) + " " + n1(y + Math.sin(i / 24 * T) * r * (i % 6 ? 0.8 : 0.96));
      return (c ? '<path d="' + o + '" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.03) + '"/>' : "") + '<path d="' + bogen(x, y, r * 0.84, 3.5, 4.9) + bogen(x, y, r * 0.84, 0.35, 1.75) + '" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.07) + '" stroke-linecap="' + (c ? "butt" : "round") + '"/><path d="' + bogen(x, y, r * 1.13, 5.2, 5.9) + bogen(x, y, r * 1.13, 2.05, 2.75) + '" stroke="' + f.rosa + '" stroke-width="' + n1(r * 0.045) + '" stroke-linecap="' + (c ? "butt" : "round") + '"/>';
  };
  // Artemis' Zeichen: ihr eigenes Auge
  S.auge = function(x, y, r, kl) {
      var i, s = "", ir = r * 0.68;
      for (i = 0; i < 18; i++) { var w = i / 18 * T + 0.1; s += "M" + n1(x + Math.cos(w) * ir * 0.42) + " " + n1(y + Math.sin(w) * ir * 0.42) + "L" + n1(x + Math.cos(w + 0.14) * ir * (i % 2 ? 0.92 : 0.76)) + " " + n1(y + Math.sin(w + 0.14) * ir * (i % 2 ? 0.92 : 0.76)); }
      return '<g' + (kl || "") + '><circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 1.16) + '" fill="' + f.blau + '" opacity=".1"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#060818"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#spInnen)" stroke="' + f.blau + '" stroke-width="' + n1(r * 0.07) + '"/>'
          + '<circle cx="' + x + '" cy="' + y + '" r="' + n1(ir) + '" fill="url(#spIris)"/><path d="' + s + '" stroke="#fff" stroke-opacity=".38" stroke-width="' + n1(r * 0.035) + '"/>'
          + S.ringe(x, y, r)
          + '<circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 0.26) + '" fill="#03030C"/><circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 0.09) + '" fill="' + f.blau + '"/><circle cx="' + n1(x - r * 0.24) + '" cy="' + n1(y - r * 0.27) + '" r="' + n1(r * 0.11) + '" fill="#fff" opacity=".92"/><circle cx="' + n1(x + r * 0.24) + '" cy="' + n1(y + r * 0.24) + '" r="' + n1(r * 0.05) + '" fill="#fff" opacity=".7"/></g>';
  };
  // Dein Zeichen: ein kleiner Planet mit Ring
  S.welt = function(x, y, r, kl) {
      return '<g' + (kl || "") + '><circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 1.16) + '" fill="' + f.tuerkis + '" opacity=".1"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#spWelt)"/><g opacity=".55" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.06) + '" stroke-linecap="round"><path d="M' + n1(x - r * 0.72) + ' ' + n1(y - r * 0.14) + 'q' + n1(r * 0.6) + ' ' + n1(r * 0.26) + ' ' + n1(r * 1.35) + ' ' + n1(-r * 0.1) + 'M' + n1(x - r * 0.6) + ' ' + n1(y + r * 0.42) + 'q' + n1(r * 0.6) + ' ' + n1(r * 0.24) + ' ' + n1(r * 1.1) + ' ' + n1(-r * 0.08) + '"/></g><path d="' + bogen(x, y, r * 0.95, 2.4, 5.4) + '" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.07) + '" stroke-linecap="round"/><ellipse cx="' + n1(x - r * 0.36) + '" cy="' + n1(y - r * 0.44) + '" rx="' + n1(r * 0.2) + '" ry="' + n1(r * 0.12) + '" transform="rotate(-38 ' + n1(x - r * 0.36) + ' ' + n1(y - r * 0.44) + ')" fill="#fff" opacity=".85"/></g>';
  };
  S.kreuz = function(x, y, r, kl) {
      var d = "M" + (x - r) + " " + (y - r) + "L" + (x + r) + " " + (y + r) + "M" + (x + r) + " " + (y - r) + "L" + (x - r) + " " + (y + r), e = "";
      [[-1, -1], [1, 1], [1, -1], [-1, 1]].forEach(function(q) { e += '<circle cx="' + (x + q[0] * r) + '" cy="' + (y + q[1] * r) + '" r="' + n1(r * 0.13) + '" fill="#fff"/>'; });
      return '<g' + (kl || "") + '>' + glut(d, f.tuerkis, r * 0.2) + e + '<path d="M' + x + ' ' + (y - r * 0.42) + 'L' + (x + r * 0.42) + ' ' + y + 'L' + x + ' ' + (y + r * 0.42) + 'L' + (x - r * 0.42) + ' ' + y + 'Z" fill="#061420" stroke="' + f.tuerkis + '" stroke-width="' + n1(r * 0.08) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 0.13) + '" fill="#fff"/></g>';
  };
  // Sterne und Bahnen im Hintergrund, immer dieselben
  S.sterne = function(b, h, n, k) {
      var o = "", s = 7, z = function() { s = (s * 16807) % 2147483647; return s / 2147483647; }, i, F = ["#fff", f.blau, f.rosa, f.gelb, f.tuerkis];
      for (i = 0; i < n; i++) o += '<circle cx="' + n1(z() * b) + '" cy="' + n1(z() * h) + '" r="' + n1((0.5 + z() * 1.1) * (k || 1)) + '" fill="' + F[i % 5] + '" opacity="' + (0.25 + z() * 0.6).toFixed(2) + '"/>';
      return o;
  };
  S.brett = function(feld, zug, sieg) {
      var o = S.defs, kl = function(i) { return sieg.length ? (sieg.indexOf(i) >= 0 ? ' class="sp-sieg"' : ' opacity=".28"') : i === zug ? ' class="sp-neu"' : ""; }, mitte = function(i, s) { return [i % s * 100 + 50, Math.floor(i / s) * 100 + 50]; }, a, b;
      if (feld.length === 9) {
          o += '<circle cx="150" cy="150" r="150" fill="url(#spFeld)"/>' + S.sterne(300, 300, 34) + [[f.blau, 143], [f.rosa, 104], [f.gelb, 62]].map(function(k) { return '<circle cx="150" cy="150" r="' + k[1] + '" stroke="' + k[0] + '" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".5"/>'; }).join("");
          o += glut("M100 12V288M200 12V288M12 100H288M12 200H288", f.blau, 2.2);
          [[100, 100], [200, 100], [100, 200], [200, 200]].forEach(function(p) { o += '<path d="M' + p[0] + ' ' + (p[1] - 7) + 'l7 7l-7 7l-7 -7Z" fill="#050814" stroke="' + f.flieder + '" stroke-width="1.8"/>'; });
          [[100, 12], [200, 12], [100, 288], [200, 288], [12, 100], [288, 100], [12, 200], [288, 200]].forEach(function(p) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#fff"/>'; });
          feld.forEach(function(w, i) { var p = mitte(i, 3); if (w === 1) o += S.kreuz(p[0], p[1], 25, kl(i)); if (w === 2) o += S.auge(p[0], p[1], 33, kl(i)); });
          if (sieg.length) { a = mitte(sieg[0], 3); b = mitte(sieg[2], 3); o += '<path d="M' + a + 'L' + b + '" stroke="' + f.gelb + '" stroke-width="16" stroke-opacity=".14" stroke-linecap="round"/><path d="M' + a + 'L' + b + '" stroke="' + f.gelb + '" stroke-width="2.5" stroke-dasharray=".1 8" stroke-linecap="round"/>'; }
      } else {
          o += '<ellipse cx="350" cy="300" rx="390" ry="350" fill="url(#spFeld)"/><rect x="2" y="2" width="696" height="596" rx="46" fill="' + S.ton(f.blau, -0.94) + '"/>' + S.sterne(700, 600, 46, 1.8) + glut("M48 2H652A46 46 0 0 1 698 48V552A46 46 0 0 1 652 598H48A46 46 0 0 1 2 552V48A46 46 0 0 1 48 2Z", f.blau, 4);
          o += '<path d="M60 598v34M640 598v34M30 634h60M610 634h60" stroke="' + f.flieder + '" stroke-width="6" stroke-linecap="round" opacity=".8"/>';
          feld.forEach(function(w, i) { var p = mitte(i, 7), r = Math.floor(i / 7); o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="41" fill="url(#spMulde)" stroke="' + f.blau + '" stroke-opacity=".38" stroke-width="2.5"/>' + (w ? '' : '<path d="' + bogen(p[0], p[1], 34, 0.5, 2.6) + '" stroke="' + f.flieder + '" stroke-opacity=".3" stroke-width="2.5" stroke-linecap="round"/>');
              if (w) o += (w === 1 ? S.welt : S.auge)(p[0], p[1], w === 1 ? 36 : 34, kl(i) + ' style="--h:-' + (r * 100 + 90) + 'px"'); });
          if (sieg.length) { a = mitte(sieg[0], 7); b = mitte(sieg[3], 7); o += '<path d="M' + a + 'L' + b + '" stroke="' + f.gelb + '" stroke-width="60" stroke-opacity=".12" stroke-linecap="round"/><path d="M' + a + 'L' + b + '" stroke="' + f.gelb + '" stroke-width="6" stroke-dasharray=".1 18" stroke-linecap="round"/>'; }
      }
      return o;
  };
  // Schere, Stein, Papier als Leuchtfiguren auf einer Umlaufbahn. „raten“ ist das Fragezeichen davor
  S.hand = function(was, farbe) {
      var o = '<circle cx="60" cy="60" r="56" fill="url(#spFeld)"/><circle cx="60" cy="60" r="54" stroke="' + farbe + '" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".7"/><path d="' + bogen(60, 60, 54, 3.6, 4.5) + bogen(60, 60, 54, 0.45, 1.35) + '" stroke="' + farbe + '" stroke-width="2.6" stroke-linecap="round"/>', fl = function(d, al) { return '<path d="' + d + '" fill="' + farbe + '" opacity="' + al + '"/>'; };
      if (was === "schere") o += fl("M58 62L36 24Q32 18 37 20L64 56Z", 0.4) + fl("M62 62L84 24Q88 18 83 20L56 56Z", 0.24) + glut("M58 62L36 24Q32 18 37 20L70 72M62 62L84 24Q88 18 83 20L50 72", farbe, 2.4) + glut("M43 74a11 11 0 1 0 .1 0M77 74a11 11 0 1 0 .1 0", farbe, 3.2) + '<circle cx="60" cy="58" r="3.4" fill="#fff"/>';
      else if (was === "stein") o += fl("M30 70L38 42L60 30L52 54Z", 0.42) + fl("M60 30L84 40L92 64L68 58L52 54Z", 0.2) + fl("M30 70L52 54L68 58L62 90L42 88Z", 0.12) + fl("M92 64L82 84L62 90L68 58Z", 0.3) + glut("M30 70L38 42L60 30L84 40L92 64L82 84L62 90L42 88Z", farbe, 2.8) + '<path d="M60 30L52 54L30 70M52 54L68 58L92 64M68 58L62 90M38 42L52 54M84 40L68 58" stroke="' + farbe + '" stroke-width="1.4" opacity=".8"/><circle cx="48" cy="46" r="2.4" fill="#fff"/>';
      else if (was === "papier") o += fl("M36 26H70L86 42V94H36Z", 0.13) + fl("M70 26L86 42H70Z", 0.5) + glut("M36 26H70L86 42V94H36ZM70 26V42H86", farbe, 2.6) + '<path d="M45 52H77M45 61H70M45 70H77M45 79H62" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>';
      else o += glut("M48 48a12 12 0 1 1 18 10c-4 2.500 -6 5 -6 10", farbe, 3.4) + '<circle cx="60" cy="80" r="3.200" fill="#fff"/>';
      return S.defs + o;
  };
  // Schiffe versenken: 8 mal 8 Felder als Radar. schuss: 1 Wasser, 2 Treffer. schiffe: was man sehen darf
  S.meer = function(schuss, schiffe, wrack, letzter, farbe) {
      var o = S.defs + '<rect x="2" y="2" width="316" height="316" rx="22" fill="' + S.ton(f.blau, -0.93) + '"/><circle cx="160" cy="160" r="158" fill="url(#spFeld)"/>' + S.sterne(320, 320, 30) + [40, 80, 120, 156].map(function(r) { return '<circle cx="160" cy="160" r="' + r + '" stroke="' + farbe + '" stroke-width="1.2" stroke-dasharray=".1 6" stroke-linecap="round" opacity=".5"/>'; }).join(""), i, d = "", m = function(k) { return [k % 8 * 40 + 20, Math.floor(k / 8) * 40 + 20]; };
      for (i = 1; i < 8; i++) d += "M" + i * 40 + " 4V316M4 " + i * 40 + "H316";
      o += '<path d="' + d + '" stroke="' + farbe + '" stroke-width="1" opacity=".22"/>' + glut("M24 2H296A22 22 0 0 1 318 24V296A22 22 0 0 1 296 318H24A22 22 0 0 1 2 296V24A22 22 0 0 1 24 2Z", farbe, 2);
      (schiffe || []).forEach(function(s) {
          var a = m(s[0]), b = m(s[s.length - 1]), q = a[1] === b[1], x = a[0] - 15, y = a[1] - 15, w = b[0] - a[0] + 30, h = b[1] - a[1] + 30, weg = s.every(function(k) { return schuss[k] === 2; }), c = weg ? "#6B6F85" : f.flieder;
          // Raumschiff von oben: spitzer Bug, Kante, Fenster
          var p = q ? "M" + (x + 2) + " " + (y + 5) + "L" + (x + w - 13) + " " + y + "L" + (x + w) + " " + (y + 15) + "L" + (x + w - 13) + " " + (y + 30) + "L" + (x + 2) + " " + (y + 25) + "Z" : "M" + (x + 5) + " " + (y + h - 2) + "L" + x + " " + (y + 13) + "L" + (x + 15) + " " + y + "L" + (x + 30) + " " + (y + 13) + "L" + (x + 25) + " " + (y + h - 2) + "Z";
          o += '<g' + (weg ? ' opacity=".6"' : "") + '><path d="' + p + '" fill="' + S.ton(f.flieder, -0.68) + '"/><path d="' + (q ? "M" + (x + 2) + " " + (y + 5) + "L" + (x + w - 13) + " " + y + "L" + (x + w) + " " + (y + 15) + "H" + (x + 2) + "Z" : "M" + (x + 5) + " " + (y + h - 2) + "L" + x + " " + (y + 13) + "L" + (x + 15) + " " + y + "V" + (y + h - 2) + "Z") + '" fill="' + c + '" opacity=".38"/><path d="' + p + '" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>';
          s.forEach(function(k) { var z = m(k); o += '<circle cx="' + z[0] + '" cy="' + z[1] + '" r="3" fill="' + f.tuerkis + '"/>'; }); o += "</g>";
      });
      schuss.forEach(function(s, k) {
          if (!s) return; var z = m(k), x = z[0], y = z[1], kl = k === letzter ? ' class="sp-neu"' : "";
          if (s === 1) o += '<g' + kl + '><circle cx="' + x + '" cy="' + y + '" r="8" stroke="' + farbe + '" stroke-width="1.4" opacity=".45"/><circle cx="' + x + '" cy="' + y + '" r="3" fill="' + farbe + '" opacity=".75"/></g>';
          else { var w = wrack.indexOf(k) >= 0, t = w ? f.gelb : f.rosa; o += '<g' + kl + '><circle cx="' + x + '" cy="' + y + '" r="19" fill="' + t + '" opacity=".16"/><path d="M' + x + ' ' + (y - 15) + 'l3.500 9l9 -4l-4 9l9 5l-10 2l1 10l-8 -6l-8 6l1 -10l-10 -2l9 -5l-4 -9l9 4Z" fill="' + S.ton(t, -0.35) + '" stroke="' + t + '" stroke-width="2" stroke-linejoin="round"/><circle cx="' + x + '" cy="' + (y + 1) + '" r="4" fill="#fff"/></g>'; }
      });
      return o;
  };
  // Sudoku. v.vor: vorgegeben, v.falsch: rot, v.notiz: kleine Zahlen als Bits, w: gewähltes Feld
  var schrift = function(x, y, g, farbe, t, d) { return '<text x="' + n1(x) + '" y="' + n1(y + g * 0.355) + '" font-size="' + n1(g) + '" fill="' + farbe + '" text-anchor="middle" font-weight="' + (d || 400) + '">' + t + '</text>'; };
  S.sudoku = function(v, w) {
    var n = v.n, c = 360 / n, kb = n === 4 ? 2 : 3, kh = n === 9 ? 3 : 2, o = S.defs + '<rect width="360" height="360" rx="16" fill="' + S.ton(f.blau, -0.9) + '"/>', d = "", e = "", i, z = w >= 0 ? v.feld[w] : 0, R = function(k) { return [k % n, Math.floor(k / n)]; }, W = w >= 0 ? R(w) : null;
    var kasten = function(p) { return Math.floor(p[1] / kh) * n + Math.floor(p[0] / kb); };
    v.feld.forEach(function(x, k) {
      var p = R(k), a = v.falsch.indexOf(k) >= 0 ? [f.rosa, 0.3] : k === w ? [f.gelb, 0.32] : z && x === z ? [f.flieder, 0.34] : W && (p[0] === W[0] || p[1] === W[1] || kasten(p) === kasten(W)) ? [f.blau, 0.13] : kasten(p) % 2 ? null : ["#FFFFFF", 0.03];
      if (a) o += '<rect x="' + n1(p[0] * c + 1) + '" y="' + n1(p[1] * c + 1) + '" width="' + n1(c - 2) + '" height="' + n1(c - 2) + '" rx="' + n1(c * 0.16) + '" fill="' + a[0] + '" opacity="' + a[1] + '"/>';
    });
    for (i = 1; i < n; i++) { if (i % kb) d += "M" + n1(i * c) + " 5V355"; else e += "M" + n1(i * c) + " 3V357"; if (i % kh) d += "M5 " + n1(i * c) + "H355"; else e += "M3 " + n1(i * c) + "H357"; }
    o += '<path d="' + d + '" stroke="' + f.blau + '" stroke-width="1" opacity=".32"/><path d="' + e + '" stroke="' + f.blau + '" stroke-width="2.4" opacity=".85"/>' + glut("M16 1H344A15 15 0 0 1 359 16V344A15 15 0 0 1 344 359H16A15 15 0 0 1 1 344V16A15 15 0 0 1 16 1Z", f.blau, 2);
    v.feld.forEach(function(x, k) {
      var p = R(k), X = (p[0] + 0.5) * c, Y = (p[1] + 0.5) * c, m;
      if (x) o += schrift(X, Y, c * 0.62, v.vor[k] ? "#F5F5F4" : v.falsch.indexOf(k) >= 0 ? f.rosa : v.fest[k] ? f.gelb : f.tuerkis, x, v.vor[k] ? 600 : 500);
      else if (v.notiz[k]) for (m = 1; m <= n; m++) if (Math.floor(v.notiz[k] / Math.pow(2, m)) % 2) o += schrift(X + ((m - 1) % 3 - 1) * c * 0.29, Y + (Math.floor((m - 1) / 3) - 1) * c * 0.29, c * 0.27, f.gelb, m, 500);
    });
    return o;
  };
  // Kreuzworträtsel. an: Felder des gewählten Wortes, w: gewähltes Feld
  S.kreuzwort = function(v, an, w) {
    var o = "", nr = {}, rot = {};
    v.worte.forEach(function(x) { nr[x.i] = x.nr; if (x.z === 2) for (var a = 0; a < x.l; a++) rot[x.i + a * (x.r ? v.b : 1)] = 1; });
    v.fest.forEach(function(z, k) {
      if (z === 2) return; var x = k % v.b * 40, y = Math.floor(k / v.b) * 40, t = z === 1 ? f.tuerkis : k === w ? f.gelb : an.indexOf(k) >= 0 ? f.flieder : f.blau;
      o += '<rect x="' + (x + 1.5) + '" y="' + (y + 1.5) + '" width="37" height="37" rx="7" fill="' + S.ton(t, k === w ? -0.55 : z === 1 || an.indexOf(k) >= 0 ? -0.72 : -0.84) + '" stroke="' + t + '" stroke-width="' + (k === w ? 2.6 : 1.4) + '" stroke-opacity="' + (k === w || an.indexOf(k) >= 0 ? 1 : 0.6) + '"/>';
      if (nr[k]) o += '<text x="' + (x + 5) + '" y="' + (y + 13) + '" font-size="10.5" fill="#CFD3E6">' + nr[k] + '</text>';
      if (v.eing[k]) o += schrift(x + 20.5, y + 22.5, 23, z === 1 ? "#F5F5F4" : rot[k] ? f.rosa : f.gelb, v.eing[k], 600);
    });
    return o;
  };
  // Rechenkreuz: Vorgegebenes ruhig, Lücken leuchten
  S.rechnen = function(v, w) {
    var o = "", rot = {}, gut = {};
    v.glei.forEach(function(q) { for (var a = 0; a < 5; a++) { var k = q.i + a * (q.r ? v.b : 1); if (q.z === 2) rot[k] = 1; if (q.z === 1) gut[k] = 1; } });
    v.zelle.forEach(function(t, k) {
      if (!t) return; var x = k % v.b * 40, y = Math.floor(k / v.b) * 40, leer = t === "?" || v.eing[k], wert = leer ? v.eing[k] : t, zahl = leer || /[0-9]/.test(t);
      if (!zahl) { o += schrift(x + 20, y + 21.5, 23, gut[k] ? f.tuerkis : f.flieder, t, 500); return; }
      var c = k === w ? f.gelb : leer ? (v.fest[k] ? f.tuerkis : rot[k] ? f.rosa : f.blau) : f.flieder;
      o += '<rect x="' + (x + 1.5) + '" y="' + (y + 1.5) + '" width="37" height="37" rx="8" fill="' + S.ton(c, k === w ? -0.55 : leer ? -0.74 : -0.88) + '" stroke="' + c + '" stroke-width="' + (k === w ? 2.6 : leer ? 1.6 : 0.8) + '" stroke-opacity="' + (k === w || leer ? 1 : 0.45) + '"/>';
      if (wert) o += schrift(x + 20, y + 21.5, String(wert).length > 2 ? 17 : 21, !leer || v.fest[k] ? "#F5F5F4" : rot[k] ? f.rosa : f.gelb, wert, 600);
    });
    return o;
  };
  // Wortsuche: Gefundenes bekommt eine leuchtende Kapsel, deine türkis, ihre rosa
  S.suche = function(v) {
    var c = 360 / v.gr, m = function(k) { return [(k % v.gr + 0.5) * c, (Math.floor(k / v.gr) + 0.5) * c]; }, o = S.defs + '<rect width="360" height="360" rx="18" fill="' + S.ton(f.blau, -0.9) + '"/>' + glut("M18 1H342A17 17 0 0 1 359 18V342A17 17 0 0 1 342 359H18A17 17 0 0 1 1 342V18A17 17 0 0 1 18 1Z", f.blau, 2);
    v.treffer.forEach(function(t, i) { var a = m(t.a), b = m(t.b), q = "M" + n1(a[0]) + " " + n1(a[1]) + "L" + n1(b[0] + 0.1) + " " + n1(b[1]), F = t.wer === 1 ? f.tuerkis : f.rosa; o += '<g' + (i === v.treffer.length - 1 ? ' class="sp-blitz"' : "") + '><path d="' + q + '" stroke="' + F + '" stroke-width="' + n1(c * 0.8) + '" stroke-linecap="round" opacity=".85"/><path d="' + q + '" stroke="' + S.ton(F, -0.68) + '" stroke-width="' + n1(c * 0.8 - 3) + '" stroke-linecap="round"/></g>'; });
    v.buch.split("").forEach(function(b, k) { var p = m(k); o += schrift(p[0], p[1], c * 0.56, "#F5F5F4", b, 500); });
    return o;
  };
  // Rückseite einer Karte: Artemis' Iris mit Bahnen
  S.rueck = function() {
      return '<rect x="2" y="2" width="96" height="96" rx="16" fill="' + S.ton(f.blau, -0.86) + '" stroke="' + S.ton(f.blau, -0.45) + '" stroke-width="2"/><circle cx="50" cy="50" r="48" fill="url(#spFeld)"/><circle cx="50" cy="50" r="37" stroke="' + f.flieder + '" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round" opacity=".7"/>' + S.ringe(50, 50, 32) + '<circle cx="50" cy="50" r="19" fill="url(#spIris)"/><circle cx="50" cy="50" r="7.500" fill="#03030C"/><circle cx="44" cy="43" r="3.200" fill="#fff" opacity=".9"/>';
  };
  return S;
    };
