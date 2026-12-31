// Hört ein Instrument aus der Musik heraus und macht Steine daraus. Läuft in einem eigenen Faden, damit die Seite flüssig bleibt.
// Trommeln sind kurz und füllen viele Tonhöhen, Gitarre und Bass klingen länger auf festen Tonhöhen. Daran lassen sie sich trennen
export function taktHoeren(mitte, seite, rate, stufe, instr) {
  const N = 1024, H = 256, n = mitte.length, F = Math.max(1, Math.floor((n - N) / H)), fps = rate / H, nr = ['noob', 'rookie', 'amateur', 'pro', 'hero'].indexOf(stufe), bahnen = nr ? 4 : 3, dauer = n / rate;
  const plan = (N) => { const b = Math.log2(N), c = new Float32Array(N / 2), s = new Float32Array(N / 2), w = new Float32Array(N), d = new Uint16Array(N); for (let i = 0; i < N / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / N); s[i] = Math.sin(2 * Math.PI * i / N); } for (let i = 0; i < N; i++) { w[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let j = 0; j < b; j++) if (i >> j & 1) r |= 1 << (b - 1 - j); d[i] = r; } return { N, c, s, w, d, re: new Float32Array(N), im: new Float32Array(N) }; };
  // Zwei echte Signale in einem Durchgang: Mitte im reellen, Seite im gedachten Teil
  const zerlegen = (p, x, y, o) => { const { N, c, s, w, d, re, im } = p; for (let i = 0; i < N; i++) { re[d[i]] = (x[o + i] || 0) * w[i]; im[d[i]] = y ? (y[o + i] || 0) * w[i] : 0; } for (let g = 2; g <= N; g <<= 1) { const h = g >> 1, q = N / g; for (let i = 0; i < N; i += g) for (let j = 0; j < h; j++) { const C = c[j * q], S = -s[j * q], a = i + j, b = a + h, u = re[b] * C - im[b] * S, v = re[b] * S + im[b] * C; re[b] = re[a] - u; im[b] = im[a] - v; re[a] += u; im[a] += v; } } };
  // Bänder: unten einzeln, oben in Halbtonschritten zusammengefasst
  const K = [1]; while (K[K.length - 1] < N / 2 - 1) K.push(Math.max(K[K.length - 1] + 1, Math.round(K[K.length - 1] * 1.07))); const B = K.length - 1, hz = K.map((k) => k * rate / N), P = plan(N), M = new Float32Array(F * B), S = new Float32Array(F * B);
  for (let f = 0; f < F; f++) { zerlegen(P, mitte, seite, f * H); const { re, im } = P; for (let b = 0; b < B; b++) { let m = 0, s = 0; for (let k = K[b]; k < K[b + 1]; k++) { const j = N - k; m += Math.hypot(re[k] + re[j], im[k] - im[j]); s += Math.hypot(im[k] + im[j], re[j] - re[k]); } const g = 2 * (K[b + 1] - K[b]); M[f * B + b] = m / g; S[f * B + b] = s / g; } }
  const mitteVon = (a, l) => { for (let i = 1; i < l; i++) { const v = a[i]; let j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; } return a[l >> 1]; }, tmp = new Float32Array(19);
  // Anteil „klingt weiter“ gegen Anteil „knallt“
  const teilen = (X) => { const klang = new Float32Array(F * B), knall = new Float32Array(F * B); for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) { let l = 0; for (let q = Math.max(0, f - 7); q <= Math.min(F - 1, f + 7); q++) tmp[l++] = X[q * B + b]; const h = mitteVon(tmp, l); l = 0; for (let q = Math.max(0, b - 5); q <= Math.min(B - 1, b + 5); q++) tmp[l++] = X[f * B + q]; const p = mitteVon(tmp, l), x = X[f * B + b], w = h * h / (h * h + p * p + 1e-12); klang[f * B + b] = x * w; knall[f * B + b] = x * (1 - w); } return { klang, knall }; };
  const T = teilen(M); let sm = 0, mm = 0; const g1 = hz.findIndex((h) => h > 250), g2 = hz.findIndex((h) => h > 3800); for (let f = 0; f < F; f++) for (let b = g1; b < g2; b++) { sm += S[f * B + b]; mm += M[f * B + b]; }
  // Rockgitarren sitzen meist links und rechts, Gesang und Trommeln in der Mitte
  const breit = seite && sm > mm * .12, G = breit ? teilen(S) : T;
  const fluss = (X, von, bis, weit) => { const a = Math.max(0, hz.findIndex((h) => h >= von)), e = hz.findIndex((h) => h >= bis), z = e < 0 ? B : Math.max(a + 1, e), o = new Float32Array(F); let sum = 0; for (let f = 0; f < F; f++) for (let b = a; b < z; b++) sum += X[f * B + b]; const g = 30 / (sum / (F * (z - a)) + 1e-9) / 10; for (let f = weit; f < F; f++) { let s = 0; for (let b = a; b < z; b++) s += Math.max(0, Math.log1p(g * X[f * B + b]) - Math.log1p(g * X[(f - weit) * B + b])); o[f] = s / (z - a); } return o; };
  const f1 = fluss(M, 38, 115, 2), f2 = fluss(T.knall, 150, 420, 2), f3 = fluss(T.knall, 1800, 6500, 2), f4 = fluss(T.knall, 6500, 10800, 2);
  const snare = new Float32Array(F), kick = f1, blech = new Float32Array(F); for (let f = 0; f < F; f++) { const nah = (a) => Math.max(a[f], a[f - 1] || 0, a[f + 1] || 0); snare[f] = Math.sqrt(Math.max(0, f3[f]) * nah(f2)); blech[f] = f4[f]; }
  // Spitzen finden: deutlich über dem, was drumherum los ist
  const spitzen = (o, streng, ueber) => { const L = [], W = Math.round(fps * .5), sort = Float32Array.from(o).sort(), gross = sort[Math.floor(F * .985)] || 1; let sum = 0; for (let f = 0; f < Math.min(F, W); f++) sum += o[f]; for (let f = 0; f < F; f++) { if (f + W < F) sum += o[f + W]; if (f - W - 1 >= 0) sum -= o[f - W - 1]; const m = sum / (Math.min(F - 1, f + W) - Math.max(0, f - W) + 1), v = o[f]; if (v < gross * streng || v < m * (ueber || 1.6)) continue; let da = true; for (let q = Math.max(0, f - 4); q <= Math.min(F - 1, f + 4); q++) if (o[q] > v || (o[q] === v && q < f)) { da = false; break; } if (da) L.push({ f, k: v / gross }); } return L; };
  // Der Anschlag beginnt etwas vor der Spitze
  const zeit = (f) => (f * H + N * .62) / rate, FRUEH = [.012, .009, .008, .02, .026];
  // Grundschlag: erst das Tempo, dann der Weg durchs ganze Lied, damit er auch bei schwankendem Tempo passt
  const alle = new Float32Array(F); for (let f = 0; f < F; f++) alle[f] = f1[f] * 1.4 + f2[f] + f3[f] + f4[f] * .5; let best = 0, lag = Math.round(fps / 2);
  for (let l = Math.round(fps * 60 / 200); l <= fps * 60 / 70; l++) { let s = 0; for (let f = 0; f + l * 4 < F; f++) s += alle[f] * (alle[f + l] + .6 * alle[f + 2 * l] + .4 * alle[f + 4 * l]); s /= Math.max(1, F - l * 4); s *= Math.exp(-.5 * Math.pow(Math.log2(60 * fps / l / 122) / .7, 2)); if (s > best) { best = s; lag = l; } }
  let mw = 0; for (const v of alle) mw += v; mw = mw / F || 1; const weg = new Float32Array(F), her = new Int32Array(F).fill(-1); for (let f = 0; f < F; f++) { let b = 0, w = -1; for (let l = Math.round(lag * .75); l <= lag * 1.3; l++) { if (f - l < 0) break; const q = Math.log(l / lag), v = weg[f - l] - 90 * q * q; if (w < 0 || v > b) { b = v; w = f - l; } } weg[f] = alle[f] / mw + (w >= 0 ? b : 0); her[f] = w; }
  let e = F - 1; for (let f = Math.max(0, F - Math.round(lag * 1.5)); f < F; f++) if (weg[f] > weg[e]) e = f; const schlagF = []; for (let f = e; f >= 0; f = her[f]) schlagF.push(f); schlagF.reverse();
  const raster = (f) => { let a = 0, z = schlagF.length - 1; if (z < 1) return { ab: 9, q: 1, pos: 0 }; while (a < z - 1) { const m = (a + z) >> 1; if (schlagF[m] <= f) a = m; else z = m; } const p = (f - schlagF[a]) / (schlagF[a + 1] - schlagF[a]) * 4, r = Math.round(p); return { ab: Math.abs(p - r) * lag / 4 / fps, q: ((r % 4) + 4) % 4, pos: Math.max(0, a * 4 + r) }; };
  // Tonhöhe kurz nach dem Anschlag
  const P2 = plan(4096), hoehe = (X, Y, f, von, bis) => { zerlegen(P2, X, null, Math.round(f * H + N * .5)); const { re, im } = P2, A = (k) => Math.hypot(re[k], im[k]) || 0; let b = 0, w = 0; for (let m = Math.ceil(69 + 12 * Math.log2(von / 440)); m <= 69 + 12 * Math.log2(bis / 440); m++) { const h = 440 * Math.pow(2, (m - 69) / 12) * 4096 / rate; let s = 0; for (let t = 1; t < 5; t++) { const k = h * t; if (k > 2040) break; const r = Math.max(1, Math.round(k * .015)); let g = 0; for (let q = Math.round(k) - r; q <= Math.round(k) + r; q++) g = Math.max(g, A(q)); s += Math.sqrt(g) / (.6 + t * .4); } if (s > w * 1.02) { w = s; b = m; } } return b; };
  const V = { luecke: [.38, .29, .21, .155, .12][nr], dichte: [1.45, 2.4, 3.2, 4.3, 5.8][nr] }; let roh = [];
  // Eine Snare rauscht kräftig in der Mitte. Ein Becken tut das nur leise und oben
  const kraftIn = (X, von, bis) => { const a = hz.findIndex((h) => h >= von), z = hz.findIndex((h) => h >= bis), o = new Float32Array(F); for (let f = 0; f < F; f++) { let s = 0; for (let b = a; b < z; b++) s += X[f * B + b]; o[f] = s; } return o; };
  const trommeln = () => { const lk = kraftIn(T.knall, 700, 5200), um = (f) => Math.max(lk[f], lk[Math.min(F - 1, f + 1)], lk[Math.min(F - 1, f + 2)]); let S = spitzen(snare, .3); const typ = S.map((o) => um(o.f)).sort((p, q) => q - p), grenze = (typ[Math.floor(typ.length * .12)] || 0) * .5; const schwach = S.filter((o) => um(o.f) <= grenze); S = S.filter((o) => um(o.f) > grenze).map((o) => ({ ...o, wer: 1 })); const tief = kraftIn(M, 38, 135), hub = (f) => Math.max(tief[Math.min(F - 1, f + 1)], tief[Math.min(F - 1, f + 2)], tief[f]) - tief[Math.max(0, f - 3)], K1 = spitzen(kick, .28), kt = K1.map((o) => hub(o.f)).sort((p, q) => q - p), kg = (kt[Math.floor(kt.length * .12)] || 0) * .42, Ki = K1.filter((o) => hub(o.f) > kg).map((o) => ({ ...o, wer: 0 })), Bl = spitzen(blech, .3).concat(schwach.filter((o) => blech[o.f] > 0)).filter((o) => !S.some((s) => Math.abs(s.f - o.f) < 5)).map((o) => ({ ...o, wer: 2, k: o.k * .6 })); return S.map((o) => ({ ...o, k: o.k * 1.5 })).concat(Ki.filter((o) => !S.some((s) => Math.abs(s.f - o.f) < 5 && s.k > o.k * 1.6)).map((o) => ({ ...o, k: o.k * 1.3 })), Bl); };
  if (instr === 'schlagzeug') roh = trommeln();
  else {
    const gitarre = instr === 'gitarre', X = gitarre ? G.klang : T.klang, o = gitarre ? fluss(breit ? S : M, 180, 3800, 2) : fluss(T.klang, 85, 420, 3), o2 = fluss(X, gitarre ? 180 : 45, gitarre ? 3800 : 260, 3), z = new Float32Array(F); for (let f = 0; f < F; f++) z[f] = gitarre ? o[f] * .5 + o2[f] : o[f];
    // Nach einem Trommelschlag klingt nicht jedes Mal eine neue Saite. Es zählt nur, was danach auch weiterklingt
    const a = hz.findIndex((h) => h > (gitarre ? 180 : 45)), b = hz.findIndex((h) => h > (gitarre ? 3800 : 260)), kraft = new Float32Array(F); let km = 0; for (let f = 0; f < F; f++) { let s = 0; for (let q = a; q < b; q++) s += X[f * B + q]; kraft[f] = s; km += s; } km /= F;
    const bd = gitarre ? [] : trommeln().filter((o) => o.wer === 0); roh = spitzen(z, (gitarre ? .26 : .22) * [1, .9, .78, .66, .55][nr], [1.6, 1.48, 1.37, 1.28, 1.2][nr]).filter((o) => { let s = 0; for (let q = 3; q < 10; q++) s += kraft[Math.min(F - 1, o.f + q)]; if (s / 7 < km * .35) return false; if (gitarre) return true;
      // Bassdrum und Bass liegen übereinander: Fällt der Einsatz auf eine Bassdrum, muss danach wirklich mehr klingen als davor
      let v = 0; for (let q = 3; q < 8; q++) v += kraft[Math.max(0, o.f - q)]; return s / 7 > v / 5 * 1.25 || !bd.some((k) => Math.abs(k.f - o.f) < 5); }).map((o) => ({ ...o, wer: gitarre ? 3 : 4 }));
    for (const o of roh) { o.ton = hoehe(gitarre && breit ? seite : mitte, null, o.f, gitarre ? 78 : 38, gitarre ? 700 : 190); let l = 0; const s = kraft[Math.min(F - 1, o.f + 4)]; while (o.f + 4 + l < F && kraft[o.f + 4 + l] > s * .5 && l < fps * 3) l++; o.klingt = (l + 4) / fps; }
    // Schweigt das Instrument länger, übernimmt solange das Schlagzeug
    const tr = trommeln().filter((o) => o.wer < 2); roh.sort((p, q) => p.f - q.f); const fuell = []; let vor = 0; for (const o of roh.concat({ f: F })) { if (o.f - vor > fps * 4) for (const t of tr) if (t.f > vor + fps * 1.2 && t.f < o.f - fps * .8) fuell.push({ ...t, k: t.k * .5 }); vor = o.f; } roh = roh.concat(fuell);
  }
  for (const o of roh) { const r = raster(o.f), passt = r.ab < .045; o.passt = passt; o.pos = r.pos; o.t = zeit(o.f) - FRUEH[o.wer]; o.w = o.k * (passt ? (r.q === 0 ? 1.7 : r.q === 2 ? 1.35 : [.6, .65, .72, .86, 1][nr]) : .6); }
  roh = roh.filter((o) => o.t > .6 && o.t < dauer - .4).sort((p, q) => p.t - q.t);
  // Derselbe Riff soll jedes Mal gleich zu greifen sein. Dafür werden Takte verglichen: Was gleich klingt, bekommt dasselbe Muster
  const im = roh.filter((o) => o.passt).length > roh.length * .6 && schlagF.length > 12; let eins = 0; { let g = -1; for (let q = 0; q < 4; q++) { let v = 0, n = 0; for (let i = q; i < schlagF.length; i += 4) { v += f1[schlagF[i]] || 0; n++; } if (v / n > g) { g = v / n; eins = q; } } }
  const TK = Math.max(1, Math.ceil((schlagF.length + 4 - eins) / 4)), takt = (pos) => Math.floor((pos + 16 - eins * 4) / 16), platz16 = (pos) => ((pos - eins * 4) % 16 + 16) % 16, amRaster = (pos) => { const i = Math.floor(pos / 4), x = schlagF[Math.min(i, schlagF.length - 1)], y = i + 1 < schlagF.length ? schlagF[i + 1] : x + lag; return x + (y - x) * (pos % 4) / 4; };
  const MB = 14, BILD = [], XX = instr === 'schlagzeug' ? T.knall : instr === 'bass' ? T.klang : M.map((x, i) => x + S[i]), u1 = Math.max(0, hz.findIndex((h) => h > (instr === 'bass' ? 40 : 90))), u2 = instr === 'bass' ? hz.findIndex((h) => h > 420) : hz.findIndex((h) => h > 6000), band = (q) => Math.min(MB - 1, Math.floor((q - u1) / (u2 - u1) * MB)), mb = new Float32Array(MB);
  for (let k = 0; k <= TK; k++) { const v = new Float32Array(MB * 16); for (let p = 0; p < 16; p++) { const pos = k * 16 - 16 + eins * 4 + p; if (pos < 0 || pos >= schlagF.length * 4) continue; const f = Math.round(amRaster(pos)); for (let q = u1; q < u2; q++) { let m = 0; for (let d = 0; d < 5; d++) m += XX[Math.min(F - 1, f + d) * B + q]; v[p * MB + band(q)] += m; } } for (let i = 0; i < v.length; i++) { v[i] = Math.sqrt(v[i]); mb[i % MB] += v[i] / 16 / (TK + 1); } BILD.push(v); }
  for (const v of BILD) { let n = 0; for (let i = 0; i < v.length; i++) { v[i] = v[i] / (mb[i % MB] + 1e-9) - 1; } let m = 0; for (const x of v) m += x / v.length; for (let i = 0; i < v.length; i++) { v[i] -= m; n += v[i] * v[i]; } n = Math.sqrt(n) || 1; for (let i = 0; i < v.length; i++) v[i] /= n; }
  const GR = [], zu = []; BILD.forEach((v, k) => { let g = null, w = .6; for (const x of GR) { let c = 0, n = 0; for (let i = 0; i < v.length; i++) { c += v[i] * x.m[i]; n += x.m[i] * x.m[i]; } c /= Math.sqrt(n) || 1; if (c > w) { w = c; g = x; } } if (!g) GR.push(g = { m: new Float32Array(v.length), l: [], f: {} }); g.l.push(k); for (let i = 0; i < v.length; i++) g.m[i] += v[i]; zu[k] = g; });
  // Je Taktgruppe: Wie stark ist jeder Sechzehntel im Schnitt, welcher Ton klingt dort meistens?
  const stimme = (o) => o.wer < 3 ? 1 + o.wer : 0; for (const o of roh) if (im && o.passt) { const g = zu[takt(o.pos)]; if (!g) continue; const k = platz16(o.pos) + 16 * stimme(o), e = g.f[k] = g.f[k] || { p: platz16(o.pos), wer: o.wer, w: 0, n: 0, ton: [], klingt: [], in: new Set() }; e.in.add(takt(o.pos)); e.w += o.w; if (o.ton) e.ton.push(o.ton); if (o.klingt) e.klingt.push(o.klingt); o.key = k; o.g = g; }
  const haeufig = (l) => { const z = {}; let b = 0; for (const x of l) { z[x] = (z[x] || 0) + 1; if (!b || z[x] > z[b]) b = x; } return b; }, medi = (l) => l.length ? l.slice().sort((p, q) => p - q)[l.length >> 1] : 0;
  for (const g of GR) for (const e of Object.values(g.f)) { e.n = e.in.size / g.l.length; e.w /= g.l.length; e.ton = haeufig(e.ton); e.klingt = medi(e.klingt); }
  // Je Takt die wichtigsten, mit genug Abstand für die Finger. Bassdrum und Becken dürfen zusammenfallen
  let lm = 0; const laut = new Float32Array(F); for (let f = 0; f < F; f++) { let s = 0; for (let b = 0; b < B; b += 3) s += M[f * B + b]; laut[f] = s; lm += s; } lm = lm / F || 1;
  const lautVon = (a, e) => { let s = 0, n = 0; for (let f = Math.max(0, Math.round(a)); f < e && f < F; f++) { s += laut[f]; n++; } return n ? Math.max(.5, Math.min(1.3, .4 + .6 * s / n / lm)) : .5; };
  const zugleich = (p, o) => nr > 1 && p.wer !== o.wer && p.wer < 3 && o.wer < 3; let wahl = [];
  if (im) {
    const TL = lag * 4 / fps, S16 = TL / 16; for (const g of GR) {
      let l = 0; for (const k of g.l) l += lautVon(amRaster(Math.max(0, k * 16 - 16 + eins * 4)), amRaster(Math.max(0, k * 16 + eins * 4))) / g.l.length; let frei = Math.max(1, Math.round(TL * V.dichte * l)); g.an = [];
      for (const [k, e] of Object.entries(g.f).filter(([, e]) => e.n >= (g.l.length > 2 ? .4 : .3)).sort((p, q) => q[1].w - p[1].w)) { if (!frei) break; if (g.an.some((p) => { const ab = Math.min(Math.abs(p.e.p - e.p), 16 - Math.abs(p.e.p - e.p)) * S16; return ab < V.luecke - .015 && !(ab === 0 && zugleich(p.e, e)); })) continue; g.an.push({ k: +k, e }); frei--; }
    }
    for (let k = 0; k <= TK; k++) for (const { k: key, e } of zu[k].an) { const pos = k * 16 - 16 + eins * 4 + e.p; if (pos < 0 || pos >= schlagF.length * 4) continue; const o = roh.find((q) => q.key === key && q.pos === pos) || roh.find((q) => stimme(q) === stimme(e) && q.passt && q.pos === pos); if (!o && e.n < .66) continue; const t = o ? o.t : zeit(amRaster(pos)) - .012; if (t < .6 || t > dauer - .4) continue; if (!o && laut[Math.min(F - 1, Math.round(amRaster(pos)) + 2)] < lm * .3) continue; wahl.push({ t, wer: e.wer, ton: e.ton, klingt: e.klingt, w: e.w, g: zu[k], p: e.p, f: o ? o.f : Math.round(amRaster(pos)) }); }
    wahl.sort((p, q) => p.t - q.t); wahl = wahl.filter((o, i) => { for (let j = i - 1; j >= 0 && o.t - wahl[j].t < V.luecke; j--) if (!wahl[j].weg && wahl[j].g !== o.g && !(o.t - wahl[j].t < .035 && zugleich(wahl[j], o)) && o.t - wahl[j].t < V.luecke * .8) { o.weg = true; return false; } return true; });
  } else for (let a = 0; a < dauer; a += 4) { let frei = Math.round(4 * V.dichte * lautVon(a * fps, (a + 4) * fps)); for (const o of roh.filter((o) => o.t >= a && o.t < a + 4).sort((p, q) => q.w - p.w)) { if (!frei) break; if (wahl.some((p) => Math.abs(p.t - o.t) < V.luecke && !(Math.abs(p.t - o.t) < .035 && zugleich(p, o)))) continue; wahl.push(o); frei--; } }
  wahl.sort((p, q) => p.t - q.t);
  // Bahnen: Trommeln haben feste Plätze, bei Saiten gehören gleiche Töne auf dieselbe Bahn, tiefe links
  const alleT = wahl.map((o) => o.ton).filter(Boolean).sort((p, q) => p - q), hochWie = (t) => { let n = 0; while (n < alleT.length && alleT[n] < t) n++; return n / Math.max(1, alleT.length); };
  const leiter = (um) => { if (um.length <= bahnen) { const m = um.length ? hochWie(um[um.length >> 1]) : .5, ab = Math.round(m * (bahnen - um.length)); return (t) => ab + um.indexOf(t); } return (t) => Math.min(bahnen - 1, Math.floor(um.indexOf(t) / um.length * bahnen)); };
  if (im) for (const g of GR) { const um = [...new Set(g.an.map((x) => x.e.ton).filter(Boolean))].sort((p, q) => p - q); g.bahn = leiter(um); }
  const noten = []; let vb = -1, vt = -9, hin = 1; wahl.forEach((o, i) => {
    let b; if (o.wer < 3) b = instr === 'schlagzeug' ? [0, 1, bahnen === 3 ? 2 : (o.p === undefined ? i % 2 : o.p % 4 === 2) ? 2 : 3][o.wer] : o.wer ? bahnen - 2 : 0;
    else { if (o.g && im) b = o.ton ? o.g.bahn(o.ton) : 1; else { const um = [...new Set(wahl.slice(Math.max(0, i - 14), i + 15).filter((p) => p.ton).map((p) => p.ton))].sort((p, q) => p - q); b = um.length < 2 ? 1 : leiter(um)(o.ton); } if (!(b >= 0)) b = 1; }
    // Sehr schnelle Wiederholungen auf zwei Finger verteilen
    if (o.p !== undefined && !o.p) hin = 1; if (instr !== 'schlagzeug' && b === vb && o.t - vt < .19) { b = b + hin; if (b < 0 || b >= bahnen) b -= 2 * hin; }
    const l = noten[noten.length - 1]; if (l && o.t - l.t < .035) { o.t = l.t; if (l.bahn === b) b = (b + 2) % bahnen; }
    const nach = wahl.slice(i + 1, i + 9).find((p) => p.t - o.t > .05), platz = (nach ? nach.t : dauer) - o.t; noten.push({ t: o.t, bahn: b, lang: o.wer >= 3 && platz > .7 && o.klingt > .6 ? Math.min(2.4, platz - .28, o.klingt) : 0, wer: o.wer, st: o.w }); vb = b; vt = o.t;
  });
  return { noten, schlaege: schlagF.map(zeit), eins, dauer, bahnen, bpm: 60 * fps / lag, breit, gruppen: [GR.length, TK] };
}
// Löst das gewählte Instrument aus dem Lied. Was ich nicht spiele, fehlt dann wirklich, wie bei einer Band ohne Gitarristen.
// Hinweise sind: Klingt es lange oder knallt es? Welche Tonhöhe? Sitzt es in der Mitte oder an den Seiten?
export function taktTrennen(l, r, rate, instr, breit, vor, lang) {
  const N = 2048, H = 1024, K = N / 2 + 1, F = Math.floor((l.length - N) / H) + 1, c = new Float32Array(N / 2), s = new Float32Array(N / 2), w = new Float32Array(N), d = new Uint16Array(N), hz = rate / N;
  for (let i = 0; i < N / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / N); s[i] = Math.sin(2 * Math.PI * i / N); } for (let i = 0; i < N; i++) { w[i] = Math.sin(Math.PI * i / N); let q = 0; for (let j = 0; j < 11; j++) if (i >> j & 1) q |= 1 << (10 - j); d[i] = q; }
  const fft = (re, im) => { for (let g = 2; g <= N; g <<= 1) { const h = g >> 1, q = N / g; for (let i = 0; i < N; i += g) for (let j = 0; j < h; j++) { const C = c[j * q], S = s[j * q], a = i + j, b = a + h, u = re[b] * C + im[b] * S, v = im[b] * C - re[b] * S; re[b] = re[a] - u; im[b] = im[a] - v; re[a] += u; im[a] += v; } } };
  const Re = new Float32Array(F * N), Im = new Float32Array(F * N), X = new Float32Array(F * K), Q = new Float32Array(F * K), pk = new Float32Array(K), pp = new Float32Array(K);
  for (let f = 0; f < F; f++) {
    const re = Re.subarray(f * N, f * N + N), im = Im.subarray(f * N, f * N + N), o = f * H; for (let i = 0; i < N; i++) { re[d[i]] = l[o + i] * w[i]; im[d[i]] = r[o + i] * w[i]; } fft(re, im);
    for (let k = 0; k < K; k++) { const j = (N - k) % N, a = (re[k] + re[j]) / 2, b = (im[k] - im[j]) / 2, e = (im[k] + im[j]) / 2, g = (re[j] - re[k]) / 2, p = a * a + b * b + e * e + g * g; X[f * K + k] = Math.sqrt(p); pk[k] = pk[k] * .6 + (a * e + b * g) * 2; pp[k] = pp[k] * .6 + p; Q[f * K + k] = Math.max(0, Math.min(1, (1 - pk[k] / (pp[k] + 1e-12)) * 1.9)); }
  }
  const t = new Float32Array(17), mitte = (n) => { for (let i = 1; i < n; i++) { const v = t[i]; let j = i - 1; while (j >= 0 && t[j] > v) { t[j + 1] = t[j]; j--; } t[j + 1] = v; } return t[n >> 1]; }, rampe = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const fenster = Float32Array.from({ length: K }, (_, k) => { const x = k * hz; return instr === 'bass' ? rampe(x, 25, 45) * (1 - rampe(x, 260, 750)) : instr === 'schlagzeug' ? 1 : rampe(x, 85, 190) * (1 - .6 * rampe(x, 5000, 9000)); });
  const sl = new Float32Array(lang), sr = new Float32Array(lang), re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < F; f++) {
    const ab = f * H - vor; if (ab + N <= 0 || ab >= lang) continue; const R = f * N, zr = Re.subarray(R, R + N), zi = Im.subarray(R, R + N), a = Math.max(0, f - 6), b = Math.min(F - 1, f + 6);
    for (let k = 0; k < K; k++) {
      let g = 0; if (fenster[k]) {
        let n = 0; for (let q = a; q <= b; q++) t[n++] = X[q * K + k]; const h = mitte(n); n = 0; for (let q = Math.max(0, k - 8); q <= Math.min(K - 1, k + 8); q++) t[n++] = X[f * K + q]; const p = mitte(n), klingt = h * h / (h * h + p * p + 1e-12), seite = Q[f * K + k], x = k * hz;
        if (instr === 'bass') g = Math.min(1, h / (X[f * K + k] + 1e-9) * 1.15) * (1 - .4 * seite); else if (instr === 'schlagzeug') g = Math.pow(1 - klingt, .8) * (breit && x > 180 && x < 6000 ? 1 - .7 * seite : 1); else g = breit ? Math.max(klingt, seite * .85) * (.2 + .8 * seite) : klingt * .85;
        g *= fenster[k];
      }
      const j = (N - k) % N; re[d[k]] = zr[k] * g; im[d[k]] = -zi[k] * g; if (j !== k) { re[d[j]] = zr[j] * g; im[d[j]] = -zi[j] * g; }
    }
    fft(re, im); for (let i = 0; i < N; i++) { const o = ab + i; if (o >= 0 && o < lang) { sl[o] += re[i] * w[i] / N; sr[o] -= im[i] * w[i] / N; } }
  }
  const rl = new Float32Array(lang), rr = new Float32Array(lang); for (let i = 0; i < lang; i++) { rl[i] = (l[vor + i] || 0) - sl[i]; rr[i] = (r[vor + i] || 0) - sr[i]; }
  return { rl, rr, sl, sr };
}
// Artemis' eigenes Stück: ein harter Riff, Ton für Ton ausgerechnet. Hier sind Band und Instrument wirklich getrennt
export function taktRiff(stufe, instr, rate, zufall) {
  let saat = Math.floor((zufall || .37) * 2147483000) + 1; const rnd = () => (saat = saat * 16807 % 2147483647) / 2147483647, rau = () => rnd() * 2 - 1, BPM = 132, S = 15 / BPM, nr = ['noob', 'rookie', 'amateur', 'pro', 'hero'].indexOf(stufe), bahnen = nr ? 4 : 3, wahl = (l) => l[Math.floor(rnd() * l.length)];
  // Zahlen sind Halbtöne über dem tiefen E, x ist Pause, ein m dahinter heißt abgedämpft
  const R = { a: wahl(['0 0m 0m 3 x 0m 5 x 0 0m 0m 6 5 x 3 x', '0 x 0m 0m 3 x 0m 0m 5 x 3 x 0 0m 0m 0m', '0 0m x 0 0m x 7 x 6 x 5 x 3 x 2 x']), b: wahl(['0 0m 0m 0m 0 0m 0m 0m 3 x 5 x 6 x 5 x', '0m 0m 0 x 0m 0m 3 x 0m 0m 5 x 3 x 0 x']), c1: '0 - - - - - - - 8 - - - - - 8 x', c2: '3 - - - - - - - 10 - - - 10 - 9 -', s: '0 - - - 0m 0m 0 x 3 - - - 3m 3m 5 x' };
  const PLAN = 'i a a b a c1 c2 c1 c2 a b a a c1 c2 c1 c2 s s s s c1 c2 c1 c2 a a b e'.split(' '), T0 = 0, dauer = PLAN.length * 16 * S + 1.5, n = Math.floor(dauer * rate), neu = () => [new Float32Array(n), new Float32Array(n)], G = neu(), B = neu(), D = neu(), hz = (h) => 82.41 * Math.pow(2, h / 12), ev = { gitarre: [], bass: [], schlagzeug: [] };
  // Gezupfte Saiten durch einen übersteuerten Verstärker
  const zupf = (o, t, F, l, dumpf, treib, laut, hell) => {
    const s = F.map((f) => { const p = Math.max(8, Math.round(rate / f)), y = new Float32Array(p); let v = 0; for (let i = 0; i < p; i++) { v += (rau() - v) * hell; y[i] = v; } return { p, y, j: 0 }; }), i0 = Math.round(t * rate), m = Math.min(Math.round(l * rate), n - i0), zu = dumpf ? .974 : .9988; let a = 0, b = 0, h = 0;
    for (let i = 0; i < m; i++) { let x = 0; for (const q of s) { const k = q.j + 1 === q.p ? 0 : q.j + 1, v = q.y[q.j]; q.y[q.j] = (v + q.y[k]) * .5 * zu; q.j = k; x += v; } x = Math.tanh(x * treib); a += (x - a) * .34; b += (a - b) * .34; h += (b - h) * .012; o[i0 + i] += (b - h) * laut * Math.min(1, (m - i) / (rate * .012)); }
  };
  const trommel = (t, was, laut) => { const i0 = Math.round(t * rate), m = Math.min(Math.round(rate * { kick: .28, snare: .24, becken: .9, hat: .06 }[was]), n - i0); let h = 0; for (let i = 0; i < m; i++) { const s = i / rate, r = rau(); h += (r - h) * .3; let x = was === 'kick' ? Math.sin(6.283 * (48 * s + 3.6 * (1 - Math.exp(-s * 34)))) * Math.exp(-s * 11) * 1.05 + (r - h) * Math.exp(-s * 300) * .5 : was === 'snare' ? r * Math.exp(-s * 17) * .5 + Math.sin(6.283 * (185 * s + .8 * (1 - Math.exp(-s * 60)))) * Math.exp(-s * 22) * .6 : (r - h) * Math.exp(-s * (was === 'hat' ? 75 : 5)) * (was === 'hat' ? .22 : .3); x *= laut * .72; D[0][i0 + i] += x * (was === 'hat' ? .7 : 1); D[1][i0 + i] += x; } };
  PLAN.forEach((k, takt) => {
    const t0 = T0 + takt * 16 * S; if (k === 'i') { for (let i = 0; i < 4; i++) { trommel(t0 + i * 4 * S, 'hat', 2.2); trommel(t0 + i * 4 * S, 'kick', .8); if (i) ev.schlagzeug.push({ t: t0 + i * 4 * S, bahn: 0 }); } return; }
    if (k === 'e') { zupf(G[0], t0, [hz(0), hz(7), hz(12)], 1.9, false, 3, .3, .6); zupf(G[1], t0, [hz(0) * 1.003, hz(7), hz(12)], 1.9, false, 3, .3, .6); zupf(B[0], t0, [hz(-12)], 1.9, false, 1.5, .42, .25); trommel(t0, 'kick', 1); trommel(t0, 'becken', 1); for (const q of ['gitarre', 'bass']) ev[q].push({ t: t0, h: 0, lang: 1.4 }); ev.schlagzeug.push({ t: t0, bahn: 0 }, { t: t0, bahn: bahnen - 1 }); return; }
    const L = R[k].split(' '), solo = k === 's';
    L.forEach((x, i) => {
      if (x === 'x' || x === '-') return; const m = /m$/.test(x), h = parseInt(x, 10), t = t0 + i * S; let l = 1; while (L[i + l] === '-') l++; const d = l * S * (m ? 1 : l > 1 ? .98 : 1.6);
      const F = m ? [hz(h), hz(h + 7)] : [hz(h), hz(h + 7), hz(h + 12)], g = solo ? .24 : .46; zupf(G[0], t, F, d, m, 3, g, .55); zupf(G[1], t + .008, F.map((f) => f * 1.003), d, m, 3, g, .55); zupf(B[0], t, [hz(h - 12)], d, m, 1.6, .42, .25);
      if (!solo) ev.gitarre.push({ t, h: h + (m ? -.5 : 0), lang: l > 3 ? l * S * .86 : 0 }); ev.bass.push({ t, h, lang: l > 3 ? l * S * .86 : 0 });
    });
    // Solo auf der hohen Saite
    if (solo) { const P = [0, 3, 5, 7, 10, 12, 15, 17], muster = wahl(['2 0 2 2 0 2 4', '4 0 2 2 4 0 4', '2 2 2 2 2 2 4', '3 0 3 2 4 0 4']).split(' ').map(Number); let i = 0, p = Math.floor(rnd() * 4) + 2; for (const l of muster) { if (!l) continue; p = Math.max(0, Math.min(7, p + wahl([-2, -1, 1, 1, 2]))); const t = t0 + i * S; for (const c of [0, 1]) zupf(G[c], t + c * .006, [hz(P[p] + 24), hz(P[p] + 24) * 1.004], l * S * .97, false, 3.2, .5, .9); ev.gitarre.push({ t, h: P[p] + 24, lang: l > 3 ? l * S * .8 : 0 }); i += l; } }
    const chor = k[0] === 'c'; if (chor || takt === 1 || takt === 9 || takt === 17) { trommel(t0, 'becken', 1); ev.schlagzeug.push({ t: t0, bahn: bahnen - 1 }); }
    const kick = chor || solo ? [0, 3, 8, 10] : [0, 2, 6, 8, 11], snare = [4, 12]; for (const i of kick) { trommel(t0 + i * S, 'kick', 1); ev.schlagzeug.push({ t: t0 + i * S, bahn: 0 }); } for (const i of snare) { trommel(t0 + i * S, 'snare', 1); ev.schlagzeug.push({ t: t0 + i * S, bahn: 1 }); } for (let i = 0; i < 16; i += 2) { trommel(t0 + i * S, 'hat', chor ? 1.3 : 1); if (i % 4 === 2) ev.schlagzeug.push({ t: t0 + i * S, bahn: 2, klein: true }); }
  });
  B[1].set(B[0]); const X = { gitarre: G, bass: B, schlagzeug: D }, spur = X[instr], rest = Object.keys(X).filter((k) => k !== instr).map((k) => X[k]), rl = new Float32Array(n), rr = new Float32Array(n); for (const q of rest) for (let i = 0; i < n; i++) { rl[i] += q[0][i] * .62; rr[i] += q[1][i] * .62; } for (let i = 0; i < n; i++) { spur[0][i] *= .62; spur[1][i] *= .62; }
  // Aus den gespielten Tönen Steine machen: je nach Stufe nur die wichtigen
  const luecke = [.4, .3, .2, .2, .1][nr], proTakt = Math.round(S * 16 * [1.5, 2.2, 3.1, 4.2, 9][nr]), voll = {}, schwer = (e) => { const s = Math.round(e.t / S) % 16; return (s % 8 === 0 ? 4 : s % 4 === 0 ? 3 : s % 2 === 0 ? 2 : 1) + (e.lang ? 2 : 0) - (e.klein ? 1.5 : 0); }, noten = [];
  for (const e of ev[instr].slice().sort((a, b) => schwer(b) - schwer(a) || a.t - b.t)) if (!noten.some((p) => Math.abs(p.t - e.t) < luecke && !(Math.abs(p.t - e.t) < .001 && p.bahn !== e.bahn && instr === 'schlagzeug' && nr > 1)) && (voll[Math.floor(e.t / S / 16 + .01)] = (voll[Math.floor(e.t / S / 16 + .01)] || 0) + 1) <= proTakt) noten.push({ t: e.t, bahn: e.bahn || 0, h: e.h, lang: e.lang || 0, st: schwer(e), wer: instr === 'schlagzeug' ? e.bahn === 0 ? 0 : e.bahn === 1 ? 1 : 2 : instr === 'bass' ? 4 : 3 }); noten.sort((a, b) => a.t - b.t);
  if (instr !== 'schlagzeug') noten.forEach((e, i) => { const um = [...new Set(noten.slice(Math.max(0, i - 10), i + 11).map((p) => p.h))].sort((a, b) => a - b), r = um.indexOf(e.h); e.bahn = Math.min(bahnen - 1, um.length <= bahnen ? Math.floor(r + (bahnen - um.length) / 2) : Math.floor(r / um.length * bahnen)); });
  const schlaege = []; for (let t = 0; t < dauer - 1.5; t += S * 4) schlaege.push(t); return { rl, rr, sl: spur[0], sr: spur[1], noten, schlaege, eins: 0, dauer, bahnen };
}
// Band und Instrument laufen als zwei Spuren genau gleichzeitig. Das Instrument klingt nur, wenn getroffen wird
export function taktBand(ctx, ziel, rate, laenge, instr) {
  var N = function(g) { var n = ctx.createGain(); n.gain.value = g; return n; }, rest = ctx.createBiquadFilter(), spur = N(1), treib = ctx.createWaveShaper(), biss = N(0), summe = N(.8), zwei = ctx.createDynamicsCompressor(), laut = N(1), k = new Float32Array(1025), i, trommel = instr === 'schlagzeug', quellen = [];
  for (i = 0; i < 1025; i++) k[i] = Math.tanh((i / 512 - 1) * 5) * .5; treib.curve = k; rest.type = 'peaking'; rest.frequency.value = { bass: 90, schlagzeug: 2400 }[instr] || 1000; rest.Q.value = instr === 'bass' ? .6 : .4; rest.gain.value = 0;
  zwei.threshold.value = -7; zwei.ratio.value = 7; zwei.attack.value = .003; zwei.release.value = .12;
  var zit = ctx.createDelay(.05), lfo = ctx.createOscillator(), tiefe = N(0), hall = ctx.createDelay(.5), hallZ = N(.42), hallA = N(0); zit.delayTime.value = 0; lfo.frequency.value = 6.2; lfo.connect(tiefe); tiefe.connect(zit.delayTime); lfo.start(); zit.connect(spur); hall.delayTime.value = .19; spur.connect(hall); hall.connect(hallZ); hallZ.connect(hall); hall.connect(hallA); hallA.connect(summe);
  spur.connect(summe); spur.connect(treib); treib.connect(biss); biss.connect(summe); rest.connect(summe); summe.connect(zwei); zwei.connect(laut); laut.connect(ziel);
  var B = { laut: laut, start: 0, still: false,
    // Das nächste Stück beider Spuren an die richtige Stelle legen. Kommt es zu spät, fehlt nur der Anfang davon
    stueck: function(nr, rl, rr, sl, sr) {
      var wann = B.start + nr * laenge / rate, zuspaet = ctx.currentTime + .02 - wann;
      [[rl, rr, rest], [sl, sr, zit]].forEach(function(x) { if (!x[0] || zuspaet > x[0].length / rate) return; var b = ctx.createBuffer(2, x[0].length, rate), q = ctx.createBufferSource(); b.getChannelData(0).set(x[0]); b.getChannelData(1).set(x[1]); q.buffer = b; q.connect(x[2]); if (zuspaet > 0) q.start(ctx.currentTime + .02, zuspaet); else q.start(wann); quellen.push(q); q.onended = function() { quellen.splice(quellen.indexOf(q), 1); }; });
    },
    // Anschlag: springt nach vorn und klingt wieder aus. Ein langer Ton bleibt oben, solange der Finger liegt
    auf: function(gut, lang) {
      var t = ctx.currentTime, g = spur.gain, b = biss.gain; B.still = false; [g, b, rest.gain].forEach(function(p) { p.cancelScheduledValues(t); }); rest.gain.setTargetAtTime(0, t, .01);
      g.setTargetAtTime(gut ? 2.3 : 1.8, t, .005); g.setTargetAtTime(lang ? 1.7 : 1.15, t + (trommel ? .07 : .15), trommel ? .06 : .2); g.setTargetAtTime(.75, t + (lang ? lang : .55), .4);
      b.setTargetAtTime(trommel ? .25 : gut ? .6 : .35, t, .005); b.setTargetAtTime(lang ? .35 : 0, t + .13, .16); if (lang) b.setTargetAtTime(0, t + lang, .1);
    },
    zu: function() { if (B.still) return; B.still = true; var t = ctx.currentTime; [spur.gain, biss.gain, rest.gain].forEach(function(p) { p.cancelScheduledValues(t); }); spur.gain.setTargetAtTime(0, t, .018); biss.gain.setTargetAtTime(0, t, .01); rest.gain.setTargetAtTime(instr === 'bass' ? -12 : -9, t, .03); },
    offen: function() { B.still = false; var t = ctx.currentTime; [spur.gain, rest.gain].forEach(function(p) { p.cancelScheduledValues(t); }); spur.gain.setTargetAtTime(.9, t, .03); rest.gain.setTargetAtTime(0, t, .03); },
    // Den gehaltenen Ton ziehen, wie mit dem Hebel an der Gitarre
    wackel: function(a) { var t = ctx.currentTime; zit.delayTime.setTargetAtTime(a * .0045, t, .03); tiefe.gain.setTargetAtTime(a * .0044, t, .03); },
    kraft: function(an) { hallA.gain.setTargetAtTime(an ? .5 : 0, ctx.currentTime, .15); },
    // Das Publikum jubelt: viele Stimmen als Rauschen, dazu ein paar Pfiffe
    jubel: function(s, l) {
      var t = ctx.currentTime, n = Math.round(rate * s), b = ctx.createBuffer(2, n, rate), q = ctx.createBufferSource(), g = N(0), k, i, d, a, y, z;
      for (k = 0; k < 2; k++) { d = b.getChannelData(k); a = y = z = 0; for (i = 0; i < n; i++) { if (i % 900 === 0) z = .55 + Math.random() * .45; a += (z - a) * .0009; y += ((Math.random() * 2 - 1) - y) * .22; d[i] = y * a; } }
      for (k = 0; k < 3; k++) { var o = ctx.createOscillator(), og = N(0), st = t + .15 + Math.random() * s * .45; o.frequency.setValueAtTime(1500 + Math.random() * 500, st); o.frequency.linearRampToValueAtTime(2300 + Math.random() * 500, st + .16); o.frequency.linearRampToValueAtTime(1700, st + .42); og.gain.setTargetAtTime(.022 * l, st, .03); og.gain.setTargetAtTime(0, st + .34, .04); o.connect(og); og.connect(summe); o.start(st); o.stop(st + .7); }
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = .55; q.buffer = b; q.connect(f); f.connect(g); g.connect(summe); g.gain.setTargetAtTime(.75 * l, t, .16); g.gain.setTargetAtTime(0, t + s * .5, s * .16); q.start(t);
    },
    // Danebengegriffen: Saiten kratzen dumpf, bei der Trommel klackt der Rand
    kratz: function(bahn) {
      var t = ctx.currentTime, l = Math.round(rate * .11), b = ctx.createBuffer(1, l, rate), d = b.getChannelData(0), q = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = N(.9), j, p = Math.round(rate / ({ bass: 62, schlagzeug: 900 }[instr] || 150 + 24 * (bahn || 0)));
      for (j = 0; j < l; j++) d[j] = j < p ? Math.random() * 2 - 1 : (d[j - p] + d[j - p + 1]) * .455; f.type = 'bandpass'; f.frequency.value = { bass: 260, schlagzeug: 1900 }[instr] || 950; f.Q.value = .7; g.gain.setTargetAtTime(.001, t + .02, .03); q.buffer = b; q.connect(f); f.connect(g); g.connect(summe); q.start(t);
    },
    stopp: function() { var t = ctx.currentTime; laut.gain.cancelScheduledValues(t); laut.gain.setTargetAtTime(0, t, .05); quellen.slice().forEach(function(q) { try { q.stop(t + .3); } catch (e) {} }); setTimeout(function() { try { lfo.stop(); laut.disconnect(); } catch (e) {} }, 600); }
  };
  return B;
}
