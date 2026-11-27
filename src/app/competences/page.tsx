import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';

import { NomVivant, RepereTexte } from '@/components/Cartouche';
import { lireCompetences, nombreDeCompetences } from '@/lib/competences';
import page from '@/styles/page.module.css';

import styles from './competences.module.css';

export const metadata: Metadata = {
  title: 'Compétences',
  description: `Les ${nombreDeCompetences()} compétences de MASTERMIND, en quatre domaines, chacune reliée aux projets qui la prouvent.`,
  alternates: { canonical: '/competences' },
};

// Compétences (plan validé, section 7.7, point 7) : quatre domaines prouvés et, pour chaque compétence, les
// projets validés qui la prouvent. Aucune jauge, aucune note. Dans le monde, la page s'ouvre face à
// l'astéroïde, qui tombe du ciel à l'arrivée de la caméra ; survoler un domaine éclaire son fragment.
export default function Competences() {
  const domaines = lireCompetences();

  return (
    <div className={page.cadre}>
      <article className={page.plaque} data-etude>
        <header className={styles.entete} data-cartouche>
          <RepereTexte>
            {nombreDeCompetences()} compétences · {domaines.length} domaines
          </RepereTexte>
          <NomVivant nom="Compétences" niveau={1} />
          <p className={`${page.lead} ${styles.lead}`} data-apparait>
            Chacune a été mise en production dans au moins un des six projets, qui en est la preuve.
          </p>
        </header>

        <div className={styles.domaines}>
          {domaines.map((domaine, k) => (
            <section
              key={domaine.id}
              id={domaine.id}
              className={styles.domaine}
              data-domaine={k}
              aria-labelledby={`domaine-${domaine.id}`}
            >
              <h2 id={`domaine-${domaine.id}`}>{domaine.nom}</h2>
              <p className={page.attenue}>{domaine.portee}</p>
              <ul role="list" className={styles.liste}>
                {domaine.competences.map((competence) => (
                  <li key={competence.nom} className={styles.competence}>
                    <span className={page.fort}>{competence.nom}</span>
                    <span className={styles.preuves}>
                      {competence.projets.map((projet, i) => (
                        <Fragment key={projet.slug}>
                          {i > 0 && ' · '}
                          <Link href={`/projets/${projet.slug}`}>{projet.nom}</Link>
                        </Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
