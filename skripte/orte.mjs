// Rabatt Ratten: baut die Ortsliste für die Ortssuche (Postleitzahlen und Ortsnamen mit Koordinaten)
// aus der freien Postleitzahl-Datei von GeoNames (Lizenz CC BY 4.0, https://www.geonames.org).
// Aufruf (macht die Automatik einmal im Monat):  node skripte/orte.mjs /pfad/zu/DE.txt
// DE.txt stammt aus https://download.geonames.org/export/zip/DE.zip
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const datei = process.argv[2];
if (!datei) { console.error('Bitte den Pfad zu DE.txt angeben.'); process.exit(1); }

const zeilen = (await readFile(datei, 'utf8')).split('\n').filter(Boolean);
const orte = [], doppelt = new Set();
for (const z of zeilen) {
  const t = z.split('\t');
  const plz = t[1], name = t[2], lat = +t[9], lon = +t[10];
  if (!/^\d{5}$/.test(plz) || !name || !lat || !lon) continue;
  const key = plz + '|' + name;
  if (doppelt.has(key)) continue;
  doppelt.add(key);
  orte.push([plz, name, Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4]);
}
if (orte.length < 5000) { console.log('::warning title=Ortsliste::Nur ' + orte.length + ' Orte gelesen, alte Liste bleibt.'); process.exit(0); }
await writeFile(path.join(ROOT, 'daten', 'orte.js'),
  '// Automatisch erzeugt von skripte/orte.mjs. Quelle: GeoNames (www.geonames.org), Lizenz CC BY 4.0.\n' +
  'window.ORTE = ' + JSON.stringify({ stand: new Date().toISOString(), quelle: 'GeoNames, CC BY 4.0', o: orte }) + ';\n');
console.log(`Fertig: ${orte.length} Orte gespeichert.`);
