// Hörproben von Apple. Die Suche leitet Apple auf dem iPhone oft in seine Musik-App um, dem kann eine Webseite nicht folgen.
// Darum fragt Artemis bekannte Bands direkt über ihre Nummer ab und sucht nur, wenn es sein muss, auf Wegen ohne Umleitung.
const BANDS = {
    "3 Doors Down": 101604, "a-ha": 166566, "ABBA": 372976, "AC/DC": 5040714, "Adele": 262836961, "Aerosmith": 115386, "Airbourne": 258928125, "Alice in Chains": 462221, "Alter Bridge": 73789273, "Amon Amarth": 54261107,
    "Arctic Monkeys": 62820413, "Armin van Buuren": 17976294, "ATB": 4317519, "Audioslave": 825191, "Avicii": 298496035, "Bad Religion": 150160, "Barely Alive": 634813449, "Beastie Boys": 1971863, "Beatsteaks": 32426114,
    "Billy Idol": 550949, "Billy Talent": 1806816, "Black Sabbath": 165907, "blink-182": 116851, "Bon Jovi": 122782, "Bruno Mars": 278873078, "Bullet for My Valentine": 50077521, "Bush": 154751, "Böhse Onkelz": 17364502,
    "Camo & Krooked": 288242555, "Charlotte de Witte": 768227318, "Chase & Status": 121546679, "Coldplay": 471744, "Combichrist": 49450697, "Daft Punk": 5468295, "Darude": 1472380750, "deadmau5": 78011850, "Deep Purple": 135532,
    "Def Leppard": 117554, "Deftones": 1092903, "Deichkind": 44543005, "Depeche Mode": 148377, "Die Fantastischen Vier": 14842255, "Die Toten Hosen": 18469884, "Die Ärzte": 68347153, "Disturbed": 156807, "Doctor P": 337725870,
    "Donots": 19263996, "Dropkick Murphys": 2928220, "Drowning Pool": 95701594, "Dua Lipa": 1031397873, "Duran Duran": 487384, "Eagles": 1053549, "Ed Sheeran": 183313439, "Eisbrecher": 120379659, "Eminem": 111051,
    "Europe": 461932, "Evanescence": 42102393, "Excision": 287726822, "Faithless": 20605, "Fatboy Slim": 1093405, "Feuerschwanz": 211261102, "Flux Pavilion": 320239411, "Foo Fighters": 6906197, "Franz Ferdinand": 6596751,
    "Garbage": 109997, "Godsmack": 250737, "Gojira": 65158676, "Goldie": 615459457, "Green Day": 954266, "Guns N' Roses": 106621, "Herbert Grönemeyer": 15034745, "High Contrast": 15578286, "Hole": 115269, "House of Pain": 5166342,
    "Imagine Dragons": 358714030, "In Extremo": 13081290, "In Flames": 15866128, "Incubus": 465707, "Iron Maiden": 546381, "Judas Priest": 154707, "Justice": 145072812, "Katy Perry": 64387566, "Kavinsky": 115429828,
    "Kendrick Lamar": 368183298, "Kings of Leon": 1883403, "Kiss": 118108, "KMFDM": 5544454, "Knife Party": 440719207, "Korn": 466532, "Kraftklub": 1445610005, "Lady Gaga": 277293880, "Led Zeppelin": 994656,
    "Lenny Kravitz": 160410, "Limp Bizkit": 105544, "Linkin Park": 148662, "Madonna": 20044, "Marilyn Manson": 251375, "Mark Ronson": 14400049, "Megadeth": 488289, "Metallica": 3996865, "Michael Jackson": 32940,
    "Miley Cyrus": 137057909, "Moderat": 298816155, "Modestep": 443583877, "Motörhead": 539605, "Mr. Oizo": 28417453, "Mudhoney": 191949, "Mudvayne": 468521, "Muse": 1093360, "Mötley Crüe": 284113, "Nickelback": 5280361,
    "Nine Inch Nails": 107917, "Nirvana": 112018, "Noisia": 103804740, "Oasis": 512633, "OneRepublic": 260414340, "Oomph!": 19608482, "OutKast": 289550, "P!nk": 4488522, "Pantera": 155209, "Papa Roach": 3445763,
    "Paul Kalkbrenner": 49254184, "Paul van Dyk": 6505474, "Pearl Jam": 467464, "Pendulum": 118007099, "Pet Shop Boys": 488020, "Peter Fox": 123051403, "Placebo": 649817, "Powerwolf": 272130237, "Puddle of Mudd": 109754,
    "Queen": 3296287, "Queens of the Stone Age": 857919, "Radiohead": 657515, "Rammstein": 408932, "Ramones": 60715, "Rancid": 1857507, "Red Hot Chili Peppers": 889780, "Rihanna": 63346553, "Robert Miles": 395571,
    "Royal Blood": 809772445, "Run-D.M.C.": 15973, "Sabaton": 184065032, "Scorpions": 602212, "Silverchair": 463123, "Simple Minds": 645533, "Slayer": 414425, "Slipknot": 6907568, "Social Distortion": 543473,
    "Soundgarden": 133036, "Static-X": 161690, "Stone Temple Pilots": 889772, "Sub Focus": 152742627, "Survivor": 3713599, "System of a Down": 462715, "Temple of the Dog": 94579, "The Beatles": 136975, "The Black Keys": 5893059,
    "The Chemical Brothers": 3726283, "The Clash": 522000, "The Cure": 566519, "The Offspring": 2820865, "The Prodigy": 1093102, "The Rolling Stones": 1249595, "The Weeknd": 479756766, "The White Stripes": 2456318,
    "Thirty Seconds to Mars": 2307416, "Tiësto": 4091218, "Toto": 462614, "Trivium": 47123955, "Van Halen": 166529, "Volbeat": 157709052, "Whitesnake": 107115, "Wilkinson": 3075647, "Wolfmother": 27076064, "Zomboy": 459440652,
    "ZZ Top": 215917
};
const plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(), IT = "https://itunes.apple.com/", LAND = { country: "DE" };
const IDS = new Map(Object.entries(BANDS).map(([n, i]) => [plain(n), i])), LANG = [...IDS.keys()].sort((a, b) => b.length - a.length), merk = new Map();
export const get = (u) => fetch(u, { signal: AbortSignal.timeout(12000), referrerPolicy: "no-referrer", credentials: "omit" });
export const bekannt = (wer) => IDS.has(plain(wer));
async function json(u, hol) { const r = await hol(u); if (!r.ok) throw new Error(`Apple ${r.status}`); return ((await r.json()).results || []).filter((x) => x && x.previewUrl); }
// Die beliebtesten Lieder einer Band
async function band(i, hol) { if (!merk.has(i)) { const l = await json(`${IT}lookup?${new URLSearchParams({ id: i, entity: "song", limit: 100, ...LAND })}`, hol); if (!l.length) return []; merk.set(i, l); if (merk.size > 60) merk.delete(merk.keys().next().value); } return merk.get(i); }
// suche: { term, limit, attribute } wie bei Apple. Steckt eine bekannte Band darin, zählt der Rest als Titel
export async function proben({ term, limit = 25, attribute }, hol = get) {
    const t = plain(term), n = Number(limit), name = attribute ? (IDS.has(t) ? t : "") : LANG.find((b) => t === b || t.startsWith(b + " ") || t.endsWith(" " + b)) || ""; let lost = null;
    if (name) try {
        const l = await band(IDS.get(name), hol), rest = t === name ? "" : (t.startsWith(name + " ") ? t.slice(name.length) : t.slice(0, -name.length)).replace(/^\s*(?:von|by)\s+|\s+(?:von|by)\s*$/g, " ").trim(), q = (x) => plain(x.trackName), hit = rest ? l.filter((x) => q(x) === rest).concat(l.filter((x) => q(x) !== rest && (q(x).startsWith(rest) || (q(x).length > 3 && rest.includes(q(x)))))) : l; if (hit.length) return { results: hit.slice(0, attribute ? 100 : n) };
    } catch (e) { lost = e; }
    const p = { term, limit: n, ...(attribute ? { attribute } : {}) };
    for (const u of [`${IT}search?${new URLSearchParams({ media: "all", entity: "song", ...LAND, ...p })}`, `${IT}search?${new URLSearchParams({ entity: "musicTrack", ...LAND, ...p })}`, `${IT}de/search?${new URLSearchParams({ entity: "song", ...p })}`]) try { return { results: await json(u, hol) }; } catch (e) { lost = e; }
    throw lost;
}
