// Lieux du globe de l'accueil (décision de Russel du 28 novembre 2026 : « la visualisation de la Terre
// avec les différents endroits où j'ai travaillé, les sites utilisés en France »). Tout vient des faits
// validés : la ville et le pays des organisations, et l'équipe de Batobaye Market, dont deux développeurs
// sont basés en Inde. Aucun lieu n'est ajouté à la main. Module pur : testé sans le serveur.
export type ProjetLieu = {
  nom: string;
  slug: string;
  organisation: { ville: string | null; pays: string };
  equipe: { note: string | null } | null;
};

export type Lieu = {
  id: string;
  nom: string;
  latitude: number;
  longitude: number;
  // Douala est la base : les arcs en partent.
  base: boolean;
  projets: { nom: string; slug: string }[];
  note: string | null;
};

// Coordonnées : la base de Russel (Douala) pour son pays ; ailleurs, le centre du pays, car les faits ne
// donnent pas la ville (« Agence française ; ville à préciser »).
const COORDONNEES: Record<string, { latitude: number; longitude: number }> = {
  Douala: { latitude: 4.05, longitude: 9.77 },
  France: { latitude: 46.6, longitude: 2.4 },
  Inde: { latitude: 22.0, longitude: 79.0 },
};

// Un point par pays : celui de la base est placé sur sa ville et porte l'anneau ; les arcs en partent.
export function deriverLieux(projets: readonly ProjetLieu[], base: { ville: string; pays: string }): Lieu[] {
  const lieux = new Map<string, Lieu>();
  const lieu = (pays: string) => {
    const estBase = pays === base.pays;
    const coordonnees = COORDONNEES[estBase ? base.ville : pays];
    if (!coordonnees) throw new Error(`Lieu sans coordonnées : ${pays}`);
    if (!lieux.has(pays)) {
      lieux.set(pays, {
        id: pays.toLowerCase(),
        nom: pays,
        ...coordonnees,
        base: estBase,
        projets: [],
        note: null,
      });
    }
    return lieux.get(pays)!;
  };
  lieu(base.pays);
  for (const projet of projets) {
    lieu(projet.organisation.pays).projets.push({ nom: projet.nom, slug: projet.slug });
  }
  // Collaborations à distance : un pays cité par l'équipe d'un projet (« 2 développeurs basés en Inde »).
  for (const projet of projets) {
    const equipe = /(\d+) développeurs basés en (\S+)/.exec(projet.equipe?.note ?? '');
    if (!equipe) continue;
    const [, nombre, pays] = equipe;
    lieu(pays!).note = `${nombre} développeurs de l’équipe ${projet.nom}`;
  }
  return [...lieux.values()];
}
