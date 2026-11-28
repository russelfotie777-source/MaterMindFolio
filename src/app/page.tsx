import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';

import { classesCartouche, Fleche, NomVivant, Repere, RepereTexte } from '@/components/Cartouche';
import { ContactStudio } from '@/components/ContactStudio';
import { MediaProjet } from '@/components/MediaProjet';
import { Visuel } from '@/components/Visuel';
import { lireCompetences, nombreDeCompetences } from '@/lib/competences';
import { formaterMois } from '@/lib/dates';
import { lireLieux } from '@/lib/lieux';
import { lireProfil } from '@/lib/faits/profil';
import { lireProjets } from '@/lib/faits/projets';
import { PLATEFORMES } from '@/lib/libelles';
import { lireDerive } from '@/lib/media';

import studio from '@/styles/studio.module.css';

import styles from './accueil.module.css';

export const metadata: Metadata = { alternates: { canonical: '/' } };

// Largeur affichée du portrait : sa hauteur, min(81svh, 58vw), fois son rapport de 1,1.
const TAILLES_PORTRAIT = '(min-width: 768px) min(89vh, 64vw), 100vw';
const MOIS_ANNEE = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const EN_LETTRES: Record<number, string> = { 4: 'Quatre', 5: 'Cinq', 6: 'Six', 7: 'Sept', 8: 'Huit' };

// MASTERMIND s'ouvre en MASTER | tête | MIND ; un autre nom resterait entier.
function couper(nom: string): [string, string] {
  const fin = /MIND$/i.exec(nom);
  return fin && fin.index > 0 ? [nom.slice(0, fin.index), nom.slice(fin.index)] : [nom, ''];
}

// Accueil : une journée (décision de Russel du 27 novembre 2026, d'après l'agencement de mariuscorp.com).
// Le jour, violet sur blanc comme ZIRIS : le nom en affiche, le portrait devant lui, la phrase d'entrée de
// Russel. En défilant, la nuit tombe et laisse voir l'univers 3D, monté par la mise en page en canvas fixe
// derrière le site : les six îles des projets, puis l'astéroïde des compétences. L'aube se lève sur le Fuji
// pour le contact. Le HTML porte tout le contenu et reste complet sans WebGL : la nuit devient l'encre du
// fond, les captures réelles remplacent les écrans flottants et le décor d'aube revient au final.

// Aperçu d'un domaine dans le cartouche : ses trois compétences les plus prouvées, puis le reste en nombre.
function apercu(noms: readonly string[]): string {
  const reste = noms.length - 3;
  return [...noms.slice(0, 3), ...(reste > 0 ? [`${reste} ${reste > 1 ? 'autres' : 'autre'}`] : [])].join(
    ' · ',
  );
}
export default function Accueil() {
  const profil = lireProfil();
  const projets = lireProjets();
  const domaines = lireCompetences();
  const lieux = lireLieux();
  const [debut, fin] = couper(profil.nomPublic);
  const portrait = lireDerive('portrait-buste').fichiers.avif;
  // Unique image préchargée : le portrait, première image utile (contrat, section 6).
  preload(portrait[portrait.length - 1]!.chemin, {
    as: 'image',
    type: 'image/avif',
    imageSrcSet: portrait.map((f) => `${f.chemin} ${f.largeur}w`).join(', '),
    imageSizes: TAILLES_PORTRAIT,
    fetchPriority: 'high',
  });

  return (
    <>
      {/* Le jour : le studio pétrole des photos de Russel (variante A, choisie le 27 novembre 2026), opaque,
          il couvre le monde ; le crépuscule qui le suit le laisse apparaître. */}
      <section
        className={styles.ouverture}
        data-ouverture
        data-monde-section
        data-trajet="2"
        aria-labelledby="titre-accueil"
      >
        <div className={`${styles.jour} ${studio.studio}`} data-couvre="plein">
          {/* Le nom s'ouvre autour de la tête du portrait. Les deux moitiés, mises en grille, se liraient
              comme deux mots : les lecteurs d'écran reçoivent le nom entier. */}
          <h1 id="titre-accueil" className={styles.nom}>
            <span className="visuellement-cache">{profil.nomPublic}</span>
            <span className={styles.avant} aria-hidden="true">
              {debut}
            </span>
            <span className={styles.apres} aria-hidden="true">
              {fin}
            </span>
          </h1>
          <div className={styles.silhouette}>
            <Visuel
              className={styles.portrait}
              cadres={[{ derive: 'portrait-buste' }]}
              alt={`Portrait de ${profil.nomPublic}`}
              sizes={TAILLES_PORTRAIT}
              prioritaire
            />
          </div>
          <div className={styles.identite}>
            <p className={studio.intitule}>
              {profil.intitule} à {profil.base.ville}
            </p>
            <p>
              {profil.posteActuel.intitule} chez {profil.posteActuel.organisation} depuis{' '}
              {MOIS_ANNEE.format(new Date(profil.posteActuel.depuis))}.
            </p>
          </div>
          <div className={styles.seuil}>
            {/* Phrase d'entrée de Russel (DISCUSSION.md, section 6, 19 octobre 2026), avec sa majuscule. */}
            <p className={styles.devise}>
              Le code, c’est la Base.{' '}
              <span className={styles.deviseSuite}>
                {EN_LETTRES[projets.length] ?? projets.length} projets en ligne, du serveur au mobile.
              </span>
            </p>
            <p className={studio.disponibilite}>
              <span className={studio.pastille} aria-hidden="true" />
              {profil.disponibilite}
            </p>
            <p className={studio.actions}>
              <a className={studio.bouton} href="#projet-1">
                Voir les projets
              </a>
              <Link className={studio.lien} href="/resume-recruteur">
                Lire le résumé recruteur
              </Link>
            </p>
          </div>
        </div>
        {/* Crépuscule : une feuille d'encre violette glisse sur le studio, puis s'efface sur le ciel du monde.
            Le tournant de Russel s'y pose. */}
        <div className={styles.crepuscule} data-couvre="haut" data-plein="0.4">
          <p className={styles.tournant}>{'Toujours donné le\u00a0meilleur de moi.'}</p>
        </div>
      </section>

      {/* La descente : du ciel étoilé jusqu'à la mer de nuages, sur plusieurs écrans. Le mot du chapitre
          reste au centre pendant que la caméra plonge vers les îles. */}
      <section
        className={styles.descente}
        data-monde-section
        data-trajet="2.5"
        aria-labelledby="titre-projets"
      >
        <div className={styles.chapitre}>
          <h2 id="titre-projets" className={styles.motChapitre}>
            Projets
          </h2>
          <p>
            Du plus ancien au plus récent, de {formaterMois(projets[0]!.periode.debut.slice(0, 7))} à{' '}
            {formaterMois(projets.at(-1)!.periode.debut.slice(0, 7))}.
          </p>
        </div>
      </section>

      {projets.map((projet) => {
        const [preuve] = projet.preuves;
        return (
          <section
            key={projet.slug}
            id={`projet-${projet.rang}`}
            className={styles.station}
            data-panneau={projet.rang % 2 === 1 ? 'droite' : 'gauche'}
            data-monde-section
            data-trajet="1.5"
            aria-labelledby={`titre-${projet.slug}`}
          >
            {/* Cartouche : aucun fond, le texte vit dans le monde. Avec le monde actif, il se lève à
                l'arrivée de la caméra et un trait de lumière le relie à l'écran 3D de l'île. */}
            <div className={styles.panneau} data-cartouche>
              <Repere rang={projet.rang} total={projets.length} />
              <p className={classesCartouche.meta} data-apparait>
                {projet.periode.debut.slice(0, 4)} ·{' '}
                {projet.plateformes.map((p) => PLATEFORMES[p]).join(' · ')}
              </p>
              <NomVivant nom={projet.nom} id={`titre-${projet.slug}`} />
              <p className={styles.role} data-apparait>
                {projet.role}
              </p>
              {preuve && (
                <p className={styles.preuve} data-apparait>
                  <span className={styles.preuveLibelle}>Preuve :</span> {preuve.libelle}
                </p>
              )}
              <p data-apparait>
                <Link className={classesCartouche.appel} href={`/projets/${projet.slug}`}>
                  <span>
                    Étude de cas<span className="visuellement-cache"> : {projet.nom}</span>
                  </span>
                  <Fleche />
                </Link>
              </p>
            </div>
            {/* Sans monde 3D, la capture réelle tient la place de l'écran flottant. */}
            <div className={styles.secours}>
              <MediaProjet slug={projet.slug} tailles="(min-width: 1280px) 44rem, 90vw" />
            </div>
          </section>
        );
      })}

      {/* Station des compétences : l'astéroïde tombe du ciel à l'arrivée de la caméra ; ses quatre fragments
          sont les quatre domaines. Chaque compétence est reliée aux projets qui la prouvent. */}
      <section
        id="competences"
        className={styles.station}
        data-panneau="gauche"
        data-monde-section
        data-trajet="1.5"
        aria-labelledby="titre-competences"
      >
        <div className={styles.panneau} data-cartouche>
          <RepereTexte>
            {nombreDeCompetences()} compétences · {domaines.length} domaines
          </RepereTexte>
          <NomVivant nom="Compétences" id="titre-competences" />
          <p className={styles.role} data-apparait>
            Reliées aux six projets qui les prouvent.
          </p>
          <dl className={styles.domaines}>
            {domaines.map((domaine, k) => (
              <div key={domaine.id} data-apparait data-domaine={k}>
                <dt>
                  <Link href={`/competences#${domaine.id}`}>{domaine.nom}</Link>
                </dt>
                <dd>{apercu(domaine.competences.map((competence) => competence.nom))}</dd>
              </div>
            ))}
          </dl>
          <p data-apparait>
            <Link className={classesCartouche.appel} href="/competences">
              <span>Toutes les compétences</span>
              <Fleche />
            </Link>
          </p>
        </div>
      </section>

      {/* La Terre en 3D (décision de Russel du 28 novembre 2026) : un globe de points suspendu dans le ciel,
          les lieux où Russel a travaillé et les arcs qui les relient à Douala. Tout vient des faits validés. */}
      <section
        id="monde"
        className={styles.station}
        data-panneau="gauche"
        data-monde-section
        data-trajet="1.5"
        aria-labelledby="titre-monde"
      >
        <div className={styles.panneau} data-cartouche>
          <RepereTexte>
            {lieux.length} pays · {projets.length} projets
          </RepereTexte>
          <NomVivant nom="Depuis Douala" id="titre-monde" />
          <p className={styles.role} data-apparait>
            Construit au Cameroun, en ligne jusqu’en France, avec une équipe en Inde.
          </p>
          <dl className={styles.domaines}>
            {lieux.map((lieu) => (
              <div key={lieu.id} data-apparait>
                <dt>{lieu.nom}</dt>
                <dd>
                  {[...lieu.projets.map((projet) => projet.nom), ...(lieu.note ? [lieu.note] : [])].join(
                    ' · ',
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* L'aube, puis le jour qui revient pour le contact. Une seule section du chemin de la caméra : elle
          reste posée face au Fuji pendant que la feuille du contact couvre le monde. */}
      <section className={styles.final} data-monde-section aria-labelledby="titre-final">
        <div className={styles.aube}>
          {/* Sans monde, le décor d'aube réel tient la place du ciel. */}
          <div className={styles.fond}>
            <Visuel
              className={styles.decor}
              cadres={[{ derive: 'aube-vertical', media: '(max-width: 767px)' }, { derive: 'aube-paysage' }]}
              alt=""
              sizes="100vw"
            />
          </div>
          {/* Phrase finale de Russel (DISCUSSION.md, section 6, 19 octobre 2026). */}
          <h2 id="titre-final" className={styles.finale}>
            {'Le code, dans le\u00a0creux de ma main.'}
          </h2>
        </div>
        {/* Le contact : une feuille du studio pétrole glisse sur l'aube ; Russel présente de la main l'adresse
            où lui écrire. */}
        <ContactStudio sur="accueil" />
      </section>
    </>
  );
}
