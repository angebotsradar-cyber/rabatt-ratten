// Erzeugt für Suchmaschinen eine eigene Seite pro Ort (z. B. /angebote/itzehoe/),
// eine Übersicht /angebote/ und die sitemap.xml. Läuft in der Automatik vor dem Veröffentlichen.
// Aufruf: node skripte/ortsseiten.mjs <Zielordner>   (Standard: _site)
// Die Seiten sind reines HTML ohne Programmcode und werden bei jedem Lauf neu erzeugt (nicht im Repo gespeichert).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ZIEL = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
const BASIS = 'https://rabattratten.de';
const UMKREIS = 10;          // km um den Ort
const MIN_MAERKTE = 3;       // Orte mit weniger Märkten bekommen keine eigene Seite
// Gebiete, für die regionale Angebote geprüft wurden (gleich wie in js/app.js)
const GEBIETE_STD = { 'Hamburg, Pinneberg, Steinburg und Dithmarschen': [{ lat: 54.05, lon: 9.3, km: 38 }, { lat: 53.62, lon: 9.95, km: 40 }] };

const lade = async (datei) => {
  const ctx = { window: {} };
  vm.runInNewContext(await readFile(path.join(ROOT, 'daten', datei), 'utf8'), ctx);
  return ctx.window;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const rad = (x) => (x * Math.PI) / 180;
const km = (a, b) => {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const slug = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const datum = (iso) => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
const fmtKm = (d) => (d < 1 ? Math.round(d * 1000 / 50) * 50 + ' m' : d.toFixed(1).replace('.', ',') + ' km');

const { ANGEBOTE } = await lade('angebote.js');
const { MAERKTE } = await lade('maerkte.js');
const heute = new Date().toISOString().slice(0, 10);
const GEBIETE = { ...GEBIETE_STD, ...(ANGEBOTE.gebiete || {}) };
const angebote = (ANGEBOTE.angebote || []).filter((o) => o.bis >= heute && o.von <= heute && o.name && o.shop && o.preis > 0);
const filialen = MAERKTE.m.map((f) => ({ kette: MAERKTE.ketten[f[0]], strasse: f[1], plz: f[2], ort: f[3], lat: f[4], lon: f[5], name: f[6] }));

// Orte bestimmen: Schleswig-Holstein und Hamburg (PLZ 20–25), mindestens MIN_MAERKTE Märkte
// Gleichnamige Orte weit auseinander (z. B. Burg in Dithmarschen und Burg auf Fehmarn) werden getrennt:
// Märkte eines Namens werden zu Gruppen zusammengefasst, die höchstens 30 km auseinanderliegen.
const nachName = new Map();
for (const f of filialen) {
  if (!f.ort || !/^2[0-5]\d{3}$/.test(f.plz)) continue;
  const name = f.ort.trim();
  if (!nachName.has(name)) nachName.set(name, []);
  nachName.get(name).push(f);
}
const mitte = (l) => ({ lat: l.reduce((s, f) => s + f.lat, 0) / l.length, lon: l.reduce((s, f) => s + f.lon, 0) / l.length });
let orte = [];
for (const [name, alle] of nachName) {
  const cluster = [];
  for (const f of alle) {
    const c = cluster.find((c) => km(mitte(c), f) <= 30);
    c ? c.push(f) : cluster.push([f]);
  }
  const gross = cluster.filter((c) => c.length >= MIN_MAERKTE);
  for (const c of gross) {
    const plz = [...new Set(c.map((f) => f.plz))].sort();
    const anzeige = gross.length > 1 ? `${name} (${plz[0]})` : name;
    orte.push({ name: anzeige, suche: gross.length > 1 ? plz[0] : name, slug: slug(anzeige), plz, ...mitte(c) });
  }
}
orte = orte.filter((o) => o.slug).sort((a, b) => a.name.localeCompare(b.name, 'de'));
// doppelte Kurznamen vermeiden
const vergeben = new Set();
for (const o of orte) { while (vergeben.has(o.slug)) o.slug += '-2'; vergeben.add(o.slug); }

const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f6f8;color:#18202b}
a{color:#0b7a5c}.wrap{max-width:980px;margin:0 auto;padding:0 16px}header{background:#fff;border-bottom:1px solid #e2e6eb}
.top{display:flex;align-items:center;gap:10px;padding-top:10px;padding-bottom:10px}.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:1.2rem;text-decoration:none;color:#18202b}
.logo img{border-radius:9px}.logo span{color:#0b7a5c}.hero{background:linear-gradient(135deg,#0b7a5c,#13a56f);color:#fff;border-radius:18px;padding:22px;margin:18px 0}
.hero h1{margin:0 0 8px;font-size:clamp(1.5rem,4vw,2.1rem);line-height:1.2}.hero p{margin:0 0 14px}
.btn{display:inline-block;background:#ff6b35;color:#fff;font-weight:700;text-decoration:none;padding:12px 18px;border-radius:12px}
h2{font-size:1.25rem;margin:26px 0 10px}.kette{background:#fff;border:1px solid #e2e6eb;border-radius:14px;padding:6px 14px;margin:10px 0}
.kette h3{margin:8px 0;font-size:1.05rem}.kette h3 small{font-weight:400;color:#5a6473}
table{width:100%;border-collapse:collapse}td{padding:7px 4px;border-top:1px solid #eef1f4;vertical-align:top}td.p{text-align:right;white-space:nowrap;font-weight:700}
td.p s{color:#5a6473;font-weight:400;margin-left:6px}.klein{font-size:.88rem;color:#5a6473}ul.m{columns:2;padding-left:18px}@media(max-width:600px){ul.m{columns:1}}
.orte{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.orte a{display:inline-block;background:#fff;border:1px solid #e2e6eb;border-radius:999px;padding:6px 12px;text-decoration:none}
footer{background:#14201b;color:#c9d6cf;margin-top:30px;padding:20px 0;font-size:.9rem}footer a{color:#c9d6cf}`;
const kopf = (titel, beschreibung, url, extraLd) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(beschreibung)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/bilder/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/bilder/apple-touch-icon.png">
<link rel="stylesheet" href="/angebote/seiten.css">
<meta name="theme-color" content="#0b7a5c">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Rabatt Ratten">
<meta property="og:locale" content="de_DE">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(titel)}">
<meta property="og:description" content="${esc(beschreibung)}">
<meta property="og:image" content="${BASIS}/bilder/og-bild.jpg">
<meta name="twitter:card" content="summary_large_image">
${extraLd ? `<script type="application/ld+json">${JSON.stringify(extraLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header><div class="wrap top"><a class="logo" href="/"><img src="/bilder/icon.svg" alt="" width="34" height="34">Rabatt <span>Ratten</span></a></div></header>
<main class="wrap">`;
const fuss = `</main>
<footer><div class="wrap">
<p><a href="/">Startseite</a> · <a href="/angebote/">Angebote nach Ort</a> · <a href="/impressum.html">Impressum</a> · <a href="/datenschutz.html">Datenschutz</a> · <a href="/nutzungsbedingungen.html">Nutzungsbedingungen</a></p>
<p>Alle Angaben ohne Gewähr, solange der Vorrat reicht. Maßgeblich ist der Preis im Markt. Filialstandorte: © OpenStreetMap-Mitwirkende (ODbL).</p>
</div></footer>
</body>
</html>
`;
const brot = (eintraege) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: eintraege.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });

await mkdir(path.join(ZIEL, 'angebote'), { recursive: true });
await writeFile(path.join(ZIEL, 'angebote', 'seiten.css'), CSS);

const sitemap = [`${BASIS}/`, `${BASIS}/angebote/`];
let seiten = 0;
for (const ort of orte) {
  const nah = filialen.map((f) => ({ ...f, d: km(ort, f) })).filter((f) => f.d <= UMKREIS).sort((a, b) => a.d - b.d);
  const naechste = {};
  for (const f of nah) if (!naechste[f.kette]) naechste[f.kette] = f;
  const imGebiet = (g) => (GEBIETE[g] || []).some((z) => km(ort, z) <= z.km + UMKREIS);
  const passend = angebote.filter((o) => naechste[o.shop] && (!o.ort || imGebiet(o.ort)));
  const proKette = new Map();
  for (const o of passend) { if (!proKette.has(o.shop)) proKette.set(o.shop, []); proKette.get(o.shop).push(o); }
  const ketten = [...proKette.keys()].sort((a, b) => proKette.get(b).length - proKette.get(a).length);
  const haeufig = {}; for (const o of passend) haeufig[o.bis] = (haeufig[o.bis] || 0) + 1;
  const bis = Object.keys(haeufig).sort((a, b) => haeufig[b] - haeufig[a])[0] || null;
  const kettenText = ketten.length ? ketten.slice(0, 6).join(', ') + (ketten.length > 6 ? ' und mehr' : '') : 'Supermärkten';
  const bekannt = ['Lidl', 'Aldi Nord', 'Penny', 'Netto', 'REWE', 'Edeka', 'Kaufland', 'famila', 'Marktkauf', 'Rossmann', "denn's Biomarkt"].filter((k) => proKette.has(k));
  const titel = `Angebote ${ort.name} diese Woche: ${bekannt.length ? bekannt.slice(0, 3).join(', ') + (bekannt.length > 3 ? ' & mehr' : '') : 'Supermärkte'} | Rabatt Ratten`;
  const beschreibung = `${passend.length} aktuelle Angebote von ${kettenText} in ${ort.name} und Umgebung. ${nah.length} Märkte im Umkreis von ${UMKREIS} km. Kostenlos, ohne Anmeldung.`;
  const url = `${BASIS}/angebote/${ort.slug}/`;
  const nachbarn = orte.filter((o) => o !== ort).map((o) => ({ ...o, d: km(ort, o) })).sort((a, b) => a.d - b.d).slice(0, 10);

  let html = kopf(titel, beschreibung, url, brot([['Rabatt Ratten', `${BASIS}/`], ['Angebote nach Ort', `${BASIS}/angebote/`], [`Angebote ${ort.name}`, url]]));
  html += `<section class="hero"><h1>Angebote in ${esc(ort.name)} diese Woche</h1>
<p>${passend.length ? `${passend.length} Angebote von ${ketten.length} Händlern` : 'Noch keine Angebote erfasst'} in und um ${esc(ort.name)} (${ort.plz.slice(0, 4).join(', ')}${ort.plz.length > 4 ? ' …' : ''})${bis ? `, die meisten gültig bis ${datum(bis)}` : ''}. ${nah.length} Märkte im Umkreis von ${UMKREIS} km.</p>
<a class="btn" href="/?ort=${encodeURIComponent(ort.suche)}">Alle Angebote mit Filter und Merkliste öffnen</a></section>`;
  if (ketten.length) {
    html += `<h2>Aktuelle Angebote in ${esc(ort.name)}</h2>`;
    for (const k of ketten) {
      const f = naechste[k];
      const liste = proKette.get(k).sort((a, b) => ((b.alt ? 1 - b.preis / b.alt : 0) - (a.alt ? 1 - a.preis / a.alt : 0)));
      html += `<div class="kette"><h3>${esc(k)} <small>· nächste Filiale ${fmtKm(f.d)}${f.strasse ? `, ${esc(f.strasse)}` : ''}</small></h3><table>`;
      for (const o of liste) {
        html += `<tr><td>${esc(o.name)}<div class="klein">gültig ${o.von > heute ? 'ab ' + datum(o.von) + ' ' : ''}bis ${datum(o.bis)}${o.hinweis ? ' · ' + esc(o.hinweis) : ''}</div></td><td class="p">${eur(o.preis)}${o.alt && o.alt > o.preis ? `<s>${eur(o.alt)}</s>` : ''}</td></tr>`;
      }
      html += `</table></div>`;
    }
  }
  html += `<h2>Supermärkte, Discounter und Drogerien in ${esc(ort.name)}</h2><ul class="m">`;
  for (const f of nah.slice(0, 40)) html += `<li><strong>${esc(f.name || f.kette)}</strong> · ${fmtKm(f.d)}${f.strasse ? ' · ' + esc(f.strasse) : ''}${f.ort ? ', ' + esc(f.ort) : ''}</li>`;
  html += `</ul>${nah.length > 40 ? `<p class="klein">und ${nah.length - 40} weitere. Alle Märkte zeigt die <a href="/?ort=${encodeURIComponent(ort.suche)}">Ortssuche auf der Startseite</a>.</p>` : ''}`;
  html += `<h2>Angebote in Orten in der Nähe</h2><ul class="orte">${nachbarn.map((o) => `<li><a href="/angebote/${o.slug}/">${esc(o.name)}</a></li>`).join('')}</ul>`;
  html += `<p class="klein">Rabatt Ratten fasst die offiziellen Wochenangebote der Händler in eigenen Worten zusammen. Regionale Preise sind für einen Referenzmarkt geprüft und können je Filiale abweichen.</p>`;
  html += fuss;
  await mkdir(path.join(ZIEL, 'angebote', ort.slug), { recursive: true });
  await writeFile(path.join(ZIEL, 'angebote', ort.slug, 'index.html'), html);
  sitemap.push(url);
  seiten++;
}

// Übersicht aller Orte
let uebersicht = kopf('Supermarkt-Angebote nach Ort in Schleswig-Holstein und Hamburg | Rabatt Ratten',
  `Wochenangebote für ${orte.length} Orte in Schleswig-Holstein und Hamburg: Lidl, Aldi, Penny, REWE, Edeka, Netto und mehr.`,
  `${BASIS}/angebote/`, brot([['Rabatt Ratten', `${BASIS}/`], ['Angebote nach Ort', `${BASIS}/angebote/`]]));
uebersicht += `<section class="hero"><h1>Angebote nach Ort</h1><p>Wähle deinen Ort und sieh alle aktuellen Angebote der Supermärkte, Discounter und Drogerien in deiner Nähe.</p><a class="btn" href="/">Zur Ortssuche</a></section>`;
const nachBuchstabe = new Map();
for (const o of orte) { const b = o.name[0].toUpperCase(); if (!nachBuchstabe.has(b)) nachBuchstabe.set(b, []); nachBuchstabe.get(b).push(o); }
for (const [b, l] of nachBuchstabe) uebersicht += `<h2>${esc(b)}</h2><ul class="orte">${l.map((o) => `<li><a href="/angebote/${o.slug}/">${esc(o.name)}</a></li>`).join('')}</ul>`;
uebersicht += fuss;
await writeFile(path.join(ZIEL, 'angebote', 'index.html'), uebersicht);

sitemap.push(`${BASIS}/impressum.html`, `${BASIS}/datenschutz.html`, `${BASIS}/nutzungsbedingungen.html`);
await writeFile(path.join(ZIEL, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${u}</loc><lastmod>${heute}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`${seiten} Ortsseiten, Übersicht und sitemap.xml (${sitemap.length} Adressen) in ${ZIEL}`);
