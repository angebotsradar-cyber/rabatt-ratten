// Rabatt Ratten: holt aktuelle Aktionspreise aus Deutschland von Open Prices
// (offene Datenbank von Open Food Facts, Lizenz ODbL) und verbindet sie mit
// den selbst eingetragenen Angeboten aus daten/eigene-angebote.json.
// Ergebnis: daten/angebote.js (wird von index.html geladen) und daten/angebote.json.
//
// Aufruf:  node skripte/aktualisieren.mjs
// Test ohne Internet:  node skripte/aktualisieren.mjs --input beispiel.json --heute 2026-12-07
// Läuft ohne Zusatzpakete mit Node 18 oder neuer.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// ---------- Einstellungen ----------
const EINSTELLUNGEN = {
  // Open Prices liefert nur einzelne, von Käufern gemeldete Preise aus bestimmten Filialen.
  // Ausgeschaltet: Die Seite zeigt nur bundesweite Angebote aus daten/eigene-angebote.json.
  // Zum Einschalten auf true setzen (oder Umgebungsvariable OPENPRICES=an).
  openPrices: process.env.OPENPRICES === 'an' || false,
  land: 'DE',              // nur Preise aus Deutschland
  tageZurueck: 21,         // so alte Meldungen werden abgefragt
  anzeigeTage: 14,         // so lange bleibt eine Meldung "gesehen am …" sichtbar
  maxSeiten: 10,           // höchstens 10 × 100 Preise pro Lauf
  api: process.env.OPENPRICES_API || 'https://prices.openfoodfacts.org/api/v1/prices',
  // Open Food Facts bittet um einen erkennbaren Programmnamen. Gern eigene Kontaktadresse ergänzen.
  userAgent: 'RabattRatten/1.0 (Angebotsfinder-Website)',
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

const heute = arg('--heute') ? new Date(arg('--heute') + 'T12:00:00Z') : new Date();
const isoTag = d => d.toISOString().slice(0, 10);
const plusTage = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return isoTag(d); };
const HEUTE = isoTag(heute);

// ---------- Kategorien (Open-Food-Facts-Kategorien → Website-Kategorien) ----------
const KAT_REGELN = [
  ['tk',        /frozen|tiefk|surgel/],
  ['getraenke', /beverage|drinks|waters|juices|sodas|beers|wines|spirits|getr|saft|nectar|lemonade|alcoholic/],
  ['vorrat',    /meals|soups|sauces|instant-pasta/],
  ['fleisch',   /meat|poultr|sausage|salami|ham|fish|seafood|fleisch|wurst|schinken/],
  ['kuehl',     /dair|cheese|milk|yogurt|yoghurt|butter|cream|eggs|quark|käse|kase|joghurt|desserts/],
  ['obst',      /fresh-vegetable|fresh-fruit|fresh-garlic|^en:fruits$|^en:vegetables$|salads$|potatoes|tomatoes|apples|bananas/],
  ['brot',      /bread|brot|viennoiser|rolls|toast|baguette/],
  ['snacks',    /snack|chocolate|candies|candy|confectioner|biscuit|cookie|crisps|chips|gummi|sweets|pastr|cakes/],
  ['drogerie',  /cosmetic|hygiene|shampoo|toothpaste|soap|deodorant/],
  ['haushalt',  /cleaning|detergent|household|dishwash/],
];
function kategorie(tags = [], name = '') {
  const t = tags.map(x => String(x).toLowerCase());
  for (const [kat, re] of KAT_REGELN) if (t.some(x => re.test(x))) return kat;
  const n = name.toLowerCase();
  if (/kaffee|tee|cola|wasser|saft|bier|wein|limo/.test(n)) return 'getraenke';
  if (/käse|milch|joghurt|butter|quark|sahne|eier|creme|schmand/.test(n)) return 'kuehl';
  if (/wurst|salami|schinken|hähnchen|fleisch|lachs|fisch/.test(n)) return 'fleisch';
  if (/schoko|keks|chips|gummi|riegel|bonbon/.test(n)) return 'snacks';
  return 'vorrat';
}
// Kaffee und Tee als "Vorrat & Frühstück" führen (wie in den Prospekten üblich)
const KAFFEE = /coffee|kaffee|tea-bags|teas$/;

// ---------- Händlernamen vereinheitlichen ----------
function haendler(loc) {
  // Ohne Markenname und ohne Ort ist es meist eine Region (z. B. "Bayern"), kein Markt
  if (!loc || (!loc.osm_brand && !loc.osm_address_city)) return null;
  if (loc.osm_tag_key && loc.osm_tag_key !== 'shop') return null;
  const roh = (loc?.osm_brand || loc?.osm_name || '').trim();
  const n = roh.toLowerCase();
  const map = [
    [/^netto/, 'Netto'], [/^rewe/, 'Rewe'], [/^edeka|^e center|^e-center/, 'Edeka'], [/^lidl/, 'Lidl'],
    [/^aldi s/, 'Aldi Süd'], [/^aldi n/, 'Aldi Nord'], [/^aldi/, 'Aldi'], [/^kaufland/, 'Kaufland'],
    [/^penny/, 'Penny'], [/^norma/, 'Norma'], [/^globus/, 'Globus'], [/^dm\b|^dm-drogerie/, 'dm'],
    [/^rossmann/, 'Rossmann'], [/^denn/, 'denns BioMarkt'], [/^alnatura/, 'Alnatura'], [/^marktkauf/, 'Marktkauf'],
  ];
  for (const [re, name] of map) if (re.test(n)) return name;
  return roh || null;
}

// ---------- Menge ----------
function menge(p) {
  const q = Number(p?.product_quantity), u = String(p?.product_quantity_unit || '').toLowerCase();
  if (!(q > 0)) return { menge: null, einheit: null };
  if (u === 'g') return { menge: +(q / 1000).toFixed(4), einheit: 'kg' };
  if (u === 'kg') return { menge: q, einheit: 'kg' };
  if (u === 'ml') return { menge: +(q / 1000).toFixed(4), einheit: 'l' };
  if (u === 'cl') return { menge: +(q / 100).toFixed(4), einheit: 'l' };
  if (u === 'l') return { menge: q, einheit: 'l' };
  return { menge: null, einheit: null };
}

// ---------- Open Prices abrufen ----------
async function holeOpenPrices() {
  const datei = arg('--input');
  if (datei) {
    const d = JSON.parse(await readFile(path.resolve(datei), 'utf8'));
    return d.items || d;
  }
  const ab = plusTage(HEUTE, -EINSTELLUNGEN.tageZurueck);
  const alle = [];
  for (let seite = 1; seite <= EINSTELLUNGEN.maxSeiten; seite++) {
    const url = `${EINSTELLUNGEN.api}?price_is_discounted=true&location__osm_address_country_code=${EINSTELLUNGEN.land}` +
      `&date__gte=${ab}&order_by=-date&size=100&page=${seite}`;
    let antwort;
    for (let versuch = 1; versuch <= 3; versuch++) {
      antwort = await fetch(url, { headers: { 'User-Agent': EINSTELLUNGEN.userAgent, Accept: 'application/json' } });
      if (antwort.status !== 429 && antwort.status < 500) break;
      await new Promise(r => setTimeout(r, 5000 * versuch));
    }
    if (!antwort.ok) throw new Error(`Open Prices antwortet mit HTTP ${antwort.status} (${url})`);
    const daten = await antwort.json();
    alle.push(...(daten.items || []));
    if (!daten.pages || seite >= daten.pages) break;
    await new Promise(r => setTimeout(r, 1500)); // Server schonen
  }
  return alle;
}

function umwandeln(item) {
  const p = item.product || {};
  const name = (p.product_name || item.product_name || '').trim();
  const preis = Number(item.price), alt = item.price_without_discount == null ? null : Number(item.price_without_discount);
  if (!name || !(preis > 0) || !item.date) return null;
  if (item.currency && item.currency !== 'EUR') return null;
  if (alt != null && !(alt > preis)) return null;
  const tags = p.categories_tags || [];
  let kat = kategorie(tags, name);
  if (tags.some(t => KAFFEE.test(String(t).toLowerCase())) && kat === 'getraenke') kat = 'vorrat';
  const marke = (p.brands || '').split(',')[0].trim() || null;
  const anzeigeName = marke && !name.toLowerCase().includes(marke.toLowerCase()) ? `${marke} ${name}` : name;
  const shop = haendler(item.location);
  if (!shop) return null;
  const m = menge(p);
  return {
    id: 'op-' + item.id,
    name: anzeigeName + (p.quantity && !/\d/.test(name.slice(-6)) ? `, ${String(p.quantity).replace(/\s+/g, ' ')}` : ''),
    kat, shop,
    ort: item.location?.osm_address_city || null,
    preis, alt,
    menge: m.menge, einheit: m.einheit,
    von: item.date, bis: plusTage(item.date, EINSTELLUNGEN.anzeigeTage - 1),
    gesehen: true,
    bild: p.image_url || null,
    ean: p.code || item.product_code || null,
    quelle: 'openprices',
    link: `https://prices.openfoodfacts.org/prices/${item.id}`,
  };
}

// ---------- Eigene Angebote prüfen ----------
const KATS = ['getraenke', 'obst', 'fleisch', 'kuehl', 'brot', 'vorrat', 'snacks', 'tk', 'drogerie', 'haushalt'];
function pruefeEigenes(o, i) {
  const fehler = [];
  if (!o || typeof o !== 'object') return { fehler: [`Eintrag ${i + 1} ist kein Objekt`] };
  if (!o.name) fehler.push('name fehlt');
  if (!o.shop) fehler.push('shop fehlt');
  if (!(Number(o.preis) > 0)) fehler.push('preis fehlt oder ungültig');
  if (o.alt != null && o.alt !== '' && !(Number(o.alt) > Number(o.preis))) fehler.push('alt muss größer als preis sein');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.von || '')) fehler.push('von fehlt (JJJJ-MM-TT)');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.bis || '')) fehler.push('bis fehlt (JJJJ-MM-TT)');
  if (o.von && o.bis && o.bis < o.von) fehler.push('bis liegt vor von');
  if (o.bild && !/^https:\/\//.test(o.bild)) fehler.push('bild muss mit https:// beginnen');
  if (fehler.length) return { fehler: fehler.map(f => `Eintrag ${i + 1} (${o.name || '?'}): ${f}`) };
  return {
    angebot: {
      id: o.id || 'e-' + i, name: String(o.name).trim(), kat: KATS.includes(o.kat) ? o.kat : 'vorrat',
      shop: String(o.shop).trim(), ort: o.ort || null, preis: Number(o.preis),
      alt: o.alt == null || o.alt === '' ? null : Number(o.alt),
      menge: o.menge ? Number(o.menge) : null, einheit: o.einheit || null,
      von: o.von, bis: o.bis, gesehen: false, bild: o.bild || null, ean: o.ean || null,
      hinweis: o.hinweis || null, quelle: 'eigene', link: o.link || null,
    },
  };
}

async function main() {
  // 1. Open Prices
  let roh = [], fehlerOP = null;
  if (EINSTELLUNGEN.openPrices || arg('--input')) {
    try { roh = await holeOpenPrices(); } catch (e) { fehlerOP = e.message; }
  }
  const op = roh.map(umwandeln).filter(Boolean);
  // Doppelte (gleiches Produkt, gleicher Markt, gleicher Ort, gleicher Preis) zusammenfassen: neueste Meldung behalten
  const gesehen = new Map();
  for (const o of op.sort((a, b) => b.von.localeCompare(a.von))) {
    const key = [o.ean || o.name, o.shop, o.ort, o.preis].join('|');
    if (!gesehen.has(key)) gesehen.set(key, o);
  }
  const opListe = [...gesehen.values()];

  // 2. Eigene Angebote
  let eigene = [], fehlerEigen = [];
  try {
    const text = await readFile(path.join(ROOT, 'daten', 'eigene-angebote.json'), 'utf8');
    const liste = JSON.parse(text);
    (Array.isArray(liste) ? liste : liste.angebote || []).forEach((o, i) => {
      const r = pruefeEigenes(o, i);
      if (r.fehler) fehlerEigen.push(...r.fehler); else eigene.push(r.angebot);
    });
  } catch (e) {
    if (e.code !== 'ENOENT') fehlerEigen.push('daten/eigene-angebote.json ist kein gültiges JSON: ' + e.message);
  }

  // 3. Abgelaufene entfernen (älter als 30 Tage)
  const grenze = plusTage(HEUTE, -30);
  const angebote = [...eigene, ...opListe].filter(o => o.bis >= grenze);

  // Wenn Open Prices nicht erreichbar war: alte Daten behalten statt die Seite zu leeren
  if (fehlerOP && !arg('--input')) {
    console.error('Achtung: ' + fehlerOP);
    try {
      const alt = JSON.parse(await readFile(path.join(ROOT, 'daten', 'angebote.json'), 'utf8'));
      const altOP = (alt.angebote || []).filter(o => o.quelle === 'openprices' && o.bis >= grenze);
      angebote.push(...altOP);
      console.error(`Es werden ${altOP.length} Open-Prices-Angebote vom letzten Lauf weiterverwendet.`);
    } catch { /* keine alten Daten vorhanden */ }
  }

  const ergebnis = {
    stand: new Date().toISOString(),
    heute: HEUTE,
    quellen: {
      openprices: { name: 'Open Prices (Open Food Facts)', url: 'https://prices.openfoodfacts.org', lizenz: 'ODbL', lizenzUrl: 'https://opendatacommons.org/licenses/odbl/1-0/' },
      bilder: { name: 'Open Food Facts', url: 'https://world.openfoodfacts.org', lizenz: 'CC BY-SA 3.0', lizenzUrl: 'https://creativecommons.org/licenses/by-sa/3.0/deed.de' },
    },
    angebote,
  };
  await writeFile(path.join(ROOT, 'daten', 'angebote.json'), JSON.stringify(ergebnis, null, 1) + '\n');
  await writeFile(path.join(ROOT, 'daten', 'angebote.js'),
    '// Automatisch erzeugt von skripte/aktualisieren.mjs – nicht von Hand bearbeiten.\n' +
    '// Eigene Angebote gehören in daten/eigene-angebote.json.\n' +
    'window.ANGEBOTE = ' + JSON.stringify(ergebnis) + ';\n');

  console.log(`Fertig: ${opListe.length} Angebote von Open Prices, ${eigene.length} eigene Angebote.`);
  if (fehlerEigen.length) {
    // Als Warnung melden (erscheint bei GitHub gelb), die Seite wird trotzdem aktualisiert
    for (const f of fehlerEigen) console.log('::warning title=Eigenes Angebot übersprungen::' + f);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
