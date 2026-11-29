'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { vueDeRoute } from './parcours';
import type { LieuMonde, Monde, TexturesMonde } from './scene/monter';

import styles from './UniversSite.module.css';

type Paire = { mobile: string; bureau: string };
export type TexturesUnivers = {
  cartes: Record<keyof TexturesMonde['cartes'], Paire>;
  ecrans: string[];
  liens: string[];
  slugs: string[];
  masqueTerre: string;
  lieux: LieuMonde[];
};

type Chargement = { progression: number; etape: string };

const CHARGEMENT_INITIAL: Chargement = {
  progression: 0,
  etape: 'Préparation du monde',
};

function EcranChargement({ progression, etape }: Chargement) {
  return (
    <div className={styles.chargement} data-chargement-ecran role="status" aria-live="polite">
      <div className={styles.chargementEntete}>
        <p className={styles.chargementRepere}>Horizon 237 · Trace solaire</p>
        <p className={styles.chargementValeur} aria-hidden="true">
          {progression.toString().padStart(2, '0')}
          <span>%</span>
        </p>
      </div>
      <div className={styles.chargementCentre}>
        <p className={styles.chargementNom}>MASTERMIND</p>
        <p className={styles.chargementEtape}>{etape}</p>
      </div>
      <progress
        className={styles.chargementBarre}
        value={progression}
        max={100}
        aria-label="Chargement des ressources"
        aria-valuetext={`${etape}, ${progression} %`}
      />
      <p className={styles.chargementNote}>Le contenu est déjà là. Le monde se met en place.</p>
    </div>
  );
}

function webgl2Disponible(): boolean {
  try {
    return Boolean(
      document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }),
    );
  } catch {
    return false;
  }
}

// L'univers du site (décision de Russel du 24 octobre 2026) : un seul monde 3D, monté une fois dans la
// mise en page et conservé d'une page à l'autre. Sur l'accueil, la caméra suit le défilement ; ailleurs,
// elle vole vers le point de vue de la route, derrière un voile qui garde le texte lisible. Le HTML reste
// le contenu : mouvement réduit, économie de données, WebGL absent ou perdu laissent le site statique.
export function UniversSite({ textures }: { textures: TexturesUnivers }) {
  const scene = useRef<HTMLDivElement>(null);
  const trait = useRef<SVGSVGElement>(null);
  const monde = useRef<Monde | null>(null);
  const [monte, setMonte] = useState(false);
  const [chargement, setChargement] = useState<Chargement>(CHARGEMENT_INITIAL);
  const chemin = usePathname();
  // Le routeur change d'identité au fil des rendus : la scène, montée une fois, lit toujours le dernier.
  const routeurCourant = useRouter();
  const routeur = useRef(routeurCourant);
  useEffect(() => {
    routeur.current = routeurCourant;
  }, [routeurCourant]);

  // La visite guidée a sa propre scène : l'univers n'y est pas monté, jamais deux contextes WebGL.
  const actif = !chemin.startsWith('/visite');

  useEffect(() => {
    const conteneur = scene.current;
    const ligne = trait.current;
    if (!actif || !ligne) return;
    const connexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (
      !conteneur ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      connexion?.saveData ||
      !webgl2Disponible()
    ) {
      return;
    }
    const racine = document.documentElement;
    const corps = document.body;
    let chargementTermine = false;
    let minuterieSortie = 0;
    const signaler = (progression: number, etape: string) => {
      setChargement((courant) => ({
        progression: Math.max(courant.progression, Math.round(progression * 100)),
        etape,
      }));
    };
    const terminerChargement = (etape: string) => {
      if (chargementTermine) return;
      chargementTermine = true;
      clearTimeout(minuterieSecours);
      signaler(1, etape);
      racine.dataset.chargement = 'sortie';
      corps.removeAttribute('aria-busy');
      minuterieSortie = window.setTimeout(() => {
        delete racine.dataset.chargement;
      }, 650);
    };

    setChargement(CHARGEMENT_INITIAL);
    racine.dataset.chargement = 'actif';
    corps.setAttribute('aria-busy', 'true');
    signaler(0.08, 'Chargement du moteur 3D');
    // Un réseau suspendu ne doit jamais retenir le visiteur derrière l'écran de chargement. Le monde
    // continue à se préparer en arrière-plan et apparaîtra dès qu'il pourra rendre une image.
    const minuterieSecours = window.setTimeout(() => terminerChargement('Le portfolio est prêt'), 12_000);
    const format = matchMedia('(max-width: 767px)').matches ? 'mobile' : 'bureau';
    const cartes = Object.fromEntries(
      Object.entries(textures.cartes).map(([id, paire]) => [id, paire[format]]),
    ) as TexturesMonde['cartes'];
    // Un canvas neuf à chaque montage : un montage annulé (double effet du mode strict en
    // développement, retour sur une page) perd son contexte WebGL sans jamais éteindre le suivant.
    const element = document.createElement('canvas');
    conteneur.append(element);
    let annule = false;
    const eteindre = () => {
      monde.current?.detruire();
      monde.current = null;
      delete racine.dataset.monde;
    };
    element.addEventListener('webglcontextlost', eteindre);
    import('./scene/monter')
      .then(({ monterMonde }) => {
        signaler(0.18, 'Initialisation de l’horizon');
        return monterMonde(
          element,
          {
            cartes,
            ecrans: textures.ecrans,
            liens: textures.liens,
            masqueTerre: textures.masqueTerre,
            lieux: textures.lieux,
          },
          {
            pret: () => {
              racine.dataset.monde = 'actif';
              terminerChargement('Univers prêt');
            },
            naviguer: (lien) => routeur.current.push(lien),
            trait: ligne,
            progres: signaler,
          },
        );
      })
      .then((resultat) => {
        if (annule) return resultat.detruire();
        monde.current = resultat;
        setMonte(true);
      })
      .catch(() => {
        eteindre();
        terminerChargement('Version légère prête');
      });
    return () => {
      annule = true;
      clearTimeout(minuterieSecours);
      clearTimeout(minuterieSortie);
      delete racine.dataset.chargement;
      corps.removeAttribute('aria-busy');
      element.removeEventListener('webglcontextlost', eteindre);
      eteindre();
      element.remove();
      setMonte(false);
    };
  }, [textures, actif]);

  // À chaque route, la caméra reçoit sa nouvelle page : les sections de l'accueil ou un point de vue.
  // Une étude de cas laisse voir l'écran 3D de son projet à côté de son en-tête, les compétences leur
  // astéroïde, le contact le Fuji et sa trace : le voile de nuit ne couvre que le côté du texte, puis tout
  // le cadre une fois l'en-tête dépassé.
  useEffect(() => {
    if (!monte || !monde.current || !actif) return;
    const racine = document.documentElement;
    const vue = vueDeRoute(chemin, textures.slugs, innerWidth < innerHeight);
    const etude = vue !== null && 'pose' in vue && vue.ecran !== undefined;
    const contact = vue !== null && 'pose' in vue && vue.trace === true;
    // Les compétences s'ouvrent comme une étude : l'astéroïde face à la caméra, le texte à côté.
    const asteroide = vue !== null && 'pose' in vue && vue.asteroide === true;
    racine.dataset.pageMonde =
      vue === null
        ? 'accueil'
        : 'arret' in vue
          ? 'arret'
          : etude || asteroide
            ? 'etude'
            : contact
              ? 'contact'
              : 'interieure';
    monde.current.definirPage(
      vue === null
        ? { sections: [...document.querySelectorAll<HTMLElement>('[data-monde-section]')] }
        : etude || asteroide
          ? { ...vue, cartouche: document.querySelector<HTMLElement>('[data-etude]') }
          : vue,
    );
    if (!etude && !contact && !asteroide) return;
    const voiler = () => {
      if (scrollY > innerHeight * 0.4) racine.dataset.voile = 'plein';
      else delete racine.dataset.voile;
    };
    voiler();
    addEventListener('scroll', voiler, { passive: true });
    return () => {
      removeEventListener('scroll', voiler);
      delete racine.dataset.voile;
    };
  }, [chemin, monte, actif, textures.slugs]);

  return (
    <>
      <EcranChargement {...chargement} />
      <div ref={scene} className={styles.monde} aria-hidden="true">
        {/* Trait de lumière qui relie l'écran 3D d'une île au cartouche de son projet. */}
        <svg ref={trait} className={styles.trait} focusable="false">
          <polyline />
          <circle r="4" />
          <circle r="4" className={styles.onde} />
          <circle r="3" />
        </svg>
      </div>
      <div className={styles.voile} aria-hidden="true" />
    </>
  );
}
