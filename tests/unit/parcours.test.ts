// Jour, nuit, aube de l'accueil (décision de Russel du 27 novembre 2026).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ASTEROIDE,
  FUJI,
  ILES,
  nuitDuChemin,
  PIERRES_DESCENTE,
  poses,
  TERRE,
} from '../../src/monde/parcours.ts';
import { versSphere } from '../../src/monde/scene/terre.ts';

const SECTIONS = poses(false).length;

test('la nuit couvre l’ouverture, les six îles et l’astéroïde', () => {
  for (let position = 0; position <= SECTIONS - 2; position += 0.25) {
    assert.equal(nuitDuChemin(position, SECTIONS), 1, `position ${position}`);
  }
});

test('l’aube se lève pendant le trajet vers le final, sans retour en arrière', () => {
  let precedente = 1;
  for (let position = SECTIONS - 2; position <= SECTIONS - 1; position += 0.05) {
    const nuit = nuitDuChemin(position, SECTIONS);
    assert.ok(nuit <= precedente + 1e-12, `position ${position}`);
    precedente = nuit;
  }
  assert.equal(nuitDuChemin(SECTIONS - 1, SECTIONS), 0);
  assert.equal(nuitDuChemin(SECTIONS + 3, SECTIONS), 0);
});

test('les pierres de la descente bordent le chemin de la caméra sans jamais le couper', () => {
  for (const portrait of [false, true]) {
    const [ciel, descente, ile] = poses(portrait);
    const segments = [
      [ciel!.position, descente!.position],
      [descente!.position, ile!.position],
    ] as const;
    for (const { position, rayon } of PIERRES_DESCENTE) {
      const distance = Math.min(
        ...segments.map(([a, b]) => {
          const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          const ap = [position[0] - a[0], position[1] - a[1], position[2] - a[2]];
          const t = Math.min(
            Math.max(
              (ab[0]! * ap[0]! + ab[1]! * ap[1]! + ab[2]! * ap[2]!) /
                (ab[0]! ** 2 + ab[1]! ** 2 + ab[2]! ** 2),
              0,
            ),
            1,
          );
          return Math.hypot(ap[0]! - ab[0]! * t, ap[1]! - ab[1]! * t, ap[2]! - ab[2]! * t);
        }),
      );
      assert.ok(
        distance > rayon + 8,
        `pierre à ${distance.toFixed(1)} du chemin pour un rayon de ${rayon.toFixed(1)}`,
      );
    }
  }
});

test('la Terre flotte dans le ciel libre : hors du Fuji, loin de l’astéroïde et des îles', () => {
  const [x, y, z] = TERRE.centre;
  const [fx, fy, fz] = FUJI.position;
  // Cône du Fuji : son rayon décroît de la base au sommet.
  const rayonFuji = FUJI.rayon * Math.max(1 - (y - fy) / FUJI.hauteur, 0);
  assert.ok(Math.hypot(x - fx, z - fz) > rayonFuji + TERRE.rayon + 20);
  const [ax, ay, az] = ASTEROIDE.repos;
  assert.ok(Math.hypot(x - ax, y - ay, z - az) > ASTEROIDE.rayon + TERRE.rayon + 40);
  for (const { centre } of ILES) {
    assert.ok(Math.hypot(x - centre[0], y - centre[1], z - centre[2]) > TERRE.rayon + 60);
  }
});

test('versSphere : l’équateur au méridien zéro face à +z, le pôle Nord en haut', () => {
  const zero = versSphere(0, 0, 10);
  assert.ok(Math.abs(zero.x) < 1e-9 && Math.abs(zero.y) < 1e-9 && Math.abs(zero.z - 10) < 1e-9);
  const nord = versSphere(90, 42, 10);
  assert.ok(Math.abs(nord.y - 10) < 1e-9);
  const est = versSphere(0, 90, 10);
  assert.ok(Math.abs(est.x - 10) < 1e-9);
});
