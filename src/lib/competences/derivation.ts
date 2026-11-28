import type { Plateforme, Slug } from '../faits/catalogue.ts';

// Compétences dérivées des faits validés par Russel (contrat, section 5 ; plan validé, sections 7.7 et
// 7.16 : « chaque compétence affichée pointe vers au moins un projet validé »). Aucune compétence n'est
// déclarée ici : la table ne fait que reconnaître, dans la stack, les plateformes et le périmètre personnel
// de chaque projet, les technologies que Russel a réellement mises en production. Une compétence sans
// projet n'existe pas ; une technologie validée qu'aucune entrée ne reconnaît fait échouer le test.
// Module pur, sans dépendance : relu par les pages et par les tests.
export type IdDomaine = 'interfaces' | 'serveurs' | 'integrations' | 'exploitation';

export type Domaine = { id: IdDomaine; nom: string; portee: string };

// Quatre domaines prouvés au plus (plan validé, section 7.7, point 7), nommés par ce qu'ils livrent.
export const DOMAINES: readonly Domaine[] = [
  { id: 'interfaces', nom: 'Interfaces', portee: 'Web, mobile et PWA' },
  { id: 'serveurs', nom: 'Serveurs et données', portee: 'API, administration et bases' },
  { id: 'integrations', nom: 'Paiements et intégrations', portee: 'Mobile Money, messagerie et IA' },
  { id: 'exploitation', nom: 'Déploiement et exploitation', portee: 'Serveurs, CDN et stores' },
];

// Ce que la dérivation lit d'un projet : la partie publique et validée des faits.
export type ProjetSource = {
  slug: Slug;
  nom: string;
  technologies: readonly string[];
  perimetre: readonly string[];
  plateformes: readonly Plateforme[];
};

type Definition = {
  nom: string;
  domaine: IdDomaine;
  // Motif reconnu dans la stack ; `perimetre` étend la recherche au périmètre personnel.
  motif?: RegExp;
  perimetre?: RegExp;
  // Plateformes publiées qui prouvent la compétence à elles seules.
  plateformes?: readonly Plateforme[];
};

const DEFINITIONS: readonly Definition[] = [
  { nom: 'Next.js', domaine: 'interfaces', motif: /next\.js/i },
  { nom: 'React.js', domaine: 'interfaces', motif: /react\.js/i },
  { nom: 'React Native', domaine: 'interfaces', motif: /react native/i },
  { nom: 'TypeScript', domaine: 'interfaces', motif: /typescript/i },
  { nom: 'Tailwind CSS', domaine: 'interfaces', motif: /tailwind/i },
  { nom: 'Bootstrap', domaine: 'interfaces', motif: /bootstrap/i },
  { nom: 'jQuery', domaine: 'interfaces', motif: /jquery/i },
  { nom: 'Swiper.js', domaine: 'interfaces', motif: /swiper/i },
  { nom: 'PWA et service worker', domaine: 'interfaces', motif: /service worker/i, plateformes: ['pwa'] },
  { nom: 'Sites multilingues', domaine: 'interfaces', perimetre: /traduction/i },
  { nom: 'Laravel', domaine: 'serveurs', motif: /laravel/i },
  { nom: 'PHP', domaine: 'serveurs', motif: /\bphp\b/i },
  { nom: 'Sanctum', domaine: 'serveurs', motif: /sanctum/i },
  { nom: 'Bases SQL (MySQL, MariaDB)', domaine: 'serveurs', motif: /mysql|mariadb|\bsql\b|\bpdo\b/i },
  {
    nom: 'Mobile Money (MTN, Orange)',
    domaine: 'integrations',
    motif: /mobile money|orange money|paiement orange|elgiopay/i,
  },
  { nom: 'Commande via WhatsApp', domaine: 'integrations', motif: /whatsapp/i },
  { nom: 'Notifications push Firebase', domaine: 'integrations', motif: /firebase/i },
  { nom: 'API Anthropic', domaine: 'integrations', motif: /anthropic/i },
  { nom: 'VPS DigitalOcean', domaine: 'exploitation', motif: /digitalocean/i },
  { nom: 'Hostinger', domaine: 'exploitation', motif: /hostinger/i },
  { nom: 'Cloudflare Workers', domaine: 'exploitation', motif: /cloudflare/i },
  { nom: 'Vercel', domaine: 'exploitation', motif: /vercel/i },
  { nom: 'alwaysdata', domaine: 'exploitation', motif: /alwaysdata/i },
  {
    nom: 'Publication Google Play et App Store',
    domaine: 'exploitation',
    perimetre: /google play|app store/i,
    plateformes: ['android', 'ios'],
  },
  { nom: 'En-têtes de sécurité et HSTS', domaine: 'exploitation', perimetre: /hsts/i },
];

// Technologies présentes dans la stack d'un projet mais qui ne sont pas des compétences de Russel : la
// vitrine ZIRIS crédite l'intégration Groq à Amadou Mendouga (faits, `team` et `rights`). Elles restent
// dans la fiche du projet et ne sont jamais présentées comme siennes.
export const HORS_COMPETENCES: readonly RegExp[] = [/groq/i];

export type Competence = {
  nom: string;
  domaine: IdDomaine;
  projets: { slug: Slug; nom: string }[];
};

export type DomaineProuve = Domaine & { competences: Competence[] };

function prouve(definition: Definition, projet: ProjetSource): boolean {
  if (definition.motif && projet.technologies.some((t) => definition.motif!.test(t))) return true;
  if (definition.perimetre && projet.perimetre.some((p) => definition.perimetre!.test(p))) return true;
  return definition.plateformes?.some((p) => projet.plateformes.includes(p)) ?? false;
}

// Compétences par domaine, chacune avec les projets qui la prouvent, dans l'ordre des projets. Dans un
// domaine, la compétence la plus prouvée vient d'abord ; à égalité, l'ordre de la table.
export function deriverCompetences(projets: readonly ProjetSource[]): DomaineProuve[] {
  const competences = DEFINITIONS.map((definition): Competence => ({
    nom: definition.nom,
    domaine: definition.domaine,
    projets: projets.filter((projet) => prouve(definition, projet)).map(({ slug, nom }) => ({ slug, nom })),
  })).filter((competence) => competence.projets.length > 0);
  return DOMAINES.map((domaine) => ({
    ...domaine,
    competences: competences
      .filter((competence) => competence.domaine === domaine.id)
      .sort((a, b) => b.projets.length - a.projets.length),
  }));
}

// Technologies validées que la table ne reconnaît pas et qui ne sont pas écartées : la liste doit être vide.
export function technologiesOrphelines(projets: readonly ProjetSource[]): string[] {
  return projets.flatMap((projet) =>
    projet.technologies.filter(
      (technologie) =>
        !HORS_COMPETENCES.some((motif) => motif.test(technologie)) &&
        !DEFINITIONS.some((definition) => definition.motif?.test(technologie)),
    ),
  );
}
