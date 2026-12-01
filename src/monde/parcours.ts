// Géographie du monde HORIZON 237 et chemin de la caméra (décision de Russel du 24 octobre 2026 :
// l'accueil est un univers 3D dès l'entrée). Données pures, relues par la scène et par les tests.
//
// Repère : y vers le haut, la caméra avance vers -z. Une mer de nuages s'étend à y = 0 ; le Fuji se dresse
// au loin, le soleil se lève à sa droite ; six îles flottantes portent chacune l'écran réel d'un projet.
export type Vecteur = readonly [number, number, number];
export type Pose = { position: Vecteur; cible: Vecteur };

// Direction du soleil levant, vue depuis l'origine : bas sur l'horizon, à droite du Fuji.
export const SOLEIL: Vecteur = [0.42, 0.06, -1];
export const FUJI = { position: [-260, -40, -1250] as Vecteur, rayon: 560, hauteur: 380 };

// Six îles de même taille, alternées de part et d'autre du chemin, dans l'ordre chronologique des projets.
export const ILES = Array.from({ length: 6 }, (_, k) => {
  const cote = k % 2 === 0 ? -1 : 1;
  const centre: Vecteur = [cote * 26, 10 + (k % 3) * 2.5, -120 - k * 115];
  return { cote, centre };
});

// L'écran d'un projet flotte au-dessus de son île, du côté du chemin, légèrement tourné vers lui.
export const ECRAN = { largeur: 19.2, hauteur: 12, elevation: 12, rotation: 0.38 };
export const centreEcran = (k: number): Vecteur => {
  const { cote, centre } = ILES[k]!;
  return [centre[0] - cote * 7, centre[1] + ECRAN.elevation, centre[2] + 4];
};

// Astéroïde des compétences (décision de Russel du 26 novembre 2026) : il tombe du ciel quand la caméra
// arrive à sa station, à droite du chemin et devant le soleil levant, puis reste suspendu comme les îles.
// Son départ est hors du cadre, au-dessus ; la chute passe par un point intermédiaire, pour une courbe
// lisible plutôt qu'une droite. Quatre fragments, un par domaine de compétences, gravitent autour de lui.
export const ASTEROIDE = {
  rayon: 17,
  repos: [66, 40, -905] as Vecteur,
  passage: [104, 120, -1070] as Vecteur,
  depart: [150, 330, -1300] as Vecteur,
  // Durée de la chute, puis du refroidissement de la roche, en secondes.
  chute: 3.4,
  refroidissement: 2.4,
};

export const FRAGMENTS = [
  { rayon: 2.6, distance: 27, inclinaison: 0.35, vitesse: 0.22, phase: 0 },
  { rayon: 2, distance: 31, inclinaison: -0.55, vitesse: 0.17, phase: 1.7 },
  { rayon: 2.3, distance: 24, inclinaison: 0.9, vitesse: 0.27, phase: 3.1 },
  { rayon: 1.8, distance: 34, inclinaison: -0.2, vitesse: 0.14, phase: 4.6 },
] as const;

// Sections de l'accueil : l'ouverture (le jour puis la nuit qui tombe sur le ciel), la descente (du ciel
// étoilé jusqu'à la mer de nuages, décision de Russel du 28 novembre 2026 : « quelque chose de vaste et
// immersif, la descente est trop courte »), les six îles, l'astéroïde des compétences, puis le final.
export const PREMIERE_ILE = 2;
export const INDEX_COMPETENCES = PREMIERE_ILE + ILES.length;
export const INDEX_TERRE = INDEX_COMPETENCES + 1;

// La Terre (décision de Russel du 28 novembre 2026) : un globe de points suspendu dans le ciel, à droite du
// chemin, hors du cône du Fuji et de la chute de l'astéroïde. Il tourne lentement autour de la longitude
// qui montre ensemble Douala, la France et l'Inde.
export const TERRE = { centre: [150, 112, -830] as Vecteur, rayon: 34, longitudeFace: 38, inclinaison: 0.22 };

// Face au globe : il tient le tiers droit du cadre, le texte le reste ; en portrait, le tiers haut.
export function poseTerre(portrait: boolean): Pose {
  const [x, y, z] = TERRE.centre;
  return portrait
    ? { position: [x - 80, y - 30, z + 215], cible: [x, y - 46, z] }
    : { position: [x - 120, y - 16, z + 118], cible: [x - 38, y - 2, z + 4] };
}

// Face à l'astéroïde, depuis le chemin : la roche tient le tiers droit du cadre devant le soleil levant,
// le texte le reste ; en portrait, elle tient le tiers haut et le texte se tient dessous. La caméra reste
// sur l'axe du chemin pour passer à côté de l'écran de la sixième île, jamais au travers.
export function poseCompetences(portrait: boolean): Pose {
  const [x, y, z] = ASTEROIDE.repos;
  return portrait
    ? { position: [-30, 74, z + 195], cible: [x, y - 48, z] }
    : { position: [-6, 46, z + 113], cible: [x - 25, y - 1, z - 16] };
}

// Poses de la caméra, une par section de la page d'accueil : le ciel, la descente, six projets,
// compétences, final. En portrait, l'écran entier tient dans le tiers haut du cadre et le cartouche se
// tient dessous.
// Le ciel : haut au-dessus de la mer de nuages, parmi les planètes, face au Fuji et à l'horizon. La
// descente : la caméra a plongé vers les nuages et regarde les îles en contrebas, devant elle.
export const CIEL: Pose = { position: [60, 760, 900], cible: [-40, 120, -700] };
export const DESCENTE: Pose = { position: [-10, 120, 300], cible: [0, 18, -260] };

// Pierres de la descente : un champ de basalte flottant le long de la plongée, de part et d'autre du
// chemin, jamais sur lui. Elles défilent près de la caméra : c'est leur parallaxe qui donne la vitesse.
export const PIERRES_DESCENTE: { position: Vecteur; rayon: number }[] = (() => {
  let s = 2370;
  const hasard = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const [a, b, c] = [CIEL.position, DESCENTE.position, [0, 30, -60] as Vecteur];
  const point = (t: number): Vecteur => {
    const [p, q, u] = t < 0.6 ? [a, b, t / 0.6] : [b, c, (t - 0.6) / 0.4];
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
  };
  return Array.from({ length: 26 }, (_, i) => {
    const [x, y, z] = point((i + 0.5) / 26);
    const cote = i % 2 === 0 ? -1 : 1;
    const ecart = 28 + hasard() * 110;
    return {
      position: [x + cote * ecart, Math.max(y + (hasard() - 0.5) * 60, 36), z + (hasard() - 0.5) * 40],
      rayon: 2.5 + hasard() * (ecart > 80 ? 12 : 6),
    };
  });
})();

export function poses(portrait: boolean): Pose[] {
  const projets = ILES.map(({ cote }, k): Pose => {
    const [x, y, z] = centreEcran(k);
    return portrait
      ? { position: [x * 0.75, y + 1, z + 54], cible: [x, y - 11, z] }
      : { position: [cote * 3, y + 2, z + 36], cible: [x * 0.42, y, z] };
  });
  const [fx, fy, fz] = FUJI.position;
  const final: Pose = { position: [fx * 0.4, 60, fz + 520], cible: [fx, fy + FUJI.hauteur * 0.55, fz] };
  return [CIEL, DESCENTE, ...projets, poseCompetences(portrait), poseTerre(portrait), final];
}

// Progression de la caméra d'après le défilement : chaque section a un palier où la caméra reste immobile
// pendant la lecture, puis un trajet vers la section suivante, pris sur la fin de la section : un écran par
// défaut, plus pour un grand voyage (`trajet`, en écrans). Résultat : un nombre de 0 à n - 1.
export function progression(
  defilement: number,
  sections: readonly { haut: number; hauteur: number; trajet?: number }[],
  ecran: number,
) {
  for (let i = 0; i < sections.length - 1; i++) {
    const { haut, hauteur, trajet = 1 } = sections[i]!;
    const finPalier = haut + Math.max(hauteur - ecran * trajet, 0);
    const suivant = sections[i + 1]!.haut;
    if (defilement <= finPalier) return i;
    if (defilement < suivant) {
      const t = (defilement - finPalier) / Math.max(suivant - finPalier, 1);
      return i + t * t * (3 - 2 * t);
    }
  }
  return sections.length - 1;
}

// Jour, nuit, aube (décision de Russel du 27 novembre 2026) : le long du chemin de l'accueil, la nuit
// couvre l'ouverture (le jour, blanc, est du HTML qui couvre le monde), les îles et l'astéroïde ; l'aube se
// lève pendant le trajet de la dernière station vers le final. Résultat : 1 la nuit, 0 l'aube.
export function nuitDuChemin(position: number, sections: number): number {
  const x = Math.min(Math.max(position - (sections - 2), 0), 1);
  return 1 - x * x * (3 - 2 * x);
}

// Champ vertical de la caméra du monde, en degrés.
export const CHAMP = 50;

// TRACE 237 : le monogramme flotte dans le tiers haut du cadre final, entre la caméra et le Fuji, au-dessus
// du titre « Contact ». Sa place se déduit de la pose finale ; l'échelle suit l'unité du master (960 px).
// En portrait, le cadre est trois fois plus étroit : le monogramme garde 80 % de sa largeur et descend sous
// l'en-tête flottant, au lieu de déborder des deux bords et de couvrir la phrase finale.
export function placeTrace(rapport: number): { position: Vecteur; echelle: number } {
  const final = poses(false).at(-1)!;
  const [px, py, pz] = final.position;
  const [cx, cy, cz] = final.cible;
  const longueur = Math.hypot(cx - px, cy - py, cz - pz);
  const distance = 380;
  const demiHauteur = distance * Math.tan((CHAMP * Math.PI) / 360);
  const hausse = rapport < 1 ? demiHauteur * 0.6 : 135;
  return {
    position: [
      px + ((cx - px) / longueur) * distance,
      py + ((cy - py) / longueur) * distance + hausse,
      pz + ((cz - pz) / longueur) * distance,
    ],
    echelle: Math.min(0.3, (0.8 * 2 * demiHauteur * rapport) / 960),
  };
}

// Étude de cas : l'écran du projet vu de face, dans le tiers droit du cadre (dans le tiers haut en
// portrait), pour que le texte de l'étude tienne le reste. La cible glisse le long de l'écran, vers sa
// gauche : l'écran passe à droite du centre.
export function poseEtude(k: number, portrait: boolean): Pose {
  const [x, y, z] = centreEcran(k);
  const angle = -ILES[k]!.cote * ECRAN.rotation;
  const [nx, nz] = [Math.sin(angle), Math.cos(angle)];
  const [dx, dz] = [Math.cos(angle), -Math.sin(angle)];
  const recul = portrait ? 54 : 40;
  const glissement = portrait ? 0 : -15;
  return {
    position: [x + nx * recul, y + 1, z + nz * recul],
    cible: [x + dx * glissement, y - (portrait ? 11 : 0), z + dz * glissement],
  };
}

// Point de vue fixe de chaque route hors accueil : le site entier reste dans le même monde, et la caméra
// vole d'une page à l'autre. `null` : l'accueil, dont la caméra suit le défilement ; `arret` : la visite,
// qui a sa propre scène. Une étude de cas regarde l'île de son projet ; les compétences, l'astéroïde ;
// le contact, le Fuji et sa trace.
export type VueDeRoute =
  | null
  | { arret: true }
  | { pose: Pose; ecran?: number; trace?: boolean; asteroide?: boolean; terre?: boolean };

export function vueDeRoute(chemin: string, slugs: readonly string[], portrait: boolean): VueDeRoute {
  if (chemin === '/') return null;
  if (chemin.startsWith('/visite')) return { arret: true };
  const etapes = poses(portrait);
  const projet = /^\/projets\/([^/]+)/.exec(chemin);
  if (projet) {
    const k = slugs.indexOf(projet[1]!);
    if (k !== -1) return { pose: poseEtude(k, portrait), ecran: k };
  }
  if (chemin.startsWith('/projets')) {
    return { pose: { position: [90, 75, 40], cible: [-20, 0, -420] } };
  }
  if (chemin.startsWith('/competences')) return { pose: poseCompetences(portrait), asteroide: true };
  if (chemin.startsWith('/contact')) return { pose: etapes.at(-1)!, trace: true };
  // Le parcours regarde la Terre et ses lieux.
  if (chemin.startsWith('/parcours')) return { pose: poseTerre(portrait), terre: true };
  // Résumé, fabrication, mentions et pages d'erreur : le ciel calme au-dessus de la mer de nuages.
  return { pose: { position: [0, 120, 160], cible: [0, 190, -900] } };
}
