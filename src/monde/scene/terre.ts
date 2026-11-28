// Globe de la Terre (décision de Russel du 28 novembre 2026) : des points sur les terres émergées, les
// lieux où Russel a travaillé et les arcs qui les relient à Douala. Fonctions pures, testées.
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';

const RADIANS = Math.PI / 180;

// Latitude et longitude en degrés vers un point de la sphère : y vers le nord, la longitude 0 face à +z,
// la longitude 90 vers +x.
export function versSphere(latitude: number, longitude: number, rayon: number): Vector3 {
  const phi = latitude * RADIANS;
  const lambda = longitude * RADIANS;
  return new Vector3(
    rayon * Math.cos(phi) * Math.sin(lambda),
    rayon * Math.sin(phi),
    rayon * Math.cos(phi) * Math.cos(lambda),
  );
}

// Points répartis régulièrement sur la sphère (spirale de Fibonacci), gardés seulement sur les terres :
// `estTerre` lit le masque équirectangulaire.
export function pointsDesTerres(
  nombre: number,
  rayon: number,
  estTerre: (latitude: number, longitude: number) => boolean,
): Float32Array {
  const garde: number[] = [];
  const angleOr = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nombre; i++) {
    const y = 1 - (2 * (i + 0.5)) / nombre;
    const theta = angleOr * i;
    const latitude = Math.asin(y) / RADIANS;
    const longitude = ((((theta / RADIANS) % 360) + 540) % 360) - 180;
    if (!estTerre(latitude, longitude)) continue;
    const p = versSphere(latitude, longitude, rayon);
    garde.push(p.x, p.y, p.z);
  }
  return new Float32Array(garde);
}

export function geometriePoints(positions: Float32Array): BufferGeometry {
  const geometrie = new BufferGeometry();
  geometrie.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometrie;
}

// Arc de grand cercle entre deux lieux, soulevé au-dessus de la surface en son milieu, comme une route
// aérienne : plus les lieux sont loin, plus l'arc monte.
export function arc(
  depart: { latitude: number; longitude: number },
  arrivee: { latitude: number; longitude: number },
  rayon: number,
): TubeGeometry {
  const a = versSphere(depart.latitude, depart.longitude, 1);
  const b = versSphere(arrivee.latitude, arrivee.longitude, 1);
  const angle = a.angleTo(b);
  const points = Array.from({ length: 33 }, (_, k) => {
    const t = k / 32;
    // Interpolation sphérique, puis élévation en sinus.
    const p = a
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / Math.sin(angle))
      .add(b.clone().multiplyScalar(Math.sin(t * angle) / Math.sin(angle)));
    return p.multiplyScalar(rayon * (1 + 0.04 + Math.sin(Math.PI * t) * angle * 0.22));
  });
  return new TubeGeometry(new CatmullRomCurve3(points), 64, rayon * 0.008, 6, false);
}
