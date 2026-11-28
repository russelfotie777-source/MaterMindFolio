// Identifiants stables des six projets, dans l'ordre du storyboard DR-1, et plateformes connues : module
// sans dépendance, relu par les chargeurs de faits, la dérivation des compétences et les tests.
export const SLUGS = [
  'fast-shipping-logistics',
  'batobaye-market',
  'mboamarkets',
  'ziris',
  'shopitech',
  'artvibe-cameroun',
] as const;
export type Slug = (typeof SLUGS)[number];

export const PLATEFORMES_CONNUES = ['web', 'web-admin', 'pwa', 'android', 'ios'] as const;
export type Plateforme = (typeof PLATEFORMES_CONNUES)[number];
