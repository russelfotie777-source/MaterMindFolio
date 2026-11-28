import type { Metadata } from 'next';
import Link from 'next/link';

import { EnTeteStudio, Feuille } from '@/components/EnTeteStudio';
import page from '@/styles/page.module.css';
import studio from '@/styles/studio.module.css';

export const metadata: Metadata = { title: 'Page introuvable' };

// 404 (DR-1, 03_ECRANS_ETATS, section 5) : message clair et routes utiles, sans Canvas.
export default function PageIntrouvable() {
  return (
    <>
      <EnTeteStudio titre="Page introuvable">
        <p>Cette adresse ne correspond à aucune page du site. Reprenez par l’une de celles-ci.</p>
        <p className={studio.actions}>
          <Link className={studio.bouton} href="/projets">
            Voir les projets
          </Link>
          <Link className={studio.lien} href="/resume-recruteur">
            Lire le résumé recruteur
          </Link>
          <Link className={studio.lien} href="/contact">
            Contact
          </Link>
        </p>
      </EnTeteStudio>
      <Feuille>
        <div className={page.cadre} />
      </Feuille>
    </>
  );
}
