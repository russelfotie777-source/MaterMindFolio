import type { Metadata } from 'next';
import Link from 'next/link';

import { Copie } from '@/components/Copie';
import { LecteurReference } from '@/components/LecteurReference';
import { LienExterne } from '@/components/LienExterne';
import { lireCopieSite } from '@/lib/copie/site';
import { formaterJour } from '@/lib/dates';
import { lireReferencesMusicales } from '@/lib/faits/musique';
import { lireProjets } from '@/lib/faits/projets';
import { lireDerives } from '@/lib/media';
import { EnTeteStudio, Feuille } from '@/components/EnTeteStudio';
import page from '@/styles/page.module.css';

import styles from './fabrication.module.css';

export const metadata: Metadata = {
  title: 'Sources & fabrication',
  description: 'Les sources des faits et des actifs publiés sur le portfolio de MASTERMIND.',
  alternates: { canonical: '/fabrication' },
};

const ko = (octets: number) => `${Math.round(octets / 1000)} Ko`;

// Sources & fabrication (DR-1, vue A13 et 05_ACTIFS_DROITS) : chaque dérivé publié avec son identifiant,
// son origine, ses formats et son poids ; une image générée est toujours déclarée comme telle.
export default function Fabrication() {
  const copieSite = lireCopieSite();
  const projets = lireProjets();
  const morceaux = lireReferencesMusicales();
  const images = lireDerives().map(([id, derive]) => {
    const fichiers = [...derive.fichiers.avif, ...derive.fichiers.webp];
    const poids = fichiers.map((f) => f.octets);
    return { id, ...derive, total: fichiers.length, min: Math.min(...poids), max: Math.max(...poids) };
  });

  return (
    <>
      <EnTeteStudio titre="Sources & fabrication">
        {copieSite.fabrication ? (
          <Copie arbre={copieSite.fabrication} />
        ) : (
          <p>D’où viennent les images, la typographie, la musique et les faits de ce site.</p>
        )}
      </EnTeteStudio>
      <Feuille>
        <div className={page.cadre}>
          <section className={`${page.rubrique} ${styles.bloc}`}>
            <h2>Images</h2>
            <ul role="list" className={`${page.liste} ${styles.images}`}>
              {images.map((image) => (
                <li key={image.id}>
                  <p className={page.fort}>
                    {image.registre}
                    {image.genere && <span className={styles.genere}>Image générée</span>}
                  </p>
                  <p>{image.credit}</p>
                  <p className={page.attenue}>
                    Cadre de {image.largeur} × {image.hauteur} px · {image.total} fichiers AVIF et WebP de{' '}
                    {ko(image.min)} à {ko(image.max)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {morceaux.length > 0 && (
            <section className={`${page.rubrique} ${styles.bloc}`}>
              <h2>Morceaux de référence</h2>
              <p className={page.attenue}>
                Ils ont inspiré la direction sonore ; ils ne sont ni utilisés ni imités sur le site.
              </p>
              <ul role="list" className={`${page.liste} ${styles.morceaux}`}>
                {morceaux.map((morceau) => (
                  <li key={morceau.id}>
                    <p className={page.fort}>{morceau.titre}</p>
                    <p className={page.attenue}>
                      {morceau.compositeur} · {morceau.oeuvre} ({morceau.annee})
                    </p>
                    {morceau.publication.genre === 'youtube' ? (
                      <LecteurReference titre={morceau.titre} videoId={morceau.publication.videoId} />
                    ) : (
                      <p>
                        <LienExterne href={morceau.publication.url}>
                          {morceau.publication.libelle}
                        </LienExterne>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={`${page.rubrique} ${styles.bloc}`}>
            <h2>Typographie</h2>
            <p>
              DM Sans, par The DM Sans Project Authors, sous{' '}
              <a href="/fonts/OFL-DM-Sans.txt">licence SIL Open Font License 1.1</a>.
            </p>
            <p className={page.attenue}>
              Fichier officiel de Google Fonts réduit au jeu latin du français et aux graisses 400 à 600, sans
              modification des glyphes : 33 Ko en WOFF2.
            </p>
            <p>
              Mots en affiche : Affiche 237, dérivé de Hubot Sans, par The Hubot Sans Project Authors
              (GitHub), sous <a href="/fonts/OFL-Hubot-Sans.txt">licence SIL Open Font License 1.1</a>.
            </p>
            <p className={page.attenue}>
              Figé en largeur 75 et graisse 900, réduit au jeu latin du français, sans modification des
              glyphes : 17 Ko en WOFF2. Renommé, car la licence réserve le nom « Hubot » aux fichiers
              d’origine.
            </p>
          </section>

          <section className={`${page.rubrique} ${styles.bloc}`}>
            <h2>Globe</h2>
            <p>
              Terres émergées : Natural Earth, échelle 1:110 millions, domaine public, rasterisées en un
              masque de 1 024 × 512 px (24 Ko). Les lieux viennent des faits des projets : le pays de chaque
              organisation et l’équipe de Batobaye Market.
            </p>
          </section>

          <section className={`${page.rubrique} ${styles.bloc}`}>
            <h2>Sources des faits</h2>
            <div className={styles.registre}>
              {projets.map((projet) => (
                <section key={projet.slug} className={page.rubrique}>
                  <h3 className={page.fort}>
                    <Link href={`/projets/${projet.slug}`}>{projet.nom}</Link>
                  </h3>
                  <ul role="list" className={page.liste}>
                    {projet.sources.map((source) => (
                      <li key={source.libelle}>
                        {source.url ? (
                          <LienExterne href={source.url}>{source.libelle}</LienExterne>
                        ) : (
                          source.libelle
                        )}
                        <span className={page.attenue}> · vérifiée le {formaterJour(source.verifieeLe)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </section>
        </div>
      </Feuille>
    </>
  );
}
