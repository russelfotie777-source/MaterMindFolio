import 'server-only';

import { lireProjets } from '@/lib/faits/projets';

import { type DomaineProuve, deriverCompetences } from './derivation';

export { DOMAINES, type Competence, type Domaine, type DomaineProuve, type IdDomaine } from './derivation';

// Dérivées une fois par processus de build, comme les faits dont elles viennent.
const domaines: readonly DomaineProuve[] = deriverCompetences(lireProjets());

export function lireCompetences(): readonly DomaineProuve[] {
  return domaines;
}

export function nombreDeCompetences(): number {
  return domaines.reduce((total, domaine) => total + domaine.competences.length, 0);
}
