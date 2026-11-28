// Lieux du globe : tirés des faits validés, jamais ajoutés à la main.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { deriverLieux, type ProjetLieu } from '../../src/lib/lieux/derivation.ts';

type Faits = {
  slug: string;
  facts: {
    name: { value: string };
    organization: { value: { city?: string; country: string } };
    team?: { value: { note?: string } };
  };
};

const projets: ProjetLieu[] = readdirSync('content/facts')
  .filter((fichier) => fichier.endsWith('.facts.json') && !/^(profile|references)/.test(fichier))
  .map((fichier) => JSON.parse(readFileSync(`content/facts/${fichier}`, 'utf8')) as Faits)
  .map(({ slug, facts }) => ({
    slug,
    nom: facts.name.value,
    organisation: { ville: facts.organization.value.city ?? null, pays: facts.organization.value.country },
    equipe: facts.team ? { note: facts.team.value.note ?? null } : null,
  }));

test('le Cameroun est la base, placé sur Douala ; la France et l’Inde viennent des faits des projets', () => {
  const lieux = deriverLieux(projets, { ville: 'Douala', pays: 'Cameroun' });
  const base = lieux.filter((lieu) => lieu.base);
  assert.equal(base.length, 1);
  assert.equal(base[0]!.nom, 'Cameroun');
  assert.equal(base[0]!.projets.length, 5);
  assert.equal(base[0]!.latitude, 4.05);
  const france = lieux.find((lieu) => lieu.nom === 'France');
  assert.deepEqual(
    france?.projets.map((projet) => projet.slug),
    ['fast-shipping-logistics'],
  );
  const inde = lieux.find((lieu) => lieu.nom === 'Inde');
  assert.match(inde?.note ?? '', /^2 développeurs de l’équipe Batobaye Market$/);
  // Chaque projet validé est placé une seule fois.
  assert.equal(
    lieux.reduce((n, lieu) => n + lieu.projets.length, 0),
    6,
  );
});
