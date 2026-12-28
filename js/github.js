// Startet die Suche bei GitHub und holt das verschlüsselte Ergebnis. Der Zugang darf nur Abläufe starten, keinen Code ändern.
const fail = (m, extra) => Object.assign(new Error(m), { friendly: true, ...extra }), API = "https://api.github.com/repos/", FLOW = "/actions/workflows/suche.yml";
export const validToken = (x) => typeof x === "string" && /^github_pat_\w{20,240}$/.test(x);
export const tokenPage = (repo) => `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: "Artemis Suche", description: "Startet die Suche von Artemis", target_name: repo.split("/")[0], expires_in: 366, actions: "write" })}`;
async function call(repo, token, path, body, method = body ? "POST" : "GET") {
    let r; try { r = await fetch(API + repo + path, { method, headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(20000), referrerPolicy: "no-referrer" }); } catch (e) { throw fail("GitHub ist gerade nicht erreichbar.", { netz: true }); }
    if (r.ok) return r.status === 204 ? null : r.json().catch(() => null);
    if (r.status === 401) throw fail("GitHub nimmt den Zugang nicht mehr an. Vielleicht ist er abgelaufen. Leg unter „Suche bei GitHub“ einen neuen an.");
    if (r.status === 429 || r.headers.get("x-ratelimit-remaining") === "0") throw fail("GitHub braucht eine kurze Pause. Versuch es später noch einmal.");
    if (r.status === 403 || r.status === 404) throw fail("Der Zugang darf die Suche nicht starten. Wähl bei GitHub dein Projekt aus und stell „Actions“ auf „Read and write“.");
    throw fail(`GitHub hat den Auftrag nicht angenommen (${r.status}).`);
}
export const runs = async (repo, token) => { const x = await call(repo, token, `${FLOW}/runs?event=workflow_dispatch&per_page=5`); return x && Array.isArray(x.workflow_runs) ? x.workflow_runs : []; };
export const start = (repo, token, auftrag) => call(repo, token, `${FLOW}/dispatches`, { ref: "main", inputs: { auftrag } });
// GitHub schaltet Zeitpläne ab, wenn sich im Projekt lange nichts tut
export const wake = (repo, token) => call(repo, token, `${FLOW}/enable`, null, "PUT");
// Das Ergebnis ist öffentlich abgelegt und braucht keinen Zugang. Die zweite Adresse hinkt bis zu fünf Minuten nach.
export async function result(repo, name = "treffer.json") {
    let r, lost = 0; for (const [u, h] of [[`${API}${repo}/contents/${name}?ref=suche`, { accept: "application/vnd.github.raw+json" }], [`https://raw.githubusercontent.com/${repo}/suche/${name}`, {}]]) { try { r = await fetch(u, { headers: h, cache: "no-store", signal: AbortSignal.timeout(20000), referrerPolicy: "no-referrer" }); } catch (e) { lost++; continue; } if (r.ok) return r.json(); if (r.status === 404) break; }
    if (r && r.status === 404) throw fail("Bei GitHub liegt noch kein Ergebnis."); throw fail(lost > 1 ? "GitHub ist gerade nicht erreichbar." : "GitHub hat das Ergebnis nicht herausgegeben.");
}
