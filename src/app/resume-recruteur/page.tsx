import type { Metadata } from 'next';
import Link from 'next/link';

import { BoutonImprimer } from '@/components/BoutonImprimer';
import { LienExterne } from '@/components/LienExterne';
import { lireCompetences } from '@/lib/competences';
import { formaterJour, formaterPeriode } from '@/lib/dates';
import { lireProfil } from '@/lib/faits/profil';
import { lireProjets } from '@/lib/faits/projets';
import { EnTeteStudio, Feuille } from '@/components/EnTeteStudio';
import page from '@/styles/page.module.css';

import styles from './resume.module.css';

export const metadata: Metadata = {
  title: 'Résumé recruteur',
  description: 'MASTERMIND en une page : poste actuel, compétences, six projets et contact.',
  alternates: { canonical: '/resume-recruteur' },
};

// Résumé recruteur (DR-1, vue A11) : identité, quatre domaines prouvés, six projets, contact. La mention de
// disponibilité est retirée à la demande de Russel (1er décembre 2026).
// Les domaines sont dérivés des faits validés (src/lib/competences) ; le lien du CV attend son PDF (DR1-R05).
export default function ResumeRecruteur() {
  const profil = lireProfil();
  const { posteActuel } = profil;
  const projets = lireProjets();
  const domaines = lireCompetences();
  const github = profil.github.replace(/^https:\/\//, '');

  return (
    <>
      <EnTeteStudio titre="Résumé">
        <p>
          {profil.nomPublic}, {profil.intitule} à {profil.base.ville}, {profil.base.pays}.
        </p>
      </EnTeteStudio>
      <Feuille>
        <div className={page.cadre}>
          <article className={`${page.plaque} ${styles.resume}`}>
            <div className={page.grille}>
              <section className={page.rubrique}>
                <h2>Poste actuel</h2>
                <p className={page.fort}>
                  {posteActuel.intitule} chez {posteActuel.organisation}
                </p>
                <p>
                  Depuis le {formaterJour(posteActuel.depuis)} · {posteActuel.dominante}
                </p>
              </section>

              <section className={page.rubrique}>
                <h2>Contact</h2>
                <ul role="list" className={page.liste}>
                  <li>
                    <a className={page.fort} href={`mailto:${profil.email}`}>
                      {profil.email}
                    </a>
                  </li>
                  <li>
                    <LienExterne className={page.fort} href={profil.github}>
                      {github}
                    </LienExterne>
                  </li>
                </ul>
              </section>

              <section className={`${page.rubrique} ${styles.projets}`}>
                <h2>Quatre domaines prouvés</h2>
                <dl className={styles.domaines}>
                  {domaines.map((domaine) => (
                    <div key={domaine.id}>
                      <dt className={page.fort}>
                        <Link href={`/competences#${domaine.id}`}>{domaine.nom}</Link>
                      </dt>
                      <dd>{domaine.competences.map((competence) => competence.nom).join(' · ')}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className={`${page.rubrique} ${styles.projets}`}>
                <h2>Six produits</h2>
                <ol role="list" className={styles.produits}>
                  {projets.map((projet) => (
                    <li key={projet.slug}>
                      <Link className={page.fort} href={`/projets/${projet.slug}`}>
                        {projet.nom}
                      </Link>
                      <span>{projet.role}</span>
                      <span className={page.attenue}>{formaterPeriode(projet.periode)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <p className={`${page.actions} ${styles.impression}`}>
              <BoutonImprimer />
            </p>
          </article>
        </div>
      </Feuille>
    </>
  );
}
