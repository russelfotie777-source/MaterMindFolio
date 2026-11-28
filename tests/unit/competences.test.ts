// Compétences dérivées des faits validés : chacune est prouvée par un projet au moins, aucune
// technologie validée n'est perdue, et ce que la vitrine ZIRIS crédite à un tiers n'est pas repris.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  DOMAINES,
  type ProjetSource,
  deriverCompetences,
  technologiesOrphelines,
} from '../../src/lib/competences/derivation.ts';

type Fait<T> = { value: T; visibility: string };
type Faits = {
  slug: ProjetSource['slug'];
  facts: {
    name: Fait<string>;
    stack: Fait<string[]>;
    personalScope: Fait<string[]>;
    platforms: Fait<ProjetSource['plateformes']>;
  };
};

// Ordre du storyboard, celui de lireProjets() : les preuves d'une compétence suivent cet ordre.
const ORDRE = [
  'fast-shipping-logistics',
  'batobaye-market',
  'mboamarkets',
  'ziris',
  'shopitech',
  'artvibe-cameroun',
];

const projets: ProjetSource[] = readdirSync('content/facts')
  .filter((fichier) => fichier.endsWith('.facts.json') && !/^(profile|references-)/.test(fichier))
  .map((fichier) => JSON.parse(readFileSync(`content/facts/${fichier}`, 'utf8')) as Faits)
  .map(({ slug, facts }) => ({
    slug,
    nom: facts.name.value,
    technologies: facts.stack.value,
    perimetre: facts.personalScope.value,
    plateformes: facts.platforms.value,
  }))
  .sort((a, b) => ORDRE.indexOf(a.slug) - ORDRE.indexOf(b.slug));

test('six projets lus, et seulement des faits publics', () => {
  assert.equal(projets.length, 6);
});

test('chaque compétence affichée est prouvée par au moins un projet validé', () => {
  const domaines = deriverCompetences(projets);
  assert.equal(domaines.length, DOMAINES.length);
  const competences = domaines.flatMap((domaine) => domaine.competences);
  assert.ok(competences.length >= 20);
  for (const competence of competences) {
    assert.ok(competence.projets.length >= 1, `${competence.nom} sans preuve`);
    assert.ok(competence.projets.every((projet) => projet.slug && projet.nom));
  }
  // Aucun domaine vide, aucun nom en double.
  for (const domaine of domaines) assert.ok(domaine.competences.length >= 3, `${domaine.nom} vide`);
  assert.equal(new Set(competences.map((c) => c.nom)).size, competences.length);
});

test('aucune technologie validée n’est perdue en silence', () => {
  assert.deepEqual(technologiesOrphelines(projets), []);
});

test('la plus prouvée d’un domaine vient d’abord', () => {
  for (const domaine of deriverCompetences(projets)) {
    const nombres = domaine.competences.map((c) => c.projets.length);
    assert.deepEqual(
      nombres,
      [...nombres].sort((a, b) => b - a),
    );
  }
});

test('ce que ZIRIS crédite à Amadou Mendouga n’est pas une compétence de Russel', () => {
  const noms = deriverCompetences(projets).flatMap((d) => d.competences.map((c) => c.nom));
  assert.ok(noms.every((nom) => !/groq/i.test(nom)));
  // Les faits de ZIRIS mentionnent pourtant Groq : la table l'écarte explicitement.
  assert.ok(projets.some((p) => p.technologies.some((t) => /groq/i.test(t))));
});

test('repères connus : Laravel sur deux projets, PHP sur trois, Next.js sur trois', () => {
  const competences = deriverCompetences(projets).flatMap((d) => d.competences);
  const preuves = (nom: string) => competences.find((c) => c.nom === nom)?.projets.map((p) => p.slug);
  assert.deepEqual(preuves('Laravel'), ['batobaye-market', 'artvibe-cameroun']);
  assert.deepEqual(preuves('PHP'), ['fast-shipping-logistics', 'mboamarkets', 'artvibe-cameroun']);
  assert.deepEqual(preuves('Next.js'), ['ziris', 'shopitech', 'artvibe-cameroun']);
  assert.deepEqual(preuves('Publication Google Play et App Store'), ['batobaye-market']);
});
