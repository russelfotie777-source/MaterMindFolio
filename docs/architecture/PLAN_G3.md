# Plan G3 — lot immersif : 0–10 s, player, promenade, belvédère neutre, mobile, mouvement réduit, sans WebGL

DRI : Claude Code. Visas : ChatGPT / Codex sur la fidélité et le mouvement. Architecture : `docs/adr/ADR-004-architecture-ilot-immersif-g3.md`. Ouverture avant `G2 PASS` décidée par Russel le 23 octobre 2026 (`DISCUSSION.md`, section 6). Branche : `feat/g3-ilot`.

## Suivi

| Élément | État au 23 octobre 2026 | Preuve |
|---|---|---|
| Chapitres et contrôleur fini | fait | 12 chapitres contigus, 107 s, six fenêtres projet de 8 s ; états et événements du contrat (section 4) ; 31 tests unitaires |
| Horloge unique | fait | ticker GSAP seul, `frameloop: 'never'`, `advance()` ; pause, saut et reprise sans dérive testés |
| Scène | première version | ciel d'aube cylindrique (horizon à hauteur d'yeux, Fuji droit devant), 1 600 étoiles en points 3D, sept pierres de basalte `#323131` à relief procédural (masse, grain d'agrégat, pores, fissures, albédo mat modulé ; 0 octet téléchargé, maillage plus fin pour la pierre de la Base vue en gros plan), chemin ; aucun post-traitement. Poses caméra produites par Claude, à valider par Codex |
| Îlot | fait | chargé au geste « Démarrer la visite » seulement ; choix sonore en `<dialog>` natif ; player opaque (Pause/Reprendre, progression, Précédent, Suivant, Menu) ; menu en disclosure APG, jamais `role="menu"` : index des 12 chapitres, Approfondir, Résumé recruteur, Quitter la visite ; Échap referme d'abord le menu ; fragment de chapitre ; Échap ; onglet masqué ; perte de contexte WebGL |
| Corps célestes | première version | Soleil sur l'horizon, Mercure et Vénus avec le firmament, puis un repère par station dans l'ordre du storyboard (Lune, Mars, Jupiter, Saturne et ses anneaux, Uranus, Neptune), même rayon et même éloignement pour les six ; vraies sphères, cartes Solar System Scope sous licence CC BY 4.0 (registre `assets/registry-g3.json`, crédit au colophon), 512 px sur téléphone et 1024 px au-delà ; un seul repère visible par station, sa carte téléchargée dès la station précédente ; au plus quatre corps actifs (test). À valider par Codex : placements, éclairage, parité |
| Ouverture 0–10 s | première version | image 0 (décor d'aube, identité validée, portrait réel) ; coupe vers le monogramme master de Codex sur surface ivoire à 0,90 s, tracé révélé de 1,00 à 2,65 s puis immobile ; match-cut sur la pierre de la Base à 3 s, translation latérale, élargissement ; six balises allumées ensemble à 6 s en 400 ms et index égal des six projets jusqu'à 7,80 s ; ouverture d'exposition du ciel et du firmament de 8,00 à 8,30 s. Coupes franches, pilotées par la timeline unique ; jamais rejouée par un saut. Test image par image sous horloge simulée (projet `chromium-webgl`). À valider par Codex : ordre de révélation des primitives, raccord du match-cut, poses. |
| Belvédère neutre | fait | panneau blanc opaque 7/5 (média puis panneau sur mobile, 4:3 sur tablette) : rang, nom, rôle exact, besoin si visé, une preuve, `Approfondir` seul lien ; monté dès l'approche, inerte et invisible, lisible seulement caméra arrêtée (étapes `approche`, `lecture`, `sortie` du contrôleur) ; à valider par Codex |
| Version légère | fait | WebGL2 absent ou perdu : « Version légère active », canvas retiré, stations DOM intactes |
| Mouvement réduit | partiel | visite ouverte en pause, chapitres au clavier, coupes sans caméra automatique ; les 15 tableaux du storyboard restent à composer |
| Budget | fait | 204 Ko en Brotli q5 pour 290 Ko, contrôle bloquant dans `scripts/build.ts` |
| Tests | fait | tests de bout en bout sur Chromium et Firefox sans GPU requis, plus la chorégraphie de l'ouverture sous WebGL logiciel ; zéro violation CSP ; 40 tests unitaires, dont la fidélité du monogramme au master |

## Reste à faire

- Annotation de Codex sur l'ordre et le sens de révélation des primitives du monogramme (amendement 2) ; d'ici là, l'ordre du master.
- Comète (chapitre Compétences), Terre et Ground Track.
- Teaser silencieux de l'accueil, aux conditions de l'ADR-004.
- Moteur audio (G6), volume, sourdine, sons décrits et relevé audio dans le menu du player, mesures sur Galaxy A14 et iPhone.

## Compétences — l'astéroïde qui tombe du ciel (26 novembre 2026)

Décision de Russel du 26 novembre 2026, direction totale confiée à Claude. Branche : `feature/newbranch`.

| Élément | État | Preuve |
|---|---|---|
| Dérivation des compétences | fait | `src/lib/competences/derivation.ts`, module pur : 25 compétences en quatre domaines (Interfaces ; Serveurs et données ; Paiements et intégrations ; Déploiement et exploitation), reconnues dans la stack, les plateformes et le périmètre personnel des six fiches validées ; chaque compétence cite les projets qui la prouvent, la plus prouvée d'abord ; Groq (crédité à Amadou Mendouga par la vitrine ZIRIS) écarté explicitement ; 6 tests unitaires dont la couverture de toutes les technologies validées |
| Station de l'accueil | fait | section `#competences` entre la sixième île et le final (9 sections) : cartouche sans fond (repère « 25 compétences · 4 domaines », nom en lettres de lumière, quatre domaines avec aperçu, appel « Toutes les compétences ») ; sans WebGL ou en mouvement réduit, le texte s'affiche tel quel |
| Astéroïde | fait | `src/monde/parcours.ts` (`ASTEROIDE`, `FRAGMENTS`, `poseCompetences`), `geometries.ts` (`asteroide`, `cheminAsteroide`), `shaders.ts` (`TRAINEE`), `Univers.tsx`, `monter.tsx` : roche procédurale déterministe (masse, grain, pores, neuf cratères à rebord, roche violette plus sombre que les îles), chute de 3,4 s en décélération depuis un départ hors cadre quand la caméra est presque posée (`|position − 7| < 0,2`) ou à 65 % du raccord sur `/competences`, jouée une seule fois par visite ; chaleur d'entrée (émissif `#ff4a1f`, 0,7) refroidie en 2,4 s ; chemin abaissé (départ `[150, 330, −1300]`, passage `[104, 120, −1070]`, repos `[66, 40, −905]`) pour que la roche entre dans le cadre dès le premier dixième de la chute ; traînée sur un tube le long du chemin (30 % du chemin derrière la roche), or puis rose puis violet vif, fusion normale (l'additif disparaissait devant le soleil) et cœur jamais éteint par l'angle de vue, résorbée en 1,4 s après la pose ; chaque instant vérifié sous horloge figée (`outils/sonde-trainee.mjs`) ; quatre fragments (un par domaine) détachés en 1,3 s puis en orbite, éclairés du rose de la trace quand leur domaine est survolé ou focalisé (`[data-domaine]`) ; trait du cartouche depuis le bord de la roche tourné vers le texte (sous la roche sur téléphone) ; roche posée à droite du chemin devant le soleil levant, caméra sur l'axe du chemin pour passer à côté de l'écran de la sixième île (`outils/chemin.mjs` : 12 unités de marge en paysage comme en portrait) |
| Route `/competences` | fait | en-tête cartouche face à l'astéroïde (même traitement de voile qu'une étude), quatre sections de domaine en deux colonnes, liste à filets compétence puis preuves ; métadonnées, URL canonique, plan du site, navigation principale (« Projets · Compétences · Résumé · Contact ») |
| Résumé recruteur | fait | rubrique « Quatre domaines prouvés » (ferme l'attente notée au plan G2) |
| JSON-LD | fait | fiche `Person` dans la mise en page (nom, intitulé, adresse, courriel, GitHub, employeur, `knowsAbout` = compétences) ; bloc de données exclu du relevé d'empreintes CSP de `scripts/build.ts` |
| Budget | fait | îlot immersif 236 Ko en Brotli q5 sur 290 (235 avant) |
| Tests | fait | unitaires (46), `monde.spec.ts` (9 sections, chute et trait, route des compétences), `socle.spec.ts` (route ajoutée aux parcours CSP et axe ; fiche Person) |

### Outillage local relevé le 26 novembre 2026

- Node système en 22 : un Node 24.22.1 local dans `~/.local/node24/bin`, pnpm 12.14.0 par `corepack pnpm`.
- `next build` en deux passes et alerte de sécurité réservée aux agents (Next 16.4.x, `lib/upgrade/nudge.js`) : le reçu de relance est consommé par la première passe, la seconde échoue toujours. Contournement fidèle à la CI : `CI=1 __NEXT_AGENT_UPGRADE=security pnpm build`. La CI GitHub et un terminal humain ne sont pas concernés.
- Next 16.4.2 : sept avis modérés (GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8, GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf), corrigés en 16.4.5 ; `pnpm audit --audit-level high` reste vert. Montée de version dans une PR dédiée (contrat, section 3.1, point 3), sur décision de Russel.
- Captures du monde sans GPU : Chromium avec SwiftShader ; pour une image exacte d'un instant, horloge simulée de Playwright figée puis capture par CDP (`Page.captureScreenshot`), car `page.screenshot` attend une image d'animation qui ne vient jamais sous horloge figée.
