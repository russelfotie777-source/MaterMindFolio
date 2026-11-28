#!/bin/sh
# Fonte d'affiche des mots géants (décision de Russel du 27 novembre 2026 : une fonte d'affiche étroite,
# différente de celle de mariuscorp.com ; DM Sans reste la police de tout le texte).
# Master : Hubot Sans de GitHub (SIL OFL 1.1), fichier variable de la version Google Fonts, commit
# d4b2f67 de github/hubot-sans. Mécanique seulement : instance figée en largeur 75 et graisse 900, jeu latin
# du français, WOFF2. Aucun glyphe n'est redessiné.
# Le nom « Hubot » est réservé par la licence (Reserved Font Name) : une version modifiée, même réduite,
# ne peut pas le porter. Le dérivé s'appelle donc « Affiche 237 » ; copyright et licence restent dans la
# table name et dans public/fonts/OFL-Hubot-Sans.txt. Le nom du fichier porte son empreinte : cache immuable.
# Requiert fontTools 4.57 et brotli. Après régénération, reporter le nouveau nom dans src/lib/police.ts
# et src/styles/global.css.
set -eu

export SOURCE_DATE_EPOCH=1795737600

MASTER='design/assets/type/HubotSans[wdth,wght].ttf'
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "229c7682f64b499668d2f47ac803bbde0b5a63225326c8659ea436748ab29965  $MASTER" | sha256sum -c --quiet

python3 -m fontTools.varLib.instancer "$MASTER" wdth=75 wght=900 -q -o "$TMP/instance.ttf"
python3 - "$TMP/instance.ttf" <<'PY'
import sys
from fontTools.ttLib import TTFont

chemin = sys.argv[1]
police = TTFont(chemin)
noms = police['name']
# Familles, nom complet, nom PostScript et identifiant unique : plus aucune mention du nom réservé.
remplacements = {1: 'Affiche 237', 2: 'Regular', 3: 'Affiche237-Black;2026-11-27', 4: 'Affiche 237', 6: 'Affiche237-Black', 16: 'Affiche 237', 17: 'Regular', 21: 'Affiche 237', 22: 'Regular'}
for enregistrement in list(noms.names):
    if enregistrement.nameID in remplacements:
        enregistrement.string = remplacements[enregistrement.nameID]
    elif enregistrement.nameID == 25:
        noms.removeNames(nameID=25)
for enregistrement in noms.names:
    texte = enregistrement.toUnicode()
    if 'Hubot' in texte and enregistrement.nameID not in (0, 13, 14):
        raise SystemExit(f'nom réservé encore présent (nameID {enregistrement.nameID}) : {texte}')
police.save(chemin)
PY
python3 -m fontTools.subset "$TMP/instance.ttf" \
  --unicodes='U+0020-007E,U+00A0-00FF,U+0152-0153,U+0178,U+2009,U+2013-2014,U+2018-201A,U+201C-201E,U+2026,U+2039-203A,U+202F' \
  --name-IDs='*' --name-languages='*' --flavor=woff2 --output-file="$TMP/subset.woff2"

HASH=$(sha256sum "$TMP/subset.woff2" | cut -c1-8)
rm -f public/fonts/affiche-237-*.woff2
cp "$TMP/subset.woff2" "public/fonts/affiche-237-$HASH.woff2"
cp design/assets/type/OFL-Hubot-Sans.txt public/fonts/OFL-Hubot-Sans.txt
sha256sum "public/fonts/affiche-237-$HASH.woff2"
