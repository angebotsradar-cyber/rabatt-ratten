// Rabatt Ratten: lädt die Standorte aller Filialen der Ketten, für die die Seite Angebote zeigt,
// aus OpenStreetMap (Lizenz ODbL, © OpenStreetMap-Mitwirkende) über die Overpass-API.
// Seit Dezember 2026: alle Supermärkte, Discounter, Dorfläden und Drogerien in Schleswig-Holstein und Hamburg.
// Ergebnis: daten/maerkte.js (wird von index.html für die Umkreissuche geladen).
//
// Aufruf:  node skripte/maerkte.mjs            (lädt nur neu, wenn die Datei älter als 7 Tage ist)
//          node skripte/maerkte.mjs --neu      (immer neu laden)
// Test:    node skripte/maerkte.mjs --input ../maerkte-roh.txt   (Zeilen: brand;name;wikidata;straße;plz;ort;lat;lon)

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

// Ketten über ihre Wikidata-Kennung (eindeutiger als der Name). Der Name muss zum Feld "shop" der Angebote passen.
const KETTEN = {
  Q151954: 'Lidl', Q41171373: 'Aldi Nord', Q41171672: 'Aldi Süd', Q701755: 'Edeka', Q16968817: 'REWE',
  Q879858: 'Netto', Q284688: 'Penny', Q685967: 'Kaufland', Q1395108: 'famila', Q1533254: 'Marktkauf', Q57515238: 'Nahkauf', Q552652: 'Netto (Scottie)',
};
const SERVER = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
// Die Abfrage läuft in kleinen Kacheln (Rechtecken), nacheinander. Eine einzige große Abfrage
// scheitert bei den freien Overpass-Servern oft an der Zeitbegrenzung.
// Jede Region bekommt eine eigene Datei; die Seite lädt nur die Datei(en) für den gesuchten Ort.
// Aufruf für eine Region: node skripte/maerkte.mjs --gebiet hb   (Standard: sh-hh)
const GEBIETE = {
  'sh-hh': { name: 'Schleswig-Holstein und Hamburg', datei: 'maerkte.js', boxen: [{ s: 53.3, w: 7.8, n: 55.1, o: 11.4 }] },
  // Weitere Regionen hier ergänzen, z. B.:
  // hb: { name: 'Bremen und Bremerhaven', datei: 'maerkte-hb.js', boxen: [{ s: 52.95, w: 8.4, n: 53.3, o: 9.05 }, { s: 53.3, w: 8.4, n: 53.65, o: 8.75 }] },
};
const gebietId = (arg('--gebiet') || process.env.GEBIET || 'sh-hh').toLowerCase();
if (!GEBIETE[gebietId]) { console.error(`Unbekanntes Gebiet "${gebietId}". Möglich: ${Object.keys(GEBIETE).join(', ')}`); process.exit(1); }
const gebiet = GEBIETE[gebietId];
const ZIEL = path.join(ROOT, 'daten', gebiet.datei);
const KACHEL_HOEHE = 0.45, KACHEL_BREITE = 0.6;
// Alle Supermärkte und Discounter (jeder Name, auch Dorf- und Einzelmärkte), dazu die großen Drogerien
// und Dorfläden, die in OpenStreetMap oft als "convenience" eingetragen sind (Markttreff, nah & gut, Dorfladen …).
const abfrage = bb => `[out:json][timeout:120][bbox:${bb}];
(
  nwr["shop"~"^(supermarket|discount)$"];
  nwr["shop"="chemist"]["name"~"^(dm($|[ -])|rossmann|budni)",i];
  nwr["shop"="convenience"]["name"~"(markttreff|dorfladen|dorfmarkt|nah ?(&|und) ?gut|nahkauf|edeka|rewe|spar|dorfkrug-?laden|landmarkt|bauernmarkt)",i];
);
out center tags;`;
// Filialen ohne Wikidata-Kennung über den Namen zuordnen (die dänische Netto-Kette mit dem Hund hat eine eigene Kennung)
function ketteAusName(name = ''){
  const n = name.toLowerCase();
  if (n.startsWith('lidl')) return 'Lidl';
  if (n.startsWith('aldi süd') || n.startsWith('aldi sued')) return 'Aldi Süd';
  if (n.startsWith('aldi')) return 'Aldi Nord'; // ohne Zusatz meist Nord; im Süden sind fast alle mit Kennung eingetragen
  if (/^(edeka|e[ -]?center)/.test(n)) return 'Edeka';
  if (n.startsWith('rewe')) return 'REWE';
  if (n.startsWith('netto marken') || n === 'netto' || n.startsWith('netto filiale')) return 'Netto';
  if (n.startsWith('penny')) return 'Penny';
  if (n.startsWith('kaufland')) return 'Kaufland';
  if (n.startsWith('famila')) return 'famila';
  if (n.startsWith('marktkauf')) return 'Marktkauf';
  if (n.startsWith('nahkauf')) return 'Nahkauf';
  if (n.startsWith('norma')) return 'Norma';
  if (/^sky($|[ -])/.test(n)) return 'Sky';
  if (n.startsWith('combi')) return 'Combi';
  if (n.startsWith('globus')) return 'Globus';
  if (n.startsWith('denn')) return "denn's Biomarkt";
  if (/^dm($|[ -])/.test(n)) return 'dm';
  if (n.startsWith('rossmann')) return 'Rossmann';
  if (n.startsWith('budni')) return 'Budni';
  if (n.startsWith('citti')) return 'Citti';
  if (n.startsWith('markant')) return 'Markant';
  if (/^nah ?(&|und) ?gut/.test(n)) return 'nah & gut';
  if (n.includes('markttreff')) return 'Markttreff';
  if (/^(bio company|alnatura|basic)/.test(n)) return 'Biomarkt';
  return null;
}

async function kachelHolen(bb) {
  let letzter;
  for (let versuch = 1; versuch <= 4; versuch++) {
    const url = SERVER[(versuch - 1) % SERVER.length];
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'RabattRatten/1.0 (Filialliste, woechentlich)', Accept: 'application/json' },
        body: 'data=' + encodeURIComponent(abfrage(bb)),
        signal: AbortSignal.timeout(120000),
      });
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
      const d = await r.json();
      return d.elements || [];
    } catch (e) {
      letzter = e;
      await new Promise(z => setTimeout(z, 6000 * versuch));
    }
  }
  throw letzter;
}

// Eine Kachel holen; scheitert sie, wird sie in vier kleinere Teile zerlegt (bis zu zwei Stufen).
async function kachelRekursiv(bb, tiefe = 0) {
  try { return await kachelHolen(bb); }
  catch (e) {
    if (tiefe >= 2) throw e;
    const [s, w, n, o] = bb.split(',').map(Number), ms = (s + n) / 2, mw = (w + o) / 2;
    console.log(`Kachel ${bb} zu groß oder Server überlastet (${e.message}), teile sie auf.`);
    const teile = [[s, w, ms, mw], [s, mw, ms, o], [ms, w, n, mw], [ms, mw, n, o]].map(t => t.map(x => x.toFixed(4)).join(','));
    const aus = [];
    for (const t of teile) aus.push(...await kachelRekursiv(t, tiefe + 1));
    return aus;
  }
}

async function holeOSM() {
  const kacheln = [];
  // Kacheln über die Anzahl berechnen (nicht per Addition, sonst entstehen durch Rundung leere Randkacheln)
  for (const box of gebiet.boxen) {
    const zeilen = Math.ceil((box.n - box.s) / KACHEL_HOEHE - 1e-9), spalten = Math.ceil((box.o - box.w) / KACHEL_BREITE - 1e-9);
    for (let i = 0; i < zeilen; i++)
      for (let j = 0; j < spalten; j++) {
        const s = box.s + i * KACHEL_HOEHE, w = box.w + j * KACHEL_BREITE;
        kacheln.push([s, w, Math.min(s + KACHEL_HOEHE, box.n), Math.min(w + KACHEL_BREITE, box.o)].map(x => x.toFixed(3)).join(','));
      }
  }
  const alle = new Map(), fehler = [];
  for (const [i, bb] of kacheln.entries()) {
    try {
      for (const e of await kachelRekursiv(bb)) alle.set(e.type + e.id, e);
    } catch (e) { fehler.push(bb); console.error(`Kachel ${i + 1}/${kacheln.length} (${bb}) fehlgeschlagen: ${e.message}`); }
  }
  // Zweiter Durchgang für fehlgeschlagene Kacheln, nach einer Pause (Server sind oft nur kurz überlastet)
  for (let runde = 1; runde <= 2 && fehler.length; runde++) {
    console.log(`Neuer Versuch für ${fehler.length} Kachel(n) in 60 Sekunden (Runde ${runde}) …`);
    await new Promise(z => setTimeout(z, 60000));
    for (const bb of fehler.splice(0)) {
      try { for (const e of await kachelRekursiv(bb)) alle.set(e.type + e.id, e); console.log(`Kachel ${bb} jetzt geladen.`); }
      catch (e) { fehler.push(bb); console.error(`Kachel ${bb} wieder fehlgeschlagen: ${e.message}`); }
    }
  }
  console.log(`${kacheln.length - fehler.length} von ${kacheln.length} Kacheln geladen, ${alle.size} Einträge.`);
  const roh = [...alle.values()].map(e => ({
    wd: e.tags['brand:wikidata'], name: e.tags.name || '',
    strasse: [e.tags['addr:street'], e.tags['addr:housenumber']].filter(Boolean).join(' '),
    plz: e.tags['addr:postcode'] || '', ort: e.tags['addr:city'] || '', land: e.tags['addr:country'] || '',
    lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon,
  }));
  if (fehler.length) {
    // Für nicht ladbare Kacheln bleiben die Filialen aus der alten Liste, damit dort nichts verschwindet.
    if (fehler.length > kacheln.length / 2) throw new Error(`${fehler.length} von ${kacheln.length} Kacheln konnten nicht geladen werden`);
    try {
      const alt = JSON.parse((await readFile(ZIEL, 'utf8')).replace(/^[\s\S]*?= (?=\{"stand")/, '').replace(/;\s*$/, ''));
      const boxen = fehler.map(b => b.split(',').map(Number));
      let behalten = 0;
      for (const [k, strasse, plz, ort, lat, lon, name] of alt.m)
        if (boxen.some(([s, w, n, o]) => lat >= s && lat <= n && lon >= w && lon <= o)) { roh.push({ kette: alt.ketten[k], name: name || alt.ketten[k], strasse, plz, ort, lat, lon }); behalten++; }
      console.log(`::warning title=${fehler.length} Kacheln nicht geladen::Aus der alten Liste übernommen: ${behalten} Filialen. Beim nächsten Lauf wird es erneut versucht.`);
    } catch { console.log(`::warning title=${fehler.length} Kacheln nicht geladen::Dort fehlen vorerst Filialen, beim nächsten Lauf wird es erneut versucht.`); }
  }
  return roh;
}

async function leseRoh(datei) {
  const text = await readFile(path.resolve(datei), 'utf8');
  return text.split('\n').filter(Boolean).map(z => {
    const [, name, wd, strasse, plz, ort, lat, lon] = z.split(';');
    return { wd, name, strasse, plz, ort, lat: +lat, lon: +lon };
  });
}

async function main() {
  if (!arg('--input') && !args.includes('--neu')) {
    try {
      // Datum aus der Datei lesen (das Dateidatum ist nach einem git checkout immer "heute")
      const stand = (await readFile(ZIEL, 'utf8')).match(/"stand":"([^"]+)"/)?.[1];
      if (stand && Date.now() - Date.parse(stand) < 7 * 864e5) { console.log('Filialliste ist aktuell (jünger als 7 Tage).'); return; }
    } catch { /* noch keine Datei */ }
  }
  let roh;
  try { roh = arg('--input') ? await leseRoh(arg('--input')) : await holeOSM(); }
  catch (e) { console.log('::warning title=Filialliste nicht aktualisiert::' + e.message + ' – die alte Liste bleibt.'); return; }

  // Von Hand ergänzte Filialen (fehlen in OpenStreetMap oder sind dort unvollständig): daten/eigene-maerkte.json
  try {
    const extra = JSON.parse(await readFile(path.join(ROOT, 'daten', 'eigene-maerkte.json'), 'utf8'));
    const imGebiet = e => gebiet.boxen.some(b => e.lat >= b.s && e.lat <= b.n && e.lon >= b.w && e.lon <= b.o);
    roh.push(...extra.filter(imGebiet).map(e => ({ ...e, name: e.name || e.kette })));
  } catch (e) { if (e.code !== 'ENOENT') console.log('::warning title=eigene-maerkte.json fehlerhaft::' + e.message); }
  const WEITERE = 'Weitere Märkte';
  const ketten = [...new Set([...Object.values(KETTEN), 'Norma', 'Sky', 'Combi', 'Globus', "denn's Biomarkt", 'dm', 'Rossmann', 'Budni', 'Citti', 'Markant', 'nah & gut', 'Markttreff', 'Biomarkt', WEITERE])];
  // Nur Deutschland: Märkte in Dänemark (4-stellige PLZ, Land DK oder nördlich der Grenze ohne PLZ) fallen weg
  const daenemark = m => m.land === 'DK' || /^\d{4}$/.test(m.plz || '') || (!m.plz && m.lat > 54.84 && m.lon > 8.6);
  // Einträge mit Adresse zuerst, damit bei doppelt eingetragenen Filialen die bessere Variante bleibt
  roh.sort((a, b) => (b.strasse ? 1 : 0) - (a.strasse ? 1 : 0));
  const liste = [], doppelt = new Set();
  for (const m of roh) {
    if (!(m.lat && m.lon) || daenemark(m) || /versicherung|immobilien|tankstelle/i.test(m.name || '')) continue;
    const kette = m.kette || KETTEN[m.wd] || ketteAusName(m.name) || WEITERE;
    const lat = Math.round(m.lat * 1e4) / 1e4, lon = Math.round(m.lon * 1e4) / 1e4;
    const key = kette + '|' + lat.toFixed(3) + '|' + lon.toFixed(3);
    if (doppelt.has(key)) continue; // gleiche Filiale doppelt eingetragen (Punkt und Gebäude)
    doppelt.add(key);
    const zeile = [ketten.indexOf(kette), m.strasse || '', m.plz || '', m.ort || '', lat, lon];
    if (kette === WEITERE || kette === 'Biomarkt') zeile.push((m.name || 'Supermarkt').slice(0, 60));
    liste.push(zeile);
  }
  const daten = { stand: new Date().toISOString(), quelle: '© OpenStreetMap-Mitwirkende, ODbL', ketten, m: liste };
  const kopf = '// Automatisch erzeugt von skripte/maerkte.mjs (' + gebiet.name + '). Filialstandorte: © OpenStreetMap-Mitwirkende (ODbL).\n';
  // Die Hauptdatei (Schleswig-Holstein und Hamburg) lädt die Seite immer, weitere Regionen nur bei Bedarf
  const zuweisung = gebiet.datei === 'maerkte.js' ? 'window.MAERKTE = ' : `(window.MAERKTE_REGION = window.MAERKTE_REGION || {})[${JSON.stringify(gebietId)}] = `;
  await writeFile(ZIEL, kopf + zuweisung + JSON.stringify(daten) + ';\n');
  await schreibeRegionen();
  console.log(`Fertig: ${liste.length} Filialen gespeichert.`);
}

// Liste aller Regionen für die Seite (welche Datei deckt welches Gebiet ab)
async function schreibeRegionen() {
  const liste = Object.entries(GEBIETE).filter(([, g]) => g.datei !== 'maerkte.js').map(([id, g]) => ({ id, name: g.name, datei: g.datei, boxen: g.boxen }));
  await writeFile(path.join(ROOT, 'daten', 'regionen.js'), '// Automatisch erzeugt von skripte/maerkte.mjs: weitere Regionen mit eigener Märkte-Datei.\nwindow.REGIONEN = ' + JSON.stringify(liste) + ';\n');
}

main().catch(e => { console.error(e); process.exit(1); });
