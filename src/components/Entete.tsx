import Link from 'next/link';

import { lireProfil } from '@/lib/faits/profil';

import styles from './Entete.module.css';

const LIENS = [
  { href: '/projets', nom: 'Projets' },
  { href: '/competences', nom: 'Compétences' },
  { href: '/resume-recruteur', nom: 'Résumé' },
] as const;

// Ordre DOM de la DR-1 (04_MOUVEMENT_SON_ACCESSIBILITE, section 7) : évitement, en-tête, contenu, pied.
// En-tête flottant (décision de Russel du 27 novembre 2026, d'après mariuscorp.com) : une pastille pleine,
// jamais de verre. Sur grand écran, les liens sont en ligne ; sur téléphone, ils passent dans un menu
// <details>, sans JavaScript. Une seule des deux listes est rendue à la fois.
// Le lien vers le CV rejoindra « Résumé » et « Contact » avec le PDF (DR1-R05).
export function Entete() {
  const liste = (
    <ul className={styles.liens}>
      {LIENS.map((lien) => (
        <li key={lien.href}>
          <Link href={lien.href}>{lien.nom}</Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <a className={styles.evitement} href="#contenu">
        Aller au contenu
      </a>
      <header className={styles.entete}>
        <div className={styles.pastille}>
          {/* Sans préchargement : le RSC de l'accueil porte le preload du portrait, qui serait sinon
              téléchargé sur chaque page où ce lien est visible. */}
          <Link className={styles.site} href="/" prefetch={false}>
            {lireProfil().nomPublic}
          </Link>
          <nav className={styles.enLigne} aria-label="Navigation principale">
            {liste}
          </nav>
          <details className={styles.menu}>
            <summary>Menu</summary>
            <nav aria-label="Navigation principale">{liste}</nav>
          </details>
          <Link className={styles.contact} href="/contact">
            Me contacter
          </Link>
        </div>
      </header>
    </>
  );
}
