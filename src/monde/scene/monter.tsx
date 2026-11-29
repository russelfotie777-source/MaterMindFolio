import { advance, createRoot, extend } from '@react-three/fiber';
import { gsap } from 'gsap';
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  LoadingManager,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  PlaneGeometry,
  Points,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three';

import type { IdCarte } from '@/visite/corps';

import {
  ASTEROIDE,
  ECRAN as DALLE,
  FRAGMENTS,
  FUJI as MONT,
  ILES,
  INDEX_COMPETENCES,
  INDEX_TERRE,
  nuitDuChemin,
  PREMIERE_ILE,
  type Pose,
  poses,
  progression,
  SOLEIL,
  TERRE,
  type Vecteur,
} from '../parcours';
import { animerCartouches, type Cartouches, type Point } from './cartouches';
import { cadreEcran, cheminAsteroide } from './geometries';
import {
  CIEL,
  COMETE,
  ECRAN,
  ETOILES,
  FUJI,
  LUCIOLES,
  NUAGES,
  PETALES,
  POINTS_TERRE,
  SOLEIL as SHADER_SOLEIL,
  TRAINEE,
} from './shaders';
import { arc, pointsDesTerres, versSphere } from './terre';
import { tubesMonogramme } from './trace';
import { type MateriauxMonde, Univers } from './Univers';

// Catalogue explicite : jamais <Canvas>, qui embarquerait tout Three.js (ADR-004, section 2, point 1).
extend({
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  RingGeometry,
  SphereGeometry,
});

export type LieuMonde = { latitude: number; longitude: number; base: boolean };
export type TexturesMonde = {
  cartes: Record<IdCarte, string>;
  ecrans: string[];
  liens: string[];
  masqueTerre: string;
  lieux: LieuMonde[];
};
// Page affichée par le monde : les sections de l'accueil, un point de vue fixe (avec l'écran de projet à
// charger, le conteneur du cartouche qu'il relie, le monogramme à tracer ou l'astéroïde à faire tomber
// s'il le faut), ou l'arrêt.
export type PageMonde =
  | { sections: readonly HTMLElement[] }
  | {
      pose: Pose;
      ecran?: number;
      cartouche?: HTMLElement | null;
      trace?: boolean;
      asteroide?: boolean;
      terre?: boolean;
    }
  | { arret: true };
export type Monde = { definirPage: (page: PageMonde) => void; detruire: () => void };

// Corps célestes du ciel d'accueil : grands, lointains, dispersés autour du Fuji. Aucun n'est un bouton.
const CORPS: { id: IdCarte; rayon: number; position: Vecteur; anneau?: boolean; emissif?: boolean }[] = [
  { id: 'saturne', rayon: 46, position: [-330, 230, -1200], anneau: true },
  { id: 'jupiter', rayon: 70, position: [520, 340, -1700] },
  { id: 'lune', rayon: 12, position: [120, 95, -420] },
  { id: 'mars', rayon: 9, position: [-150, 120, -520] },
  { id: 'neptune', rayon: 34, position: [-760, 420, -1650] },
  { id: 'uranus', rayon: 30, position: [820, 520, -1350] },
  { id: 'venus', rayon: 7, position: [300, 60, -900] },
];

// Monte le monde sur le canvas plein écran de l'accueil. Une seule boucle : le ticker GSAP lit le
// défilement et le pointeur, place la caméra sur son chemin, fait vivre les shaders, puis appelle
// advance() de R3F. La page HTML reste le contenu ; le monde n'en est que le décor animé.
export async function monterMonde(
  canvas: HTMLCanvasElement,
  textures: TexturesMonde,
  {
    pret,
    naviguer,
    trait,
    progres,
  }: {
    pret: () => void;
    naviguer: (lien: string) => void;
    trait: SVGSVGElement;
    progres?: (progression: number, etape: string) => void;
  },
): Promise<Monde> {
  const mobile = matchMedia('(max-width: 767px)').matches;
  const camera = new PerspectiveCamera(50, 1, 0.5, 6000);
  const root = createRoot(canvas);
  // Le canvas couvre la fenêtre : sa taille vient de la fenêtre, car R3F fige ensuite celle du canvas
  // en pixels dans son style.
  const taille = () => ({
    width: document.documentElement.clientWidth,
    height: innerHeight,
    top: 0,
    left: 0,
  });
  const dpr = Math.min(devicePixelRatio, mobile ? 1.5 : 2);
  const configuration = {
    camera,
    frameloop: 'never',
    dpr,
    gl: { antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true },
  } as const;
  await root.configure({ ...configuration, size: taille() });
  progres?.(0.24, 'Construction du monde');

  // Uniformes partagés : un seul temps, une seule position de caméra, une seule échelle de pixel.
  const temps = { value: 0 };
  const pixel = { value: dpr };
  const cameraMonde = { value: new Vector3() };
  const soleil = { value: new Vector3(...SOLEIL).normalize() };
  // 0 : l'aube ; 1 : la nuit (décision de Russel du 27 novembre 2026). Lu par le ciel, les étoiles, la mer
  // de nuages, le Fuji, le soleil, la brume et les lumières.
  const nuit = { value: 0 };
  const shader = (
    source: { vertex: string; fragment: string },
    uniforms: Record<string, { value: unknown }>,
    options: Partial<ShaderMaterial> = {},
  ) =>
    Object.assign(
      new ShaderMaterial({ vertexShader: source.vertex, fragmentShader: source.fragment, uniforms }),
      options,
    );
  let ressourcesInitialesPretes = false;
  let premierCadreRendu = false;
  let mondeSignalePret = false;
  const signalerPret = () => {
    if (mondeSignalePret || !ressourcesInitialesPretes || !premierCadreRendu) return;
    mondeSignalePret = true;
    progres?.(1, 'Univers prêt');
    pret();
  };
  // Seules les cartes du ciel appartiennent au chargement initial. Les captures des six projets gardent
  // leur chargeur séparé : elles restent téléchargées à l'approche de leur île, jamais au premier écran.
  const gestionnaire = new LoadingManager(
    () => {
      ressourcesInitialesPretes = true;
      progres?.(0.96, 'Ressources célestes prêtes');
      signalerPret();
    },
    (_url, chargees, total) => {
      const part = total > 0 ? chargees / total : 0;
      progres?.(0.3 + part * 0.62, `Ressources célestes ${chargees}/${total}`);
    },
  );
  const chargeur = new TextureLoader(gestionnaire);
  const chargeurEcrans = new TextureLoader();
  const cartes: Texture[] = [];
  const charger = (url: string, apres: () => void = () => undefined) => {
    const carte = chargeur.load(url, apres);
    carte.colorSpace = SRGBColorSpace;
    carte.anisotropy = 4;
    cartes.push(carte);
    return carte;
  };

  // Un corps céleste n'apparaît qu'avec sa carte : jamais de disque noir pendant le chargement.
  const habiller = <M extends MeshBasicMaterial | MeshStandardMaterial>(materiau: M, url: string) => {
    materiau.visible = false;
    materiau.map = charger(url, () => {
      materiau.visible = true;
    });
    return materiau;
  };

  const materiaux: MateriauxMonde = {
    ciel: shader(CIEL, { uSoleil: soleil, uNuit: nuit }, { side: BackSide, depthWrite: false }),
    etoiles: shader(
      ETOILES,
      { uTemps: temps, uPixel: pixel, uNuit: nuit },
      { transparent: true, depthWrite: false, blending: AdditiveBlending },
    ),
    nuages: shader(NUAGES, { uTemps: temps, uSoleil: soleil, uCamera: cameraMonde, uNuit: nuit }),
    fuji: shader(FUJI, {
      uSoleil: soleil,
      uCamera: cameraMonde,
      uSommet: { value: MONT.hauteur },
      uNuit: nuit,
    }),
    soleil: shader(
      SHADER_SOLEIL,
      { uNuit: nuit },
      { transparent: true, depthWrite: false, blending: AdditiveBlending },
    ),
    petales: shader(
      PETALES,
      { uTemps: temps, uPixel: pixel, uCamera: cameraMonde, uVolume: { value: new Vector3(140, 80, 180) } },
      { transparent: true, depthWrite: false },
    ),
    lucioles: shader(
      LUCIOLES,
      { uTemps: temps, uPixel: pixel },
      { transparent: true, depthWrite: false, blending: AdditiveBlending },
    ),
    comete: shader(
      COMETE,
      { uTemps: temps },
      { transparent: true, depthWrite: false, blending: AdditiveBlending },
    ),
    trace: {
      tubes: tubesMonogramme(),
      materiau: new MeshBasicMaterial({ color: '#ffb8de', toneMapped: false, fog: false }),
    },
    // Écrans des projets : trame de nuit jusqu'à ce que la capture réelle soit chargée puis révélée.
    ecrans: textures.ecrans.map(() =>
      shader(ECRAN, { uCarte: { value: null }, uRevele: { value: 0 }, uSurvol: { value: 0 } }),
    ),
    // Cadres de lumière : chacun part du coin tourné vers le texte du cartouche, opposé à l'île.
    cadres: {
      tubes: ILES.map(({ cote }) => {
        const tube = cadreEcran(DALLE.largeur + 0.8, DALLE.hauteur + 0.8, cote === -1 ? 1 : -1);
        tube.setDrawRange(0, 0);
        return tube;
      }),
      materiau: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    },
    // Astéroïde des compétences : roche chauffée à blanc pendant la chute, traînée de lumière, fragments
    // qui s'éclairent du rose de la trace quand leur domaine est survolé.
    terre: (() => {
      const base = textures.lieux.find((lieu) => lieu.base) ?? textures.lieux[0]!;
      return {
        // Rempli quand le masque des terres est lu (plus bas) : jusque-là, l'océan seul.
        points: new BufferGeometry(),
        pointsMateriau: shader(
          POINTS_TERRE,
          {
            uPixel: pixel,
            uTaille: { value: mobile ? 2.6 : 2.2 },
            uCouleur: { value: new Color('#e9ddff') },
          },
          { transparent: true, depthWrite: false },
        ),
        ocean: new MeshStandardMaterial({
          color: '#22165a',
          emissive: new Color('#120c2e'),
          roughness: 0.9,
          metalness: 0,
        }),
        marqueur: new MeshBasicMaterial({ color: '#f06aa6', toneMapped: false, side: DoubleSide }),
        lieux: textures.lieux.map((lieu) => ({
          position: versSphere(lieu.latitude, lieu.longitude, TERRE.rayon * 1.006),
          base: lieu.base,
        })),
        arcs: textures.lieux.filter((lieu) => !lieu.base).map((lieu) => arc(base, lieu, TERRE.rayon)),
        arcMateriau: new MeshBasicMaterial({ color: '#ffb8de', toneMapped: false }),
      };
    })(),
    asteroide: {
      roche: new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        metalness: 0,
        emissive: new Color('#ff4a1f'),
        emissiveIntensity: 0,
      }),
      trainee: shader(
        TRAINEE,
        { uTete: { value: 0 }, uLongueur: { value: 0.3 }, uOpacite: { value: 0 } },
        { transparent: true, depthWrite: false },
      ),
      fragments: FRAGMENTS.map(
        () =>
          new MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.95,
            metalness: 0,
            emissive: new Color('#f06aa6'),
            emissiveIntensity: 0,
          }),
      ),
    },
    corps: CORPS.map(({ id, rayon, position, anneau, emissif }) => ({
      rayon,
      position,
      materiau: habiller(
        emissif
          ? new MeshBasicMaterial({ toneMapped: false })
          : new MeshStandardMaterial({ roughness: 1, metalness: 0, fog: false }),
        textures.cartes[id],
      ),
      anneau: anneau
        ? habiller(
            new MeshStandardMaterial({
              transparent: true,
              side: DoubleSide,
              depthWrite: false,
              roughness: 1,
              fog: false,
            }),
            textures.cartes.anneaux,
          )
        : null,
    })),
  };

  // Les captures réelles des projets ne sont téléchargées qu'à l'approche de leur île. Lues telles
  // quelles (sans conversion d'espace colorimétrique) : le shader de l'écran écrit en sRGB.
  const ecransDemandes = new Set<number>();
  const ecransPrets = new Set<number>();
  const chargerEcrans = (position: number) => {
    textures.ecrans.forEach((url, k) => {
      if (ecransDemandes.has(k) || Math.abs(position - (k + PREMIERE_ILE)) > 1.6) return;
      ecransDemandes.add(k);
      const carte = chargeurEcrans.load(url, () => ecransPrets.add(k));
      carte.anisotropy = 4;
      cartes.push(carte);
      materiaux.ecrans[k]!.uniforms.uCarte!.value = carte;
    });
  };

  // Matérialisation d'un écran, une fois par visite : la capture se lève derrière son front de bruit,
  // puis le cadre de lumière fait le tour de l'écran et revient au coin d'où part le trait du cartouche.
  const ecransReveles = new Set<number>();
  const tours = ILES.map(() => ({ progres: 0 }));
  const reveler = (k: number) => {
    if (ecransReveles.has(k) || !ecransPrets.has(k)) return;
    ecransReveles.add(k);
    gsap.to(materiaux.ecrans[k]!.uniforms.uRevele!, { value: 1, duration: 1.7, ease: 'power2.out' });
    const tube = materiaux.cadres.tubes[k]!;
    const total = tube.index?.count ?? 0;
    const cadre = tours[k]!;
    gsap.to(cadre, {
      progres: 1,
      duration: 1.5,
      delay: 0.25,
      ease: 'power2.inOut',
      onUpdate: () => tube.setDrawRange(0, Math.floor((total * cadre.progres) / 3) * 3),
    });
  };

  // Cartouches de l'accueil et point du cadre d'où part leur trait, projeté dans la fenêtre.
  let cartouches: Cartouches | null = null;
  const groupes: (Object3D | undefined)[] = [];
  const groupe = (k: number) => (groupes[k] ??= store.getState().scene.getObjectByName(`ecran-groupe-${k}`));
  const coin = new Vector3();
  const ancre = (k: number, bas: boolean, versTexte: 1 | -1): Point | null => {
    const dalle = groupe(k);
    if (!dalle) return null;
    if (bas) coin.set(-(DALLE.largeur / 2 + 0.4), -(DALLE.hauteur / 2 + 0.4), 0);
    else coin.set(versTexte * (DALLE.largeur / 2 + 0.4), DALLE.hauteur / 2 + 0.4, 0);
    dalle.localToWorld(coin).project(camera);
    if (coin.z > 1) return null;
    return {
      x: ((coin.x + 1) / 2) * document.documentElement.clientWidth,
      y: ((1 - coin.y) / 2) * innerHeight,
    };
  };
  const survolLisse = textures.ecrans.map(() => 0);

  const store = root.render(<Univers materiaux={materiaux} nuit={nuit} />);

  // Terres émergées : le masque est lu une fois dans un canvas, puis les points du globe sont gardés sur
  // les terres. Sans masque (erreur réseau), le globe reste un océan avec ses lieux et ses arcs.
  const masque = new Image();
  masque.src = textures.masqueTerre;
  void masque
    .decode()
    .then(() => {
      const toile = document.createElement('canvas');
      toile.width = masque.naturalWidth;
      toile.height = masque.naturalHeight;
      const contexte = toile.getContext('2d', { willReadFrequently: true });
      if (!contexte) return;
      contexte.drawImage(masque, 0, 0);
      const { data, width, height } = contexte.getImageData(0, 0, toile.width, toile.height);
      const estTerre = (latitude: number, longitude: number) => {
        const x = Math.min(width - 1, Math.floor(((longitude + 180) / 360) * width));
        const y = Math.min(height - 1, Math.floor(((90 - latitude) / 180) * height));
        return (data[(y * width + x) * 4 + 3] ?? 0) > 127;
      };
      const positions = pointsDesTerres(mobile ? 9000 : 16000, TERRE.rayon * 1.003, estTerre);
      materiaux.terre.points.setAttribute('position', new Float32BufferAttribute(positions, 3));
      materiaux.terre.points.computeBoundingSphere();
    })
    .catch(() => undefined);

  // Page affichée : l'accueil suit le défilement le long de ses sections ; une autre route pose la caméra
  // sur un point de vue fixe ; la visite, qui a sa propre scène, arrête ce monde.
  let page: PageMonde = { arret: true };
  const sections = () => ('sections' in page ? page.sections : []);
  // Parties opaques de l'accueil : le jour, le contact et la part pleine de leurs dégradés (le haut du
  // crépuscule, le bas du lever du jour). Tant qu'elles couvrent tout l'écran, rien n'est dessiné.
  let couvertures: HTMLElement[] = [];
  const mondeCouvert = () => {
    const intervalles = couvertures
      .map((element): [number, number] => {
        const { top, bottom, height } = element.getBoundingClientRect();
        // Part pleine du dégradé : 0,78 par défaut, ou celle que l'élément déclare.
        const plein = height * Number(element.dataset.plein ?? 0.78);
        const sens = element.dataset.couvre;
        return sens === 'haut'
          ? [top, top + plein]
          : sens === 'bas'
            ? [bottom - plein, bottom]
            : [top, bottom];
      })
      .sort((a, b) => a[0] - b[0]);
    let couvert = 0;
    for (const [debut, fin] of intervalles) {
      if (fin <= couvert) continue;
      if (debut > couvert + 1) return false;
      couvert = fin;
      if (couvert >= innerHeight) return true;
    }
    return false;
  };

  // Chemin de la caméra et mesure des sections ; recalculés à chaque redimensionnement.
  let chemin = { positions: new CatmullRomCurve3(), cibles: new CatmullRomCurve3() };
  let mesures: { haut: number; hauteur: number; trajet: number }[] = [];
  const mesurer = () => {
    const portrait = innerWidth < innerHeight;
    const etapes = poses(portrait);
    chemin = {
      positions: new CatmullRomCurve3(
        etapes.map((e) => new Vector3(...e.position)),
        false,
        'centripetal',
      ),
      cibles: new CatmullRomCurve3(
        etapes.map((e) => new Vector3(...e.cible)),
        false,
        'centripetal',
      ),
    };
    mesures = sections().map((section) => ({
      haut: section.getBoundingClientRect().top + scrollY,
      hauteur: section.offsetHeight,
      trajet: Number(section.dataset.trajet ?? 1),
    }));
    pixel.value = dpr * Math.min(innerHeight / 900, 1.4);
  };

  // Pointeur : légère parallaxe de la caméra, amortie, jamais de rebond.
  const pointeur = { x: 0, y: 0 };
  const parallaxe = { x: 0, y: 0 };
  // Écrans cliquables : survolés, ils appellent le pointeur ; cliqués, ils ouvrent l'étude de cas. Un
  // élément interactif du HTML garde toujours la priorité, et le lien « Étude de cas » reste l'accès
  // au clavier.
  const rayon = new Raycaster();
  const ecranVise = new Vector2();
  let survol = -1;
  let viseeAJour = false;
  const surInteractif = (cible: EventTarget | null) =>
    cible instanceof Element && Boolean(cible.closest('a, button, input, textarea, select, summary'));
  const surPointeur = (evenement: PointerEvent) => {
    pointeur.x = (evenement.clientX / innerWidth) * 2 - 1;
    pointeur.y = (evenement.clientY / innerHeight) * 2 - 1;
    ecranVise.set(pointeur.x, -pointeur.y);
    viseeAJour = !surInteractif(evenement.target);
    if (!viseeAJour && survol !== -1) {
      survol = -1;
      document.documentElement.style.cursor = '';
    }
  };
  const viser = () => {
    if (!viseeAJour) return;
    viseeAJour = false;
    const { scene } = store.getState();
    const ecrans = textures.ecrans.map((_, k) => scene.getObjectByName(`ecran-${k}`)).filter((e) => !!e);
    rayon.setFromCamera(ecranVise, camera);
    const touche = rayon.intersectObjects(ecrans, false)[0];
    survol = touche ? Number(touche.object.name.replace('ecran-', '')) : -1;
    document.documentElement.style.cursor = survol === -1 ? '' : 'pointer';
  };
  const surClic = (evenement: MouseEvent) => {
    if (survol === -1 || surInteractif(evenement.target)) return;
    const lien = textures.liens[survol];
    if (lien) naviguer(lien);
  };
  addEventListener('pointermove', surPointeur, { passive: true });
  addEventListener('click', surClic);

  let position = 0;
  const voulue = { position: new Vector3(), cible: new Vector3() };
  const cible = new Vector3();
  const droite = new Vector3();
  const haut = new Vector3(0, 1, 0);
  let precedent = performance.now();
  let premiere = true;
  // Jour, nuit, aube : sur l'accueil, la nuit couvre les îles et l'astéroïde, puis l'aube se lève entre les
  // compétences et le final. Hors accueil, études de cas et compétences restent dans la nuit ; le contact
  // et les autres pages gardent l'aube.
  const nuitVoulue = () => {
    if ('sections' in page) return nuitDuChemin(position, sections().length);
    if ('pose' in page) return page.ecran !== undefined || page.asteroide ? 1 : 0;
    return nuit.value;
  };

  // Astéroïde des compétences : invisible jusqu'à sa chute, jouée une seule fois par visite, quand la caméra
  // arrive à sa station ou sur la page des compétences. Il descend son chemin en décélérant, chauffé à blanc
  // puis refroidi ; sa traînée se résorbe une fois la roche posée, et ses quatre fragments, un par domaine,
  // s'en détachent pour graviter autour. Survoler ou focaliser un domaine dans le texte éclaire son fragment.
  const cheminChute = cheminAsteroide();
  const chute = { t: 0, lancee: false, posee: false, eclosion: 0 };
  const objets: Record<string, Object3D | undefined> = {};
  const objet = (nom: string) => (objets[nom] ??= store.getState().scene.getObjectByName(nom));
  const tomber = () => {
    if (chute.lancee) return;
    chute.lancee = true;
    const roche = objet('asteroide');
    const trainee = objet('trainee');
    if (roche) roche.visible = true;
    if (trainee) trainee.visible = true;
    materiaux.asteroide.roche.emissiveIntensity = 0.7;
    materiaux.asteroide.trainee.uniforms.uOpacite!.value = 1;
    gsap.to(chute, {
      t: 1,
      duration: ASTEROIDE.chute,
      ease: 'power2.out',
      onComplete: () => {
        chute.posee = true;
        gsap.to(materiaux.asteroide.roche, {
          emissiveIntensity: 0,
          duration: ASTEROIDE.refroidissement,
          ease: 'power1.out',
        });
        gsap.to(materiaux.asteroide.trainee.uniforms.uOpacite!, {
          value: 0,
          duration: 1.4,
          ease: 'power1.in',
          onComplete: () => {
            if (trainee) trainee.visible = false;
          },
        });
        gsap.to(materiaux.asteroide.trainee.uniforms.uLongueur!, {
          value: 0.02,
          duration: 1.4,
          ease: 'power1.in',
        });
        gsap.to(chute, { eclosion: 1, duration: 1.3, delay: 0.2, ease: 'power2.out' });
      },
    });
  };
  let domaineActif = -1;
  const surDomaine = (evenement: Event) => {
    const domaine =
      evenement.target instanceof Element ? evenement.target.closest<HTMLElement>('[data-domaine]') : null;
    domaineActif = domaine ? Number(domaine.dataset.domaine) : -1;
  };
  document.addEventListener('pointerover', surDomaine, { passive: true });
  document.addEventListener('focusin', surDomaine);
  const eclats = FRAGMENTS.map(() => 0);
  const animerAsteroide = (dt: number) => {
    if (!chute.lancee) return;
    const roche = objet('asteroide');
    if (!roche) return;
    cheminChute.getPoint(chute.t, roche.position);
    // Posée, la roche respire comme les pierres de l'ouverture ; sa culbute ralentit jusqu'à une rotation lente.
    if (chute.posee) roche.position.y += Math.sin(temps.value * 0.5) * 0.8;
    const vitesse = 0.08 + (1 - chute.t) * 1.6;
    roche.rotation.y += dt * vitesse;
    roche.rotation.x += dt * vitesse * 0.35;
    materiaux.asteroide.trainee.uniforms.uTete!.value = chute.t;
    FRAGMENTS.forEach((fragment, i) => {
      const maillage = objet(`fragment-${i}`);
      if (!maillage) return;
      maillage.visible = chute.eclosion > 0;
      if (!maillage.visible) return;
      const angle = fragment.phase + temps.value * fragment.vitesse;
      const distance = fragment.distance * chute.eclosion;
      maillage.position.set(
        roche.position.x + Math.cos(angle) * distance,
        roche.position.y + Math.sin(angle) * distance * Math.sin(fragment.inclinaison),
        roche.position.z + Math.sin(angle) * distance * Math.cos(fragment.inclinaison),
      );
      maillage.rotation.y += dt * 0.3;
      const eclat = eclats[i]! + ((domaineActif === i ? 1 : 0) - eclats[i]!) * (1 - Math.exp(-dt * 8));
      eclats[i] = eclat;
      maillage.scale.setScalar(chute.eclosion * (1 + eclat * 0.3));
      materiaux.asteroide.fragments[i]!.emissiveIntensity = eclat * 0.9;
    });
  };
  // Point du bord de la roche tourné vers le texte (en dessous d'elle sur téléphone), projeté dans la
  // fenêtre : le trait du cartouche en part une fois la roche posée.
  const bordRoche = new Vector3();
  const lateral = new Vector3();
  // La Terre : les arcs se tracent quand la caméra se pose devant elle ; le trait du cartouche part ensuite
  // de Douala, projeté à l'écran.
  let arcsTraces = 0;
  const pointBase = new Vector3();
  const ancreTerre = (): Point | null => {
    const base = objet('terre-base');
    if (!base || arcsTraces < 1) return null;
    base.getWorldPosition(pointBase).project(camera);
    if (pointBase.z > 1) return null;
    return {
      x: ((pointBase.x + 1) / 2) * document.documentElement.clientWidth,
      y: ((1 - pointBase.y) / 2) * innerHeight,
    };
  };
  const animerTerre = (dt: number) => {
    const rotation = objet('terre-rotation');
    // Une lente oscillation autour de la longitude qui montre Douala, la France et l'Inde.
    if (rotation)
      rotation.rotation.y = (-TERRE.longitudeFace * Math.PI) / 180 + Math.sin(temps.value * 0.15) * 0.14;
    const visible =
      ('sections' in page && Math.abs(position - INDEX_TERRE) < 0.35) ||
      ('pose' in page && page.terre === true);
    arcsTraces = visible ? Math.min(arcsTraces + dt / 1.4, 1) : Math.max(arcsTraces - dt * 2, 0);
    const progres = 1 - Math.pow(1 - arcsTraces, 3);
    for (const tube of materiaux.terre.arcs) {
      const total = tube.index?.count ?? 0;
      tube.setDrawRange(0, Math.floor((total * progres) / 3) * 3);
    }
  };

  const ancreAsteroide = (bas: boolean): Point | null => {
    const roche = objet('asteroide');
    if (!roche || !chute.posee) return null;
    bordRoche.copy(roche.position);
    if (bas) bordRoche.y -= ASTEROIDE.rayon * 1.75;
    else {
      lateral.subVectors(cible, camera.position).cross(haut).normalize();
      bordRoche.addScaledVector(lateral, -ASTEROIDE.rayon * 1.5);
      bordRoche.y += ASTEROIDE.rayon * 0.35;
    }
    bordRoche.project(camera);
    if (bordRoche.z > 1) return null;
    return {
      x: ((bordRoche.x + 1) / 2) * document.documentElement.clientWidth,
      y: ((1 - bordRoche.y) / 2) * innerHeight,
    };
  };

  // Raccord : à chaque changement de page, la caméra part de là où elle est et rejoint son nouveau point
  // de vue d'un seul mouvement amorti, sans rebond. La toute première entrée part du ciel.
  const RACCORD = 2.6;
  const ENTREE = 3.2;
  let raccord = {
    depart: new Vector3(0, 300, 380),
    departCible: new Vector3(0, 40, -300),
    duree: ENTREE,
    ecoule: 0,
  };
  const adoucir = (x: number) => 1 - Math.pow(1 - x, 3);

  // Le monogramme se trace à l'approche du final, ou sur la page de contact.
  let trace = 0;
  const revelerTrace = (dt: number) => {
    if ('sections' in page) {
      const fin = sections().length - 1;
      const x = Math.min(Math.max((position - (fin - 0.9)) / 0.75, 0), 1);
      trace = x * x * (3 - 2 * x);
    } else if ('pose' in page && page.trace) {
      trace = Math.min(trace + dt / 2.2, 1);
    } else {
      trace = Math.max(trace - dt, 0);
    }
    materiaux.trace.materiau.visible = trace > 0;
    for (const tube of materiaux.trace.tubes) {
      const total = tube.index?.count ?? 0;
      tube.setDrawRange(0, Math.floor((total * trace) / 3) * 3);
    }
  };

  const tick = () => {
    const maintenant = performance.now();
    const dt = Math.min((maintenant - precedent) / 1000, 0.1);
    precedent = maintenant;
    temps.value += dt;
    nuit.value += (nuitVoulue() - nuit.value) * (1 - Math.exp(-dt * 2.5));
    parallaxe.x += (pointeur.x - parallaxe.x) * (1 - Math.exp(-dt * 3));
    parallaxe.y += (pointeur.y - parallaxe.y) * (1 - Math.exp(-dt * 3));

    if ('sections' in page) {
      // Amortissement exponentiel : la caméra rejoint le défilement sans dépassement.
      position += (progression(scrollY, mesures, innerHeight) - position) * (1 - Math.exp(-dt * 4.5));
      const t = Math.min(Math.max(position / (sections().length - 1), 0), 1);
      chemin.positions.getPoint(t, voulue.position);
      chemin.cibles.getPoint(t, voulue.cible);
      chargerEcrans(position);
    } else if ('pose' in page) {
      voulue.position.set(...page.pose.position);
      voulue.cible.set(...page.pose.cible);
      if (page.ecran !== undefined) chargerEcrans(page.ecran + PREMIERE_ILE);
    }

    if (raccord.ecoule < raccord.duree) {
      raccord.ecoule += dt;
      const e = adoucir(Math.min(raccord.ecoule / raccord.duree, 1));
      camera.position.lerpVectors(raccord.depart, voulue.position, e);
      cible.lerpVectors(raccord.departCible, voulue.cible, e);
    } else {
      camera.position.copy(voulue.position);
      cible.copy(voulue.cible);
    }
    revelerTrace(dt);
    droite.subVectors(cible, camera.position).cross(haut).normalize();
    camera.position.addScaledVector(droite, parallaxe.x * 2.4);
    camera.position.y -= parallaxe.y * 1.6;
    camera.lookAt(cible);
    camera.updateMatrixWorld();
    cameraMonde.value.copy(camera.position);
    viser();

    // Station posée : la caméra est presque arrivée devant une île. Son écran se matérialise dès
    // l'approche ; son cartouche se lève à l'arrivée et reçoit le trait du cadre.
    if ('sections' in page) {
      const proche = Math.round(position);
      const ileProche = proche - PREMIERE_ILE;
      if (Math.abs(position - proche) < 0.5 && ileProche >= 0 && ileProche < textures.ecrans.length) {
        reveler(ileProche);
      }
      // La roche ne tombe que quand la caméra est presque posée : la chute est vue entière.
      if (proche === INDEX_COMPETENCES && Math.abs(position - proche) < 0.2) tomber();
      // Le cartouche attend que la caméra se pose : il se lève dans le dernier instant de l'arrivée.
      const posee = Math.abs(position - proche) < 0.15 ? proche : -1;
      cartouches?.activer(posee);
      const focus = cartouches?.focalisee() ?? -1;
      const indexSection = focus !== -1 ? focus : posee;
      const station = indexSection - PREMIERE_ILE;
      const bas = innerWidth < 768;
      const section = sections()[indexSection];
      // Le trait ne part du cadre qu'une fois le cadre entièrement tracé ; de la roche, qu'une fois posée.
      const ancreStation =
        station >= 0 && station < textures.ecrans.length
          ? tours[station]!.progres >= 1
            ? ancre(station, bas, ILES[station]!.cote === -1 ? 1 : -1)
            : null
          : indexSection === INDEX_COMPETENCES
            ? ancreAsteroide(bas)
            : indexSection === INDEX_TERRE
              ? ancreTerre()
              : null;
      cartouches?.relier(
        ancreStation,
        bas ? 'bas' : section?.dataset.panneau === 'gauche' ? 'gauche' : 'droite',
      );
    } else if ('pose' in page && page.ecran !== undefined) {
      // Étude de cas : l'écran, vu de face, tient la droite du cadre ; le cartouche est à sa gauche.
      reveler(page.ecran);
      const bas = innerWidth < 768;
      cartouches?.relier(
        tours[page.ecran]!.progres >= 1 ? ancre(page.ecran, bas, -1) : null,
        bas ? 'bas' : 'gauche',
      );
    } else if ('pose' in page && page.asteroide) {
      // Compétences : la roche tombe quand la caméra est presque posée, puis le trait rejoint le texte.
      if (raccord.ecoule >= raccord.duree * 0.65) tomber();
      const bas = innerWidth < 768;
      cartouches?.relier(ancreAsteroide(bas), bas ? 'bas' : 'gauche');
    }
    survolLisse.forEach((valeur, k) => {
      const voulu = survol === k ? 1 : 0;
      const suivant = valeur + (voulu - valeur) * (1 - Math.exp(-dt * 8));
      survolLisse[k] = suivant;
      materiaux.ecrans[k]!.uniforms.uSurvol!.value = suivant;
      groupe(k)?.scale.setScalar(1 + suivant * 0.03);
    });

    animerAsteroide(dt);
    animerTerre(dt);
    if (!premiere && 'sections' in page && mondeCouvert()) return;
    advance(maintenant);
    if (premiere) {
      premiere = false;
      premierCadreRendu = true;
      progres?.(0.28, 'Premier horizon rendu');
      signalerPret();
    }
  };
  gsap.ticker.lagSmoothing(0);

  // Fenêtre redimensionnée : nouvelle taille et nouveau chemin. Page redimensionnée (polices, images,
  // passage au monde actif) : nouvelles mesures des sections.
  const surFenetre = () => {
    void root.configure({ ...configuration, size: taille() }).then(mesurer);
  };
  addEventListener('resize', surFenetre);
  const redimensionner = new ResizeObserver(mesurer);
  redimensionner.observe(document.body);

  const definirPage = (suivante: PageMonde) => {
    const etaitArrete = 'arret' in page;
    if (!premiere) {
      // La caméra repart de sa pose réelle, parallaxe comprise.
      raccord = {
        depart: camera.position.clone(),
        departCible: cible.clone(),
        duree: RACCORD,
        ecoule: 0,
      };
    } else if ('sections' in suivante) {
      // Sur l'accueil, le jour couvre la descente depuis le ciel : la caméra est déjà posée.
      raccord.ecoule = raccord.duree;
    } else if (!('sections' in suivante)) {
      raccord.duree = RACCORD;
    }
    page = suivante;
    cartouches?.detruire();
    if ('sections' in page) cartouches = animerCartouches(page.sections, trait);
    else if ('pose' in page && page.cartouche) {
      // Hors accueil, le cartouche se lève dès l'arrivée sur la page, pendant le vol de la caméra.
      cartouches = animerCartouches([page.cartouche], trait);
      cartouches.activer(0);
    } else cartouches = null;
    couvertures = 'sections' in page ? [...document.querySelectorAll<HTMLElement>('[data-couvre]')] : [];
    mesurer();
    if ('sections' in page) position = progression(scrollY, mesures, innerHeight);
    if (premiere) nuit.value = nuitVoulue();
    if ('arret' in page) gsap.ticker.remove(tick);
    else if (etaitArrete) {
      precedent = performance.now();
      gsap.ticker.add(tick);
    }
  };

  return {
    definirPage,
    detruire() {
      gsap.ticker.remove(tick);
      removeEventListener('pointermove', surPointeur);
      removeEventListener('click', surClic);
      document.removeEventListener('pointerover', surDomaine);
      document.removeEventListener('focusin', surDomaine);
      document.documentElement.style.cursor = '';
      redimensionner.disconnect();
      removeEventListener('resize', surFenetre);
      cartouches?.detruire();
      gsap.killTweensOf([
        ...materiaux.ecrans.map((materiau) => materiau.uniforms.uRevele),
        ...tours,
        chute,
        materiaux.asteroide.roche,
        materiaux.asteroide.trainee.uniforms.uOpacite,
        materiaux.asteroide.trainee.uniforms.uLongueur,
      ]);
      root.unmount();
      cartes.forEach((carte) => carte.dispose());
      const { ecrans, cadres, corps, trace, asteroide, terre, ...shaders } = materiaux;
      terre.points.dispose();
      terre.arcs.forEach((tube) => tube.dispose());
      [terre.pointsMateriau, terre.ocean, terre.marqueur, terre.arcMateriau].forEach((m) => m.dispose());
      asteroide.roche.dispose();
      asteroide.trainee.dispose();
      asteroide.fragments.forEach((materiau) => materiau.dispose());
      Object.values(shaders).forEach((materiau) => materiau.dispose());
      ecrans.forEach((materiau) => materiau.dispose());
      cadres.tubes.forEach((tube) => tube.dispose());
      cadres.materiau.dispose();
      corps.forEach(({ materiau, anneau }) => [materiau, anneau].forEach((m) => m?.dispose()));
      trace.tubes.forEach((tube) => tube.dispose());
      trace.materiau.dispose();
    },
  };
}
