# Séance photo du portfolio

Le 27 novembre 2026, Russel a choisi de faire une séance photo pour que l'accueil fonctionne comme celui de mariuscorp.com : la personne est le sujet, avec plusieurs poses qui font chacune quelque chose. En attendant les photos, l'accueil garde le portrait actuel (`portrait-buste`).

## Où vont les photos

| Pose | Place dans le site | Cadrage |
| --- | --- | --- |
| 1. Assis face caméra | Accueil, devant le nom « MASTERMIND » | En pied, tabouret visible, coudes sur les genoux, mains jointes, regard dans l'objectif |
| 2. Debout de trois quarts | Station des compétences, à côté de la liste | En pied, mains dans les poches ou bras croisés, regard dans l'objectif |
| 3. La main tendue | Contact, la main vers l'adresse | En pied, bras ouvert vers un côté comme pour présenter quelque chose, sourire léger |
| 4. Au clavier (facultative) | Crépuscule, sous « Toujours donné le meilleur de moi » | Buste, ordinateur ouvert, lumière de l'écran sur le visage, pièce sombre |

Les poses 1 à 3 font le même trajet que chez Marius, mais racontent ta journée : le jour, la nuit du code, l'aube. La pose 4 n'est utile que si la lumière de l'écran est belle ; sinon on la saute.

## Pour que le détourage soit propre

- **Fond uni et clair** : un mur blanc ou gris clair, ou un drap tendu sans plis. Au moins 1 m entre toi et le fond, pour qu'aucune ombre ne s'y colle.
- **Une seule lumière, la même pour toutes les poses** : une grande fenêtre en journée, de côté (à 45°), sans soleil direct. Pas de flash du téléphone.
- **La même tenue sur les poses 1 à 3.** Une couleur pleine et vivante, sans logo ni motif fin : un vert bambou, un violet profond ou un noir. Évite le blanc : il se confond avec le fond.
- **Le corps entier dans le cadre**, avec de la marge au-dessus de la tête et sous les pieds. On recadre ensuite ; on ne peut pas inventer un pied coupé.
- **Appareil à hauteur de poitrine**, pas en contre-plongée. Le selfie actuel est pris d'en bas : c'est ce qui le rend difficile à poser dans une mise en page.
- **Format** : vertical, la plus grande résolution possible, sans filtre ni mode portrait (le flou artificiel abîme les contours).
- **Pour chaque pose, 5 à 10 prises.** On garde la meilleure.

## Ce que j'en fais

Je détoure chaque photo sans retoucher le visage ni rien inventer, comme pour le portrait actuel. Je produis les dérivés AVIF et WebP aux mêmes tailles et je les inscris au registre (`assets/registry.json`). Je les place ensuite dans l'accueil. Le visage reste celui de la photo, et le colophon indique que c'est une composition détourée.

## Reçu le 27 novembre 2026

Russel a envoyé trois photos le jour même, toutes sur un fond de studio. Chacune est détourée avec BiRefNet (modèle portrait, exécuté localement), sans retouche du visage ni du corps. Les originaux restent hors du dépôt ; leurs empreintes sont au registre.

| Photo | Place | Master détouré |
| --- | --- | --- |
| Portrait face caméra, surchemise noire, tee-shirt beige, fond pétrole | Accueil, entre MASTER et MIND | `design/portrait-studio-detoure.png` (`H237-POR-CUT-002`) |
| Debout, main ouverte vers la gauche, même tenue, fond pétrole | Contact, la main vers l'adresse | `design/portrait-presentation-detoure.png` (`H237-POR-CUT-003`) |

La première photo envoyée (veste bleu nuit, fond gris) a été remplacée par Russel le même soir, avec le portrait sur fond pétrole. Il manque encore la pose debout de trois quarts pour les compétences et la pose au clavier ; les deux sont facultatives. Reste à confirmer avec Russel : ces photos sortent-elles d'un appareil ou d'un outil d'image ? Le colophon le dira.
