import type { ReactNode } from 'react';

import studio from '@/styles/studio.module.css';

import styles from './EnTeteStudio.module.css';

// En-tête de page au studio pétrole : titre en affiche et chapeau. Le contenu de la page suit dans une
// <Feuille>, qui glisse sur le studio.
export function EnTeteStudio({ titre, children }: { titre: string; children?: ReactNode }) {
  return (
    <header className={`${studio.studio} ${styles.bande}`} data-studio-haut>
      <div className={styles.interieur}>
        <h1 className={styles.titre}>{titre}</h1>
        {children && <div className={styles.chapeau}>{children}</div>}
      </div>
    </header>
  );
}

export function Feuille({ children }: { children: ReactNode }) {
  return <div className={studio.feuille}>{children}</div>;
}
