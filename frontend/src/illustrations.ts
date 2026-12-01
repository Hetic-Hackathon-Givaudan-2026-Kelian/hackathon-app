import type { VisualLayer } from "./components/Visual";

/** L'illustration de l'accueil découpée : l'orange et les bulles ne bougent pas à la même vitesse. */
export const HERO_LAYERS: VisualLayer[] = [
  { src: "/images/hero-shadow.webp", depth: 0 },
  {
    src: "/images/hero-orange.webp",
    depth: 0.5,
    float: { durationSeconds: 9, delaySeconds: 0 },
  },
  {
    src: "/images/hero-bubbles.webp",
    depth: 1.3,
    float: { durationSeconds: 6, delaySeconds: -2 },
  },
];

/** L'illustration de la connexion découpée : chaque fruit flotte à son propre rythme. */
export const LOGIN_LAYERS: VisualLayer[] = [
  { src: "/images/login-shadow.webp", depth: 0 },
  {
    src: "/images/login-raspberry.webp",
    depth: 0.6,
    float: { durationSeconds: 7, delaySeconds: 0 },
  },
  {
    src: "/images/login-lychee.webp",
    depth: 0.4,
    float: { durationSeconds: 8.5, delaySeconds: -3 },
  },
  {
    src: "/images/login-bubbles.webp",
    depth: 1.2,
    float: { durationSeconds: 5.5, delaySeconds: -1 },
  },
];

/** Charge les images à l'avance, pour qu'elles soient prêtes quand l'écran s'ouvre. */
export function preloadLayers(layers: VisualLayer[]): void {
  for (const layer of layers) {
    const image = new Image();
    image.src = layer.src;
  }
}
