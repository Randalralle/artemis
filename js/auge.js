// Das Auge: Artemis zeigt sich als Auge in einer Kugel, das schaut, blinzelt und im Seelenbild zu Bildern wird.
// motor() zeichnet nur in seine eigene kleine Fläche. Wo sie schwebt und wie groß sie ist, macht die Klasse Auge per Verschiebung, das übernimmt die Grafikkarte.
export function motor(blatt) {
    var N = 18, O = 13, J = 72, T = Math.PI * 2, g = blatt.getContext("2d");
    var mix = function(a, b, t) { return a + (b - a) * t; }, zuf = function(a, b) { return a + Math.random() * (b - a); }, rund = function(f) { return Math.round(f[0]) + "," + Math.round(f[1]) + "," + Math.round(f[2]); };
    // Stimmung: Tempo, Unruhe der Linien, Größe, Helligkeit, Lid (1 = offen), Blickweite, Leitfarbe, Pupille
    var ST = {
        ruhig: [0.55, 0.06, 1, 0.95, 0.9, 0.5, 0, 1], neugierig: [1.25, 0.075, 1.06, 1, 1.18, 1, 1, 1.16], froh: [1.7, 0.085, 1.1, 1, 1, 0.6, 2, 1.28],
        denkt: [0.4, 0.03, 0.88, 0.85, 0.7, 0.35, 3, 0.86], beleidigt: [0.8, 0.16, 0.88, 0.9, 0.52, 0.2, 4, 0.68], muede: [0.28, 0.035, 0.92, 0.75, 0.42, 0.25, 3, 0.92], schlaf: [0.16, 0.02, 0.8, 0.62, 0, 0, 3, 0.9]
    };
    var STERNE = [], i;
    for (i = 0; i < 46; i++) STERNE.push([((i * 0.618) % 1) * 1.5 + 0.72, i * 2.39996, 0.5 + ((i * 7) % 5) / 5, i]);
    var a = {
        technik: 1, stufe: 1, stim: "ruhig", farben: ["#8AB4F8", "#78D9C6", "#FDD663", "#C5A3F5", "#F28BB8"], zu: 0, morphZiel: 0, morph: 0, form: null, nah: 0, pegelZiel: 0, takt: 0, musik: false, wx: 0, wy: 0,
        blick: [0, 0], blickZiel: [0, 0], naechsterBlick: 0, uhr: zuf(0, 60), blinz: 0, zuQ: 1, ruhe: false
    };
    a.naechsterBlinz = a.uhr + 2; a.naechsterBlick = a.uhr;
    var z = ST.ruhig.slice(), far = null, punkte = [], pegel = 0, nah = 0, phase = 0, pup = 1, offen = 0.9, schraeg = 0, funkeln = 0, traum = [], lagen = null, lagenWas = "", S = 0, R = 0;
    for (i = 0; i < N; i++) punkte.push(new Float32Array(J * 2));
    var hexe = function(h) { return [1, 3, 5].map(function(i) { return parseInt(h.slice(i, i + 2), 16); }); };

    // Alles, was viel rechnet (Fasern, Nebel, Leuchten), wird einmal gemalt und danach nur noch gedreht
    var malen = function() {
        var was = a.farben.join() + a.technik + (a.stufe ? "s" : "v") + S;
        if (lagenWas === was) return;
        lagenWas = was;
        var f = a.farben.map(hexe), M = Math.round(Math.min(230, Math.max(90, R * 0.72))), B = M * 2, astral = a.technik < 2, W = [255, 255, 255], sd = 7;
        var zf = function() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, cs = function(c, al) { return "rgba(" + rund(c) + "," + al + ")"; }, mi = function(c, d, t) { return c.map(function(v, i) { return mix(v, d[i], t); }); };
        var neu = function(b) { var c = document.createElement("canvas"); c.width = c.height = b; return [c, c.getContext("2d")]; };
        var schein = function(c, x, y, r0, r1, stufen) { var v = c.createRadialGradient(x, y, r0, x, y, r1); stufen.forEach(function(s) { v.addColorStop(s[0], s[1]); }); return v; };
        // Iris
        var eins = neu(B), p = eins[1], k = M / 220, n, w, r, x, y, d, q;
        p.beginPath(); p.arc(M, M, M * 0.985, 0, T); p.clip();
        p.fillStyle = schein(p, M, M, M * 0.2, M, [[0, cs(mi(f[2], [40, 10, 30], 0.12), 1)], [0.2, cs(mi(f[4], [30, 8, 50], 0.22), 1)], [0.46, cs(mi(f[3], [12, 8, 60], 0.35), 1)], [0.74, cs(mi(f[0], [6, 8, 44], 0.5), 1)], [0.92, cs(mi(f[0], [5, 6, 24], 0.78), 1)], [1, "#04050E"]]);
        p.fillRect(0, 0, B, B); p.globalCompositeOperation = "lighter";
        if (astral) for (n = 0; n < 26; n++) { w = zf() * T; r = M * (0.35 + zf() * 0.5); q = M * (0.12 + zf() * 0.26); x = M + Math.cos(w) * r; y = M + Math.sin(w) * r; p.fillStyle = schein(p, x, y, 0, q, [[0, cs(f[[1, 4, 3, 0, 2][n % 5]], 0.13)], [1, cs(f[n % 5], 0)]]); p.fillRect(x - q, y - q, q * 2, q * 2); }
        p.lineCap = "round";
        for (d = 0; d < 2; d++) {
            p.globalCompositeOperation = d ? "lighter" : "source-over";
            for (n = 0; n < (d ? 260 : 200); n++) {
                w = zf() * T; var r1 = M * (0.27 + zf() * 0.12), r2 = M * (d ? 0.5 + Math.pow(zf(), 0.7) * 0.42 : 0.6 + zf() * 0.36), kr = (zf() - 0.5) * 0.13, dr = astral ? 0.22 : 0, wm = w + kr + dr * 0.4, rm = (r1 + r2) / 2;
                p.strokeStyle = d ? cs(mi(f[[0, 1, 4, 2, 1][n % 5]], W, 0.08 + zf() * 0.2), 0.05 + zf() * 0.17) : "rgba(4,5,22," + (0.12 + zf() * 0.2) + ")"; p.lineWidth = (0.6 + zf() * (d ? 1.5 : 3)) * k;
                p.beginPath(); p.moveTo(M + Math.cos(w) * r1, M + Math.sin(w) * r1); p.quadraticCurveTo(M + Math.cos(wm) * rm, M + Math.sin(wm) * rm, M + Math.cos(w + dr) * r2, M + Math.sin(w + dr) * r2); p.stroke();
            }
        }
        p.strokeStyle = cs(mi(f[2], W, 0.4), 0.5); p.lineWidth = 2 * k; p.beginPath();
        for (n = 0; n <= 180; n++) { w = n / 180 * T; r = M * (0.43 + 0.022 * Math.sin(w * 17) + 0.018 * Math.sin(w * 29 + 1)); if (n) p.lineTo(M + Math.cos(w) * r, M + Math.sin(w) * r); else p.moveTo(M + Math.cos(w) * r, M + Math.sin(w) * r); }
        p.stroke();
        if (a.technik) { p.strokeStyle = cs(mi(f[1], W, 0.3), a.technik === 2 ? 0.75 : 0.4); p.lineWidth = 2.4 * k; q = a.technik === 2 ? 12 : 6; for (n = 0; n < q; n++) { w = n / q * T; p.beginPath(); p.arc(M, M, M * (n % 2 ? 0.8 : 0.73), w, w + T / q * 0.62); p.stroke(); } }
        // Sterne in zwei Spiralarmen. Sparsam liegen sie fest auf der Iris, sonst drehen sie sich eigenständig
        var zwei = a.stufe ? eins : neu(B), h = zwei[1]; h.globalCompositeOperation = "lighter";
        if (astral) for (n = 0; n < 230; n++) { var t = Math.pow(zf(), 0.8); r = M * (0.32 + t * 0.6); w = (n % 2) * Math.PI + t * 2.5 + (zf() - 0.5) * (0.5 + t * 0.5); x = M + Math.cos(w) * r; y = M + Math.sin(w) * r; q = (n % 19 === 0 ? 3.2 : 0.7 + zf() * 1.1) * 4 * k; h.fillStyle = schein(h, x, y, 0, q, [[0, cs(W, 0.95)], [0.22, cs(mi(f[n % 5], W, 0.55), 0.6)], [1, cs(f[n % 5], 0)]]); h.fillRect(x - q, y - q, q * 2, q * 2); }
        // Pupille in der Mitte der Iris ist beweglich, deshalb eigene kleine Fläche
        var pu = neu(96); pu[1].fillStyle = schein(pu[1], 48, 48, 12, 48, [[0, "#03030C"], [0.8, "#03030C"], [1, "rgba(3,3,12,0)"]]); pu[1].fillRect(0, 0, 96, 96);
        // Inneres der Kugel: Nebel und ein weicher Schein um die Iris, schon rund ausgeschnitten
        var drei = neu(B), v = drei[1]; v.beginPath(); v.arc(M, M, M * 0.985, 0, T); v.clip(); v.globalCompositeOperation = "lighter";
        if (astral) for (n = 0; n < 44; n++) { w = zf() * T; r = M * Math.sqrt(zf()) * 0.86; x = M + Math.cos(w) * r + Math.sin(r * 0.03 / k) * 30 * k; y = M + Math.sin(w) * r * 0.8; q = M * (0.14 + zf() * 0.34); d = f[[3, 4, 1, 3, 0][n % 5]]; v.globalAlpha = a.technik ? 0.6 : 1; v.fillStyle = schein(v, x, y, 0, q, [[0, cs(d, 0.17)], [0.5, cs(d, 0.06)], [1, cs(d, 0)]]); v.fillRect(x - q, y - q, q * 2, q * 2); }
        var hof = neu(128); hof[1].fillStyle = schein(hof[1], 64, 64, 32, 64, [[0, cs(f[0], 0.34)], [1, cs(f[3], 0)]]); hof[1].fillRect(0, 0, 128, 128);
        var glanz = neu(64); glanz[1].fillStyle = schein(glanz[1], 32, 32, 0, 32, [[0, "#fff"], [0.55, "rgba(255,255,255,.75)"], [1, "rgba(255,255,255,0)"]]); glanz[1].fillRect(0, 0, 64, 64);
        // Lichtkern je Stimmungsfarbe
        var kerne = f.map(function(c) { var e = neu(96); e[1].fillStyle = schein(e[1], 48, 48, 0, 48, [[0, "#fff"], [0.18, cs(c, 0.9)], [0.45, cs(c, 0.28)], [1, cs(c, 0)]]); e[1].fillRect(0, 0, 96, 96); return e[0]; });
        lagen = { iris: eins[0], sterne: a.stufe || !astral ? null : zwei[0], pupille: pu[0], innen: astral ? drei[0] : null, hof: hof[0], glanz: glanz[0], kerne: kerne };
    };

    // Wie schnell braucht es das nächste Bild? (Millisekunden)
    a.pause = function() {
        var eilt = a.blinz > 0 || Math.abs(a.zuQ - a.zu) > 0.04 || Math.abs(a.morph - a.morphZiel) > 0.001;
        if (a.stufe === 0) return a.stim === "schlaf" && !eilt ? 100 : 33;
        if (a.stim === "schlaf" && !eilt) return 330;
        return (eilt || a.eile ? 48 : a.musik ? 80 : a.nah || a.pegelZiel > 0.1 ? 66 : 84) * (a.stufe > 1 ? 1.45 : 1);
    };

    // Ein Bild. dt in Sekunden, wx/wy = Bewegung der Kugel in Kugelradien je Sekunde
    a.bild = function(dt) {
        if (S !== blatt.width) { S = blatt.width; R = S / 3; }
        malen();
        dt = Math.max(0.001, Math.min(0.4, dt));
        var zi = ST[a.stim] || ST.ruhig, k = 1 - Math.exp(-dt * 2.2), f = a.farben.map(hexe), i, j, e, w, x, y;
        for (i = 0; i < 8; i++) z[i] = mix(z[i], zi[i], i === 4 ? 1 - Math.exp(-dt * 5) : k);
        if (!far) far = f; else for (i = 0; i < 5; i++) for (j = 0; j < 3; j++) far[i][j] = mix(far[i][j], f[i][j], k);
        var tempo = z[0], unruhe = z[1], hellT = z[3], leit = Math.round(z[6]), spar = a.stufe > 0, mager = a.stufe > 1;
        a.uhr += dt; var uhr = a.uhr;
        pegel = mix(pegel, a.pegelZiel, 1 - Math.exp(-dt * 12)); a.pegelZiel *= Math.exp(-dt * 3); nah = mix(nah, a.nah, 1 - Math.exp(-dt * 3)); phase += dt * (tempo + pegel * 2.2);
        a.morph += Math.max(-dt / 1.3, Math.min(dt / 1.3, a.morphZiel - a.morph)); a.zuQ = mix(a.zuQ, a.zu, 1 - Math.exp(-dt * 7)); if (Math.abs(a.zuQ - a.zu) < 0.02) a.zuQ = a.zu;
        if (uhr > a.naechsterBlick) { a.naechsterBlick = uhr + zuf(1.2, 4.5) / Math.max(0.4, tempo); a.blickZiel = a.nah > 0.5 ? [zuf(-0.08, 0.08), zuf(-0.05, 0.08)] : a.stim === "denkt" ? [zuf(0.3, 0.6), -0.75] : a.stim === "beleidigt" ? [-0.95, 0.15] : [zuf(-1, 1) * z[5], zuf(-0.6, 0.6) * z[5]]; }
        var bk = 1 - Math.exp(-dt * 7); a.blick[0] = mix(a.blick[0], a.blickZiel[0], bk); a.blick[1] = mix(a.blick[1], a.blickZiel[1], bk);
        if (uhr > a.naechsterBlinz && a.stim !== "schlaf") { a.blinz = 0.3; a.naechsterBlinz = uhr + (Math.random() < 0.2 ? 0.5 : zuf(2.4, 6.5)); }
        var zuB = a.blinz > 0 ? Math.pow(Math.abs(a.blinz - 0.15) / 0.15, 0.7) : 1; a.blinz = Math.max(0, a.blinz - dt);
        var tx = Math.max(-0.5, Math.min(0.5, a.wx)), ty = Math.max(-0.5, Math.min(0.5, a.wy)), m = a.morph * a.morph * (3 - 2 * a.morph), da = 1 - m, H = S / 2;
        var r0 = R * Math.min(1.28, mix(z[2], 1, a.musik || m ? 1 : 0) * (1 + Math.sin(uhr * (0.5 + tempo * 1.1)) * 0.03 + nah * 0.08 + pegel * 0.1)), x0 = H + a.blick[0] * R * 0.1 * da, y0 = H;
        // Blick als Drehung der Kugel
        var b0 = a.blick[0] * 0.62 - tx * 0.12, b1 = a.blick[1] * 0.62 - ty * 0.12, bl = Math.min(0.82, Math.sqrt(b0 * b0 + b1 * b1)), bw = Math.atan2(b1, b0), bc = Math.cos(bw), bs = Math.sin(bw), bq = Math.sqrt(1 - bl * bl), einh = Math.max(R / 95, 0.95);
        var F = function(i) { return "rgb(" + rund(far[i]) + ")"; }, hell = Math.min(1, hellT + 0.08) * da;
        var P = function(th, w) { var ra = Math.sin(th), co = Math.cos(th), l = Math.cos(w) * ra, q = Math.sin(w) * ra, vorn = co * bq - l * bl; l = l * bq + co * bl; return [x0 + (l * bc - q * bs) * r0, y0 + (l * bs + q * bc) * r0, vorn]; };
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.lineCap = g.lineJoin = "round";
        var offenJetzt = Math.max(0, offen * zuB * (1 - a.zuQ)), sicht = m < 0.98 && offenJetzt > 0.03;

        if (m < 0.98 && lagen.innen && !mager) { g.globalAlpha = hell; g.save(); g.translate(x0, y0); g.rotate(uhr * 0.02); g.drawImage(lagen.innen, -r0, -r0, r0 * 2, r0 * 2); g.restore(); }

        // Fließende Linien, vorn auf der Kugel. Beim Verwandeln wandern sie auf die Linien des Bildes
        var schritt = spar && !(m && a.form) ? 2 : 1, viele = m > 0.02 && a.form ? N : O;
        for (i = 0; i < viele; i++) {
            var p = punkte[i]; e = i / (O - 1);
            if (i < O) {
                var v = i * 0.17, innen = Math.pow(1 - e, 0.75) * Math.min(1, e * 4 + 0.25), th0 = (0.1 + 0.9 * Math.pow(e, 0.95)) * Math.PI * 0.5;
                for (j = 0; j < J; j += schritt) {
                    w = j < 36 ? j / 35 * Math.PI : Math.PI * (1 + (j - 35) / 36);
                    var u = Math.sin(w * 3 + phase * 0.9 + v) * 0.62 + Math.sin(w * 2 - phase * 0.6 + v * 1.6) * 0.5 + (mager ? 0 : Math.sin(w * 5 - phase * 1.3 + v * 2) * 0.3);
                    if (a.stim === "beleidigt") u = u * 0.3 + (Math.abs(Math.sin(w * 8 + v * 0.6)) * 2 - 1) * 0.7;
                    u = u * unruhe * 1.9 * innen + pegel * 0.22 * Math.sin(w * 8 - phase * 4 + i * 0.5) * innen;
                    var th = th0 * (1 + u * 0.55), ra = Math.sin(th), l = Math.cos(w - bw) * ra * bq + Math.cos(th) * bl, q = Math.sin(w - bw) * ra;
                    p[j * 2] = x0 + (l * bc - q * bs) * r0; p[j * 2 + 1] = y0 + (l * bs + q * bc) * r0;
                }
            } else p.set(punkte[O - 1 - (i - O) * 2]);
            if (m && a.form) {
                var vv = Math.max(0, Math.min(1, m * 1.5 - i / N * 0.5)); vv = vv * vv * (3 - 2 * vv);
                for (j = 0; j < J; j++) { var z1 = a.form[i * J + j]; p[j * 2] = mix(p[j * 2], H + z1[0] * R, vv); p[j * 2 + 1] = mix(p[j * 2 + 1], H + z1[1] * R, vv); }
            }
            if (spar && !m && i % 2 && i !== O - 1) continue;   // jede zweite Linie genügt
            var kette = [leit, 3, 0, 1, 0], kq = e * 4, ka = Math.floor(kq), c = i < O ? far[kette[ka]].map(function(v, n) { return mix(v, far[kette[Math.min(4, ka + 1)]][n], kq - ka); }) : far[[4, 3, 1, 3, 4][i - O]];
            g.strokeStyle = "rgb(" + rund(c) + ")"; g.lineWidth = mix(1.1, 1.9, m) * einh; g.globalAlpha = (i < O && m < 0.5 ? [0.85, 0.95, 1][a.technik] : 1) * Math.min(1, (hellT * (0.3 + 0.35 * e) + m * 0.6 + pegel * 0.25) * (i < O ? 1 : m));
            g.beginPath();
            for (j = 0; j < J; j += schritt) { if (!j || (m > 0.42 && a.form && a.form[i * J + j][2])) g.moveTo(p[j * 2], p[j * 2 + 1]); else g.lineTo(p[j * 2], p[j * 2 + 1]); }
            g.stroke();
        }
        if (m >= 0.98) { g.globalAlpha = 1; return; }

        // ---- Das Auge
        var kk = 1 - Math.exp(-dt * 7), zieh = function(farbe, b, al, schein) { g.strokeStyle = farbe; if (schein && !mager) { g.globalAlpha = al * 0.16 * hell; g.lineWidth = b * einh * 4.5; g.stroke(); } g.globalAlpha = al * hell; g.lineWidth = b * einh; g.stroke(); };
        offen = mix(offen, Math.min(1.12, z[4]), kk); schraeg = mix(schraeg, a.stim === "beleidigt" ? 0.3 : a.stim === "muede" ? -0.1 : 0, kk); funkeln = mix(funkeln, a.stim === "froh" ? 1 : 0, kk); pup = mix(pup, z[7] * (1 + pegel * 0.12 + nah * 0.06), 1 - Math.exp(-dt * 4));
        var dreh = uhr * (0.1 + tempo * 0.22), bogen = function(th, von, bis) { var n = Math.max(4, Math.ceil((bis - von) * (spar ? 6 : 9))), an = false; for (var i = 0; i <= n; i++) { var p = P(th, von + (bis - von) * i / n); if (p[2] < 0) { an = false; continue; } if (an) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); an = true; } };
        if (sicht) {
            if (a.technik < 2) {
                for (i = 0; i < STERNE.length; i += mager ? 4 : spar ? 2 : 1) { var s = STERNE[i], ps = P(s[0], s[1] + uhr * 0.012); if (ps[2] < 0.05) continue; var gr = (0.55 + s[2] * 0.8) * einh * 1.8; g.globalAlpha = (0.25 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(uhr * (0.6 + s[2]) + s[3] * 2), 2)) * Math.min(1, ps[2] * 2) * hell; g.fillStyle = s[3] % 4 ? "#fff" : F(s[3] % 5); g.fillRect(ps[0] - gr / 2, ps[1] - gr / 2, gr, gr); }
                if (!a.technik && !mager) { g.beginPath(); [[3, 16, 8, 21], [5, 18, 10]].forEach(function(l) { l.forEach(function(n, i) { var p = P(STERNE[n][0], STERNE[n][1] + uhr * 0.012); if (p[2] < 0.05) return; if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); }); zieh(F(1), 0.8, 0.35); }
            }
            var TH = 0.62, ir = Math.sin(TH) * r0, ix = x0 + bc * bl * Math.cos(TH) * r0 * 1.05, iy = y0 + bs * bl * Math.cos(TH) * r0 * 1.05;
            g.globalAlpha = hell * Math.max(0, 1 - bl * 1.35); g.drawImage(lagen.hof, ix - ir * 1.55, iy - ir * 1.55, ir * 3.1, ir * 3.1);
            g.save(); g.translate(ix, iy); g.rotate(bw); g.scale(bq, 1); g.rotate(-bw);
            g.save(); g.rotate(uhr * 0.035); g.globalAlpha = da * Math.min(1, hellT + 0.1); g.drawImage(lagen.iris, -ir, -ir, ir * 2, ir * 2); g.restore();
            if (lagen.sterne) { g.save(); g.rotate(-uhr * 0.06); g.globalAlpha = da * hell * (0.75 + 0.25 * Math.sin(uhr * 1.3)); g.globalCompositeOperation = "lighter"; g.drawImage(lagen.sterne, -ir, -ir, ir * 2, ir * 2); g.restore(); }
            var pr = ir * 0.33 * pup, ks = pr * (0.95 + 0.1 * Math.sin(uhr * 1.7) + pegel * 0.5);
            g.globalAlpha = da; g.drawImage(lagen.pupille, -pr * 1.18, -pr * 1.18, pr * 2.36, pr * 2.36);
            g.globalAlpha = hell * 0.95; g.drawImage(lagen.kerne[leit], -ks, -ks, ks * 2, ks * 2);
            g.beginPath(); g.arc(0, 0, ir * 0.985, 0, T); zieh(F(0), 1.3, 0.8);
            g.restore();
            // Lichtreflexe drehen sich nicht mit, das macht das Auge feucht und lebendig
            [[-0.34, -0.38, 0.15, 1], [0.34, 0.33, 0.08, 0.7]].forEach(function(q) { var r = ir * q[2]; g.globalAlpha = hell * q[3]; g.drawImage(lagen.glanz, ix + ir * q[0] - r, iy + ir * q[1] - r, r * 2, r * 2); });
            if (a.technik > 0) {
                // Strichskala, wird bei Stimme und Musik zum Pegel
                g.beginPath(); for (i = 0; i < 60; i += mager ? 2 : 1) { w = i / 60 * T - dreh * 0.6; var aus = pegel * 0.34 * Math.pow(Math.abs(Math.sin(i * 1.7 + uhr * 7) * Math.sin(i * 0.6 - uhr * 4)), 1.2), s1 = P(0.7, w), s2 = P(0.7 + (i % 5 ? 0.045 : 0.09) + aus, w); if (s1[2] < 0 || s2[2] < 0) continue; g.moveTo(s1[0], s1[1]); g.lineTo(s2[0], s2[1]); } zieh(F(0), 1.1, 0.75);
                g.beginPath(); bogen(1.08, -dreh * 0.8, -dreh * 0.8 + 1.15); bogen(1.08, -dreh * 0.8 + Math.PI, -dreh * 0.8 + Math.PI + 1.15); zieh(F(1), 1.7, 0.85, true);
                g.fillStyle = F(2); g.globalAlpha = 0.95 * hell; [1.3, Math.PI + 1.3].forEach(function(q) { var p = P(1.08, -dreh * 0.8 + q); if (p[2] > 0) { g.beginPath(); g.arc(p[0], p[1], 1.9 * einh, 0, T); g.fill(); } });
            }
            if (a.technik > 1) {
                // Leiterbahnen und Datenblöcke
                var enden = []; g.beginPath();
                for (i = 0; i < 8; i++) { w = i / 8 * T + 0.2 + dreh * 0.15; var k0 = i % 2 ? 0.12 : -0.12, bahn = [P(0.94, w), P(1.14, w), P(1.24, w + k0), P(1.42, w + k0)]; if (bahn.some(function(p) { return p[2] < 0.02; })) continue; bahn.forEach(function(p, n) { if (n) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); enden.push([bahn[3], i]); } zieh(F(3), 1, 0.8);
                enden.forEach(function(q) { g.globalAlpha = (0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(uhr * 1.8 + q[1] * 2.1)), 4)) * hell; g.fillStyle = F(q[1] % 3 ? 0 : 4); g.beginPath(); g.arc(q[0][0], q[0][1], 2.1 * einh, 0, T); g.fill(); });
                g.beginPath(); for (i = 0; i < 24; i++) if ((i * 7) % 5 < 3) bogen(0.89, i / 24 * T + dreh, i / 24 * T + dreh + 0.16); zieh(F(4), 2.6, 0.55);
            }
        }
        // Lider: gewölbte Kanten, die von oben und unten über die Kugel gleiten
        var treff = 0.2, ob = mix(treff, -0.98, Math.min(1, offenJetzt)) - (offenJetzt > 1 ? 0.1 : 0), un = mix(treff, 0.98, Math.min(1, Math.pow(offenJetzt, 0.8))), neig = a.blick[1] * 0.05, nk = spar ? 18 : 30;
        var kante = function(h, s) { for (var i = 0; i <= nk; i++) { var w = (i / nk - 0.5) * Math.PI, X = Math.sin(w), Y = Math.cos(w) * h - s * X * Math.cos(w) * (a.blick[0] < 0 ? -1 : 1); if (i) g.lineTo(x0 + X * r0, y0 + Y * r0); else g.moveTo(x0 + X * r0, y0 + Y * r0); } };
        var lid = function(h, oben) {
            h = Math.max(-1, Math.min(1, h + neig)); var s = oben ? schraeg : 0; if (oben ? h < -0.93 : h > 0.93) return;
            g.beginPath(); kante(h, s); g.arc(x0, y0, r0, 0, Math.PI, oben); g.closePath(); g.globalAlpha = 0.93 * da; g.fillStyle = "#04060C"; g.fill(); g.globalAlpha = 0.1 * hell; g.fillStyle = F(oben ? 0 : 3); g.fill();
            var rest = oben ? h + 1 : 1 - h, n = Math.max(1, Math.round(rest * (spar ? 4.5 : 6.5))); g.beginPath(); for (var i = 1; i < n; i++) { var t = Math.pow(i / n, 1.05); kante(oben ? h - rest * t : h + rest * t, s * (1 - t)); } zieh(F(1), 0.9, 0.42);
            g.beginPath(); kante(h, s); zieh(F(0), 2.1, 1, true);
        };
        lid(un, false); lid(ob, true);
        if (offenJetzt < 0.12) { var q2 = r0 * 0.55; g.globalAlpha = (0.5 + 0.5 * Math.sin(uhr * 1.1)) * 0.34 * da; g.drawImage(lagen.kerne[leit], x0 - q2, y0 + treff * r0 * 0.6 - q2 * 0.7, q2 * 2, q2 * 1.4); }
        // Freude: kleine Funken kreisen darum
        if (funkeln > 0.05) for (i = 0; i < (spar ? 6 : 9); i++) { w = uhr * (0.5 + (i % 3) * 0.16) * (i % 2 ? 1 : -1) + i * 2.4; var fr = r0 * (1.14 + 0.09 * Math.sin(uhr * 1.4 + i * 2)), fa = Math.pow(Math.max(0, Math.sin(uhr * 2.6 + i * 1.9)), 2) * funkeln, fl = (6 + (i % 3) * 4.8) * einh * (0.5 + fa * 0.6); if (fa < 0.03) continue; g.globalAlpha = fa * da; g.drawImage(lagen.kerne[[0, 2, 4, 1][i % 4]], x0 + Math.cos(w) * fr - fl, y0 + Math.sin(w) * fr - fl, fl * 2, fl * 2); }
        g.beginPath(); g.arc(x0, y0, r0, 0, T); zieh(F(0), 2.1, 1, true);
        if (!a.technik) for (i = 0; i < 2; i++) { var wo = (i ? -0.5 : 0.42) + Math.sin(uhr * 0.2 + i) * 0.12, u0 = uhr * (i ? -0.55 : 0.4) + i * 2; g.fillStyle = F(i ? 4 : 1); for (e = 0; e < 14; e += spar ? 2 : 1) { w = u0 - e * 0.05; x = Math.cos(w) * r0 * 1.2; y = Math.sin(w) * r0 * 0.3; if (x * x + y * y < r0 * r0 * 0.98) continue; g.globalAlpha = (1 - e / 14) * 0.9 * hell; g.beginPath(); g.arc(x0 + x * Math.cos(wo) - y * Math.sin(wo), y0 + x * Math.sin(wo) + y * Math.cos(wo), (2.6 - e * 0.15) * einh, 0, T); g.fill(); } }
        else if (!a.musik) { g.beginPath(); x = r0 * 1.075; for (i = 0; i < 4; i++) { w = dreh * 0.5 + i * T / 4; g.moveTo(x0 + Math.cos(w) * x, y0 + Math.sin(w) * x); g.arc(x0, y0, x, w, w + 0.5 + pegel * 0.5); } zieh(F(4), 1.3, 0.8); }
        // Im Schlaf steigen Lichtpunkte auf wie kleine Träume
        if (a.stim === "schlaf" && Math.random() < dt * 0.7 && traum.length < 6) traum.push([zuf(-0.3, 0.3), 0, Math.floor(Math.random() * 5)]);
        traum = traum.filter(function(q) { q[1] += dt; return q[1] < 5; });
        traum.forEach(function(q) { g.globalAlpha = Math.sin(q[1] / 5 * Math.PI) * 0.7; g.fillStyle = F(q[2]); g.beginPath(); g.arc(H + (q[0] + Math.sin(q[1] * 1.3) * 0.12) * R, H - R * (0.4 + q[1] * 0.2), 2.4 * einh, 0, T); g.fill(); });
        g.globalAlpha = 1;
    };
    return a;
}

// Die Linien des gezeigten Bildes ablesen: 1296 Punkte, gemessen von der Bildmitte in Vielfachen von r
function linesOf(e, ziel) {
    var Z = 1296, teile = [], punkte = [], ganz = e.querySelector(".st-a path") ? ".st-a path" : "path";
    try {
        e.querySelectorAll(ganz).forEach(function(p) {
            if (p.hasAttribute("data-lauf") || p.closest("defs")) return;
            var st = getComputedStyle(p).stroke, m = p.getScreenCTM();
            if (!st || st === "none" || !m) return;
            (p.getAttribute("d") || "").split(/(?=M)/).forEach(function(d) { var q = document.createElementNS("http://www.w3.org/2000/svg", "path"), l = 0; q.setAttribute("d", d); try { l = q.getTotalLength(); } catch (x) {} if (l > 1) teile.push([q, l, m, l * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))]); });
        });
        teile = teile.filter(function(t) { return t[3] > 6; }).sort(function(a, b) { return b[3] - a[3]; }).slice(0, 80);
        if (!teile.length) return null;
        var ges = teile.reduce(function(s, t) { return s + t[3]; }, 0);
        teile.forEach(function(t) { for (var i = 0, n = Math.max(3, Math.floor(t[3] / ges * (Z - 240))); i < n && punkte.length < Z; i++) { var a = t[0].getPointAtLength(t[1] * i / (n - 1)), m = t[2]; punkte.push([((m.a * a.x + m.c * a.y + m.e) - ziel.x) / ziel.r, ((m.b * a.x + m.d * a.y + m.f) - ziel.y) / ziel.r, !i]); } });
    } catch (x) { return null; }
    // Liegt etwas weit außerhalb, stimmt die Messung nicht: lieber nur überblenden
    if (punkte.some(function(p) { return !(Math.abs(p[0]) < 1.48 && Math.abs(p[1]) < 1.48); })) return null;
    while (punkte.length < Z) punkte.push([punkte[punkte.length - 1][0], punkte[punkte.length - 1][1], false]);
    return punkte;
}

export const EYE = {
    modus: [["aus", "Aus"], ["zwischen", "Zwischen den Bildern"], ["begegnung", "Nur zur Begrüßung"], ["immer", "Immer, statt der Bilder"]], art: [["astral", "Astral"], ["beides", "Astral und Technik"], ["cyber", "Technik"]],
    groesse: [[60, "Klein"], [80, "Etwas kleiner"], [100, "Mittel"], [125, "Groß"], [150, "Sehr groß"]], sekunden: [[10, "10 Sek."], [20, "20 Sek."], [40, "40 Sek."], [60, "1 Min."], [120, "2 Min."]], tempo: [["aus", "Steht still"], ["langsam", "Langsam"], ["normal", "Normal"], ["schnell", "Flott"]]
};
export function eyeCfg(raw) {
    const o = raw && typeof raw === "object" ? raw : {}, pick = (k, or) => (EYE[k].some((x) => x[0] === o[k]) ? o[k] : or);
    return { modus: pick("modus", "aus"), art: pick("art", "beides"), groesse: pick("groesse", 100), sekunden: pick("sekunden", 20), tempo: pick("tempo", "normal"), musik: o.musik !== false, funke: o.funke !== false, spar: o.spar === true };
}
// So schaut es, wenn sonst nichts ist: nach Uhrzeit und Laune
export function gaze(score, t = new Date()) { const h = t.getHours() + t.getMinutes() / 60; return h >= 23 || h < 5.5 ? (score < 60 ? "schlaf" : "muede") : h >= 22 || h < 6.5 ? "muede" : score < 35 ? "beleidigt" : score >= 75 ? "froh" : "ruhig"; }
const KIND = { astral: 0, beides: 1, cyber: 2 }, hex = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#8AB4F8"), any = (l) => l[Math.floor(Math.random() * l.length)], TIRED = /schlaf|muede|beleidigt/;
const aim = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(30, Math.min(r.width, r.height) * 0.42) }; };

export class Auge {
    // tools: { $, el, cfg(), colors() fünf feste Farben, mood(), doing() "hoert", "denkt", "spricht" oder "", still() }
    constructor(tools) { Object.assign(this, tools, { on: false, at: "weg", times: [], run: 0, vx: 0, vy: 0, way: Math.random() * 90, step: 0, greeted: 0, textTill: 0 }); }
    get c() { const c = this.cfg(); return c.modus === "aus" || this.still() ? null : c; }
    after(s, fn) { const r = this.run; this.times.push(setTimeout(() => { if (this.run === r) fn(); }, s * 1000)); }
    halt() { this.run++; this.times.forEach(clearTimeout); this.times = []; this.spark = null; this.textTill = 0; if (this.text) this.text.style.opacity = this.light.style.opacity = "0"; }
    picture() { const s = "#stageSign,#stageClock,#stageGrow,#stageIn .klein"; return this.$("stage").querySelector(s); }

    // Ein neues Bild steht an. Gibt zurück, wie viele Millisekunden später es zu sehen ist, oder null, wenn das Auge sich heraushält.
    turn({ first, want, kind, quick, draw, words }) {
        const c = this.c, stage = this.$("stage"); if (!c) { this.halt(); this.go(0.2); return null; }
        const ring = kind === "musik" && c.musik, stay = c.modus === "immer" && !want && kind !== "musik", show = c.modus === "zwischen" ? !want && !quick : c.modus === "begegnung" && first && !want;
        this.halt();
        if (ring) { this.after(first ? 0.1 : 1, () => { if (!this.$("stageMusic")) return; const fresh = !this.on; this.come(c); this.m.morphZiel = this.m.zu = 0; this.place = null; this.at = "ring"; this.jump = fresh; stage.dataset.auge = "ring"; }); if (this.at !== "ring") this.go(0.3); return null; }
        if (kind === "musik" || !(stay || show)) { this.go(0.3); return null; }
        const old = !first && !this.on && this.picture(), was = this.on, hello = first && Date.now() - this.greeted > 600000; let t = 0.2;
        this.come(c); const m = this.m; m.nah = 0;
        if (old) { this.goal = aim(old); this.at = "bild"; this.jump = true; m.form = linesOf(old, this.goal); m.morph = m.morphZiel = m.form ? 1 : 0; m.zu = m.zuQ = 1; t = 1.7; this.after(0.45, () => { m.morphZiel = 0; }); }
        else { this.at = "frei"; if (!was) { this.jump = true; m.morph = 0; m.zuQ = 1; } m.morphZiel = 0; m.zu = 0; }
        stage.dataset.auge = "frei"; if (first) draw(); else this.after(0.8, draw);
        this.after(t, () => { m.form = null; m.morph = m.morphZiel = 0; m.zu = 0; this.at = "frei"; });
        if (hello) {
            this.greeted = Date.now(); this.feel("neugierig", t + 5); m.blickZiel = [0, 0]; m.naechsterBlick = m.uhr + 3; m.nah = 1;
            this.after(t + 0.9, () => { this.feel("froh", 5); this.hop = 0.9; this.say(any(this.hello()), 4.2); }); this.after(t + 5, () => { m.nah = 0; });
        } else if (c.funke && (stay || c.sekunden >= 20) && Math.random() < 0.35 && !words && !TIRED.test(this.mood())) this.after(t + 3, () => this.play(Math.min(9, c.sekunden - 5)));
        if (stay) { if (words) this.after(t + (hello ? 5.4 : 0.8), () => this.say(words, Math.max(10, Math.min(40, 6 + words.length / 9)))); return 0; }
        const till = t + (hello ? Math.max(9, c.sekunden) : c.sekunden); this.after(till, () => this.become()); return (till + 2.2) * 1000;
    }
    hello() { const h = new Date().getHours(); return h < 5 || h > 21 ? ["Noch wach?", "So spät noch hier?", "Schön, dass du da bist."] : h < 10 ? ["Guten Morgen.", "Da bist du ja.", "Hast du gut geschlafen?"] : ["Da bist du ja.", "Hallo du.", "Schön, dich zu sehen."]; }
    // Es schließt das Auge, seine Linien werden zum Bild, das Bild übernimmt
    become() {
        const m = this.m, open = () => { delete this.$("stage").dataset.auge; }; this.text.style.opacity = "0"; this.feel("denkt", 9); m.nah = 0; m.zu = 1; const e = this.picture(); if (e) { this.goal = aim(e); this.at = "bild"; }
        this.after(0.95, () => { const x = this.picture(); if (x) { this.goal = aim(x); m.form = linesOf(x, this.goal); } m.morphZiel = m.form ? 1 : 0; if (!m.form) { open(); this.after(0.5, () => { this.sheet.style.opacity = "0"; }); } });
        this.after(2.2, open); this.after(2.9, () => { this.sheet.style.opacity = "0"; }); this.after(3.6, () => this.gone());
    }
    gone() { this.on = false; this.at = "weg"; this.mind = ""; if (this.m) { this.m.form = null; this.m.morph = this.m.morphZiel = this.m.nah = 0; } }
    // Es geht. Danach wird nichts mehr gezeichnet.
    go(s) { delete this.$("stage").dataset.auge; if (!this.on) return; this.sheet.style.opacity = "0"; this.after(s + 0.5, () => this.gone()); }
    close() { this.halt(); this.gone(); delete this.$("stage").dataset.auge; for (const e of [this.sheet, this.text, this.light]) if (e) e.remove(); }
    feel(mind, s) { this.mind = mind; this.mindTill = Date.now() + s * 1000; }
    play(s) { if (this.on && this.at !== "bild") this.spark = { t: 0, long: s, s: Math.random() * 6 }; }
    say(t, s) {
        const e = this.text, big = Math.min(innerWidth, innerHeight) * 0.062; this.spark = null; this.textTill = Date.now() + s * 1000; e.textContent = t; e.style.fontSize = `${Math.max(17, Math.round(big * (t.length > 220 ? 0.62 : t.length > 110 ? 0.76 : 1)))}px`; this.textHigh = e.offsetHeight; e.style.opacity = "1";
        const mine = (this.said = (this.said || 0) + 1); this.after(s, () => { if (this.said === mine) e.style.opacity = "0"; });
    }

    look(c) {
        this.m.technik = KIND[c.art]; this.saves = c.spar; if (this.level === undefined || c.spar !== this.was) { this.was = c.spar; this.level = c.spar ? 1 : 0; this.cost = this.count = 0; } this.m.stufe = this.level; this.m.farben = this.colors().map(hex);
        this.base = Math.min(innerWidth, innerHeight) * 0.25 * (c.groesse / 100) * 1.25; const css = Math.round(this.base * 3), px = Math.min([760, 480, 330][this.level], Math.round(css * (devicePixelRatio || 1)));
        if (this.css !== css) { this.css = css; Object.assign(this.sheet.style, { width: `${css}px`, height: `${css}px`, margin: `${-css / 2}px 0 0 ${-css / 2}px` }); } if (this.sheet.width !== px) this.sheet.width = this.sheet.height = px;
    }
    come(c) {
        if (!this.sheet) { this.sheet = this.el("canvas"); this.sheet.id = "eyeSheet"; this.sheet.width = this.sheet.height = 10; this.text = this.el("div"); this.text.id = "eyeText"; this.light = this.el("i"); this.light.id = "eyeLight"; this.sheet.setAttribute("aria-hidden", "true"); this.m = motor(this.sheet); }
        if (!this.sheet.isConnected) this.$("stage").append(this.sheet, this.text, this.light); this.look(c); this.sheet.style.opacity = "1";
        if (this.on) return; this.on = true; this.pos = null; this.vx = this.vy = this.step = this.drawn = 0; const r = (this.loop = (this.loop || 0) + 1), f = (z) => { if (!this.on || this.loop !== r) return; this.frame(z); requestAnimationFrame(f); }; requestAnimationFrame(f);
    }
    feeling() {
        const base = this.mood(), d = this.doing(), t = Date.now(); if (this.at !== "bild") { if (d === "hoert") return "neugierig"; if (d === "denkt") return "denkt"; if (d === "spricht") return base === "beleidigt" ? base : "froh"; } if (this.at === "ring") return "froh";
        if (this.mind && t < this.mindTill) return this.mind; if (TIRED.test(base)) return base; if (!(t < this.turnAt)) { this.turnAt = t + 6000 + Math.random() * 7000; this.own = any(base === "froh" ? ["froh", "neugierig", "ruhig"] : ["ruhig", "ruhig", "neugierig", "denkt"]); } return this.own;
    }
    // Gezeichnet wird selten, bewegt wird oft: Dazwischen verschiebt sich nur die fertige Kugel
    frame(z) {
        const c = this.c, m = this.m, W = innerWidth, H = innerHeight; if (!c) { this.halt(); this.go(0.2); return this.gone(); }
        const dt = this.step ? Math.max(0, Math.min(0.4, (z - this.step) / 1000)) : 0.05; this.step = z; let far = 14, calm = 6.4, Z = this.at === "bild" ? this.goal : null;
        if (this.at === "ring") { if (!this.place || z - this.seen > 500) { const e = this.$("stageMusic"); this.seen = z; if (!e) { this.go(0.2); } else { const r = e.getBoundingClientRect(); this.place = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width * 0.5 * Math.min(0.92, (0.74 * c.groesse) / 100) }; } } Z = this.place; }
        const floor = H * 0.94, reads = Date.now() < this.textTill, high = reads ? this.textHigh || 0 : 0; let R;
        if (!Z) {
            const r = Math.max(24, Math.min(this.base, W / 2.3, (floor - high) / 2.9)), quick = { aus: 0, langsam: 0.4, normal: 1, schnell: 2.2 }[c.tempo], my = reads ? Math.max(r * 1.3, (floor - high - r * 0.3) * 0.5) : floor * 0.5, want = m.nah || reads || !quick ? 0 : m.stim === "schlaf" ? 0.12 : m.stim === "muede" ? 0.4 : 1;
            this.free = (this.free || 0) + (want - (this.free || 0)) * (1 - Math.exp(-dt * 1.1)); this.way += dt * 0.55 * quick; const w = this.way, f = this.free;
            Z = { r, x: W / 2 + (Math.sin(w * 0.53) * 0.72 + Math.sin(w * 0.31 + 2) * 0.28) * Math.max(0, W / 2 - r * 1.1) * f, y: my + (Math.sin(w * 0.71 + 1) * 0.65 + Math.cos(w * 0.43) * 0.35) * Math.max(0, my - r * 1.25) * 0.8 * f }; far = m.nah ? 6 : quick > 1 ? 7 : 2.6; calm = quick > 1 ? 4.6 : 3;
        }
        if (this.at === "bild") this.spark = null; const s = this.spark;
        if (s && this.pos) {
            s.t += dt; R = this.pos.r; const k = Math.min(1, Math.max(0, (s.t - s.long + 0.7) / 0.7)), x0 = W / 2 + (Math.sin(s.t * 1.15 + s.s) * 0.76 + Math.sin(s.t * 2.7) * 0.2) * W * 0.46, y0 = floor * (0.5 + 0.43 * Math.sin(s.t * 1.7 + s.s * 2)), x = x0 + (this.pos.x - x0) * k, y = y0 + (this.pos.y - y0) * k, bx = (x - this.pos.x) / R / 1.3, by = (y - this.pos.y) / R / 1.3, l = Math.max(1, Math.hypot(bx, by));
            m.blickZiel = [bx / l, by / l]; m.naechsterBlick = m.uhr + 0.4; if (c.tempo !== "aus") { Z = { x: Math.max(Math.min(R, W / 2), Math.min(W - Math.min(R, W / 2), x)), y: Math.max(R * 1.15, Math.min(floor - R * 1.15, y)), r: Z.r }; far = 3.4; calm = 2.9; }
            this.light.style.opacity = s.t < 0.2 ? "0" : "1"; this.light.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${((R / 150) * (0.85 + 0.25 * Math.sin(s.t * 13))).toFixed(3)})`;
            // Erwischt: kurz zwinkern und freuen
            if (s.t >= s.long) { this.spark = null; m.blinz = 0.3; m.pegelZiel = 0.7; this.hop = Math.max(this.hop || 0, 0.6); this.feel("froh", 2.5); }
        } else if (this.light.style.opacity !== "0") this.light.style.opacity = "0";
        m.eile = Boolean(this.spark); if (!this.pos || this.jump) { this.jump = false; this.pos = { ...Z }; this.vx = this.vy = 0; }
        const p = this.pos, n = Math.ceil(dt / 0.04), d = dt / (n || 1); for (let i = 0; i < n; i++) { this.vx += ((Z.x - p.x) * far - this.vx * calm) * d; this.vy += ((Z.y - p.y) * far - this.vy * calm) * d; p.x += this.vx * d; p.y += this.vy * d; } p.r += (Z.r - p.r) * (1 - Math.exp(-dt * 3.6));
        // Fertig verwandelt muss es genau auf dem Bild liegen
        if (this.at === "bild" && m.morph > 0.5) { const i = (m.morph - 0.5) * 2; p.x += (Z.x - p.x) * i; p.y += (Z.y - p.y) * i; p.r += (Z.r - p.r) * i; }
        this.hop = Math.max(0, (this.hop || 0) - dt); const up = this.hop ? Math.abs(Math.sin(this.hop * 7)) * Math.min(1, this.hop) * 0.3 * p.r : 0;
        this.sheet.style.transform = `translate3d(${p.x.toFixed(2)}px,${(p.y - up).toFixed(2)}px,0) scale(${(p.r / this.base).toFixed(4)})`; this.text.style.top = `${Math.round(Math.min(p.y + p.r * 1.3, floor - (this.textHigh || 0)))}px`;
        if (this.drawn && z - this.drawn < m.pause() - 6) return; const gap = this.drawn ? Math.min(0.4, (z - this.drawn) / 1000) : 0.05; this.drawn = z;
        m.stim = this.feeling(); m.musik = this.at === "ring"; if (this.doing() === "spricht" || m.musik) m.pegelZiel = Math.max(m.pegelZiel, 0.12 + 0.5 * Math.abs(Math.sin(z / 97) * Math.sin(z / 233))); m.wx = this.vx / p.r; m.wy = this.vy / p.r;
        const start = performance.now(); m.bild(gap);
        // Notbremse: Kommt das Gerät nicht hinterher, zeichnet es von selbst einfacher
        this.count++; this.cost = this.cost * 0.93 + (performance.now() - start) * 0.07; if (this.count > 40 && this.level < 2 && this.cost > (this.level ? 26 : 18)) { this.level++; this.count = this.cost = 0; this.look(c); }
    }
}
// Das Auge an einem festen Platz: als Vorschau in den Einstellungen und auf der Startseite. Es zeichnet nur, solange es zu sehen ist.
// get() liefert { c, colors } und auf der Startseite auch base (Laune), doing (was gerade los ist) und rest (verdeckt)
export function eyePlace(sheet, get, still) {
    const m = motor(sheet), PREVIEW = ["ruhig", "neugierig", "froh", "denkt", "muede"]; let at = 0, on = false, since = performance.now(), last = "", glad = 0, own = "ruhig", next = 0;
    const look = () => { const x = get(); m.technik = KIND[x.c.art]; m.stufe = x.c.spar ? 1 : 0; m.farben = x.colors.map(hex); return x; };
    const mood = (x, z) => { if (!x.base) return PREVIEW[Math.floor((z - since) / 5000) % PREVIEW.length]; if (x.doing) return { hoert: "neugierig", denkt: "denkt" }[x.doing] || (x.base === "beleidigt" ? x.base : "froh"); if (z < glad) return "froh"; if (TIRED.test(x.base)) return x.base; if (z > next) { next = z + 6000 + Math.random() * 7000; own = any(x.base === "froh" ? ["froh", "neugierig", "ruhig"] : ["ruhig", "ruhig", "neugierig", "denkt"]); } return own; };
    const f = (z) => { if (!sheet.offsetParent) { on = false; return; } if (z - at >= m.pause() - 6) { const x = look(); if (!x.rest) { m.stim = mood(x, z); if (x.doing === "spricht") m.pegelZiel = Math.max(m.pegelZiel, 0.12 + 0.5 * Math.abs(Math.sin(z / 97) * Math.sin(z / 233))); m.bild(at ? (z - at) / 1000 : 0.05); } at = z; } requestAnimationFrame(f); };
    const run = () => { if (still()) { const s = JSON.stringify(get()); if (s !== last) { const x = look(); m.stim = x.base || "ruhig"; for (let i = 0; i < 12; i++) m.bild(0.3); } last = s; return; } last = ""; if (!on) { on = true; at = 0; requestAnimationFrame(f); } };
    // Angetippt: Es zwinkert und freut sich
    run.wink = () => { glad = performance.now() + 4000; m.blinz = 0.3; m.pegelZiel = 0.6; m.blickZiel = [0, 0]; m.naechsterBlick = m.uhr + 2; }; return run;
}
