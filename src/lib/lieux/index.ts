import 'server-only';

import { lireProfil } from '@/lib/faits/profil';
import { lireProjets } from '@/lib/faits/projets';

import { deriverLieux, type Lieu } from './derivation';

export type { Lieu } from './derivation';

// Dérivés une fois par processus de build, comme les faits dont ils viennent.
const lieux: readonly Lieu[] = deriverLieux(lireProjets(), lireProfil().base);

export function lireLieux(): readonly Lieu[] {
  return lieux;
}
