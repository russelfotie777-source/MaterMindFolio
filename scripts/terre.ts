// Masque des terres émergées du globe de l'accueil (contrat, section 3.1, point 11 ; décision de Russel
// du 28 novembre 2026 : « la visualisation de la Terre avec les différents endroits où j'ai travaillé »).
// Natural Earth 110m (domaine public), rasterisé en équirectangulaire 1 024 × 512, blanc sur transparent,
// WebP sans perte. Aucun GeoJSON n'est livré au client : seulement ce masque, nommé par son empreinte.
// Après régénération, reporter le nouveau nom dans src/lib/terre.ts. `--check` vérifie le fichier commité.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import sharp from 'sharp';

const SOURCE = 'design/assets/geo/ne_110m_land.geojson';
const EMPREINTE_SOURCE = '9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9';
const DOSSIER = 'public/geo';
const [LARGEUR, HAUTEUR] = [1024, 512];

type Anneau = [number, number][];
type Geometrie =
  { type: 'Polygon'; coordinates: Anneau[] } | { type: 'MultiPolygon'; coordinates: Anneau[][] };

const empreinte = (donnees: Buffer | Uint8Array) => createHash('sha256').update(donnees).digest('hex');

const brut = readFileSync(SOURCE);
if (empreinte(brut) !== EMPREINTE_SOURCE) throw new Error(`${SOURCE} ne correspond plus au registre.`);
const { features } = JSON.parse(brut.toString('utf8')) as { features: { geometry: Geometrie }[] };

// Projection équirectangulaire : longitude −180…180 sur la largeur, latitude 90…−90 sur la hauteur.
const point = ([lon, lat]: [number, number]) =>
  `${(((lon + 180) / 360) * LARGEUR).toFixed(2)} ${(((90 - lat) / 180) * HAUTEUR).toFixed(2)}`;
const anneaux = features.flatMap(({ geometry }) =>
  geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat(),
);
const chemin = anneaux.map((anneau) => `M${anneau.map(point).join('L')}Z`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR}" height="${HAUTEUR}"><path fill="#fff" fill-rule="evenodd" d="${chemin}"/></svg>`;

const masque = await sharp(Buffer.from(svg)).webp({ lossless: true }).toBuffer();
const nom = `terre-masque-${LARGEUR}-${empreinte(masque).slice(0, 8)}.webp`;

if (process.argv.includes('--check')) {
  const present = readdirSync(DOSSIER).filter((fichier) => fichier.startsWith('terre-masque-'));
  if (present.length !== 1 || present[0] !== nom)
    throw new Error(`Masque attendu : ${nom} ; trouvé : ${present.join(', ')}`);
  console.log(`${DOSSIER}/${nom} à jour.`);
} else {
  for (const fichier of readdirSync(DOSSIER))
    if (fichier.startsWith('terre-masque-')) rmSync(`${DOSSIER}/${fichier}`);
  writeFileSync(`${DOSSIER}/${nom}`, masque);
  console.log(`${DOSSIER}/${nom} : ${masque.length} octets.`);
}
