import Link from 'next/link';

import { CopierAdresse } from '@/components/CopierAdresse';
import { LienExterne } from '@/components/LienExterne';
import { Visuel } from '@/components/Visuel';
import { lireProfil } from '@/lib/faits/profil';
import studio from '@/styles/studio.module.css';

import styles from './ContactStudio.module.css';

// Bloc Contact du studio pétrole, partagé par la fin de l'accueil et la page Contact. Sur l'accueil, il
// couvre le monde (data-couvre) : la scène n'est plus dessinée tant qu'il remplit l'écran.
export function ContactStudio({ sur }: { sur: 'accueil' | 'page' }) {
  const profil = lireProfil();
  const Titre = sur === 'page' ? 'h1' : 'h3';
  return (
    <div
      className={`${studio.studio} ${styles.contact} ${sur === 'page' ? styles.page : styles.feuille}`}
      {...(sur === 'accueil' ? { 'data-couvre': 'plein' } : { 'data-studio-haut': '' })}
    >
      <div className={styles.ecrire}>
        <Titre className={styles.titre}>Contact</Titre>
        <p className={studio.intitule}>
          Écrire à {profil.nomPublic}, à {profil.base.ville}.
        </p>
        <p className={studio.disponibilite}>
          <span className={studio.pastille} aria-hidden="true" />
          {profil.disponibilite}
        </p>
        <div className={styles.adresse}>
          <CopierAdresse adresse={profil.email} />
        </div>
        <p className={`${studio.actions} ${styles.liens}`}>
          {sur === 'accueil' ? (
            <Link className={studio.bouton} href="/contact">
              Voir tous les moyens de contact
            </Link>
          ) : (
            <Link className={studio.bouton} href="/resume-recruteur">
              Lire le résumé recruteur
            </Link>
          )}
          <LienExterne className={studio.lien} href={profil.github}>
            GitHub
          </LienExterne>
          <Link className={studio.lien} href="/parcours">
            Parcours
          </Link>
        </p>
      </div>
      <div className={styles.presentation}>
        <Visuel
          className={styles.geste}
          cadres={[{ derive: 'presentation-contact' }]}
          alt={`${profil.nomPublic} présente de la main l’adresse où lui écrire`}
          sizes="(min-width: 768px) min(40vw, 38rem), 92vw"
        />
      </div>
    </div>
  );
}
