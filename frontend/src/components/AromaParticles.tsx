import { useEffect, useRef } from "react";

type Props = {
  /** Les couleurs du profil sensoriel : les particules les reprennent. */
  colors: string[];
  /** Umi réfléchit : les particules arrivent de loin et sont aspirées par la bulle. */
  thinking: boolean;
  /** Change à chaque nouvelle note repérée : la bulle libère une gerbe de particules. */
  burstKey: number;
  /** La couleur de la gerbe (celle de la dernière note repérée). */
  burstColor: string | null;
};

/** Taille du canevas, en pixels CSS : centré sur la bulle. */
const CANVAS_SIZE = 420;
/** Rayon de la bulle, à peu près : les particules naissent ou meurent à cette distance. */
const BUBBLE_RADIUS = 58;
const BURST_COUNT = 34;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  life: number;
  /** Aspirée vers la bulle (réflexion) ou libre (effervescence, gerbe). */
  inward: boolean;
};

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Les « molécules d'arôme » autour de la bulle sensorielle. Purement décoratif. */
export default function AromaParticles({
  colors,
  thinking,
  burstKey,
  burstColor,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  // Lus à chaque image par la boucle, sans la relancer.
  const colorsRef = useRef(colors);
  const thinkingRef = useRef(thinking);

  useEffect(() => {
    colorsRef.current = colors;
    thinkingRef.current = thinking;
  }, [colors, thinking]);

  // La gerbe : une nouvelle note vient d'être repérée.
  const previousBurstKey = useRef(burstKey);
  useEffect(() => {
    if (burstKey === previousBurstKey.current) return;
    previousBurstKey.current = burstKey;
    const color = burstColor ?? colorsRef.current[0];
    for (let index = 0; index < BURST_COUNT; index++) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(1.2, 3.4);
      particlesRef.current.push({
        x: Math.cos(angle) * BUBBLE_RADIUS,
        y: Math.sin(angle) * BUBBLE_RADIUS,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: randomBetween(2, 5),
        color: index % 3 === 0 ? pick(colorsRef.current) : color,
        age: 0,
        life: randomBetween(50, 90),
        inward: false,
      });
    }
  }, [burstKey, burstColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_SIZE * pixelRatio;
    canvas.height = CANVAS_SIZE * pixelRatio;
    context.scale(pixelRatio, pixelRatio);

    let frameId = 0;
    let frame = 0;

    function spawn() {
      const isThinking = thinkingRef.current;
      if (isThinking) {
        // Elles arrivent de tout autour et filent vers la bulle.
        const angle = randomBetween(0, Math.PI * 2);
        const distance = randomBetween(120, 165);
        particlesRef.current.push({
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          vx: 0,
          vy: 0,
          size: randomBetween(1.8, 4),
          color: pick(colorsRef.current),
          age: 0,
          life: 140,
          inward: true,
        });
      } else {
        // Effervescence : quelques bulles qui s'échappent et montent doucement.
        const angle = randomBetween(-Math.PI, 0);
        particlesRef.current.push({
          x: Math.cos(angle) * (BUBBLE_RADIUS - 6),
          y: Math.sin(angle) * (BUBBLE_RADIUS - 6),
          vx: Math.cos(angle) * 0.35,
          vy: randomBetween(-0.7, -0.35),
          size: randomBetween(1.5, 3.5),
          color: pick(colorsRef.current),
          age: 0,
          life: randomBetween(90, 150),
          inward: false,
        });
      }
    }

    function tick() {
      frame += 1;
      const spawnEvery = thinkingRef.current ? 2 : 9;
      if (frame % spawnEvery === 0) spawn();

      context!.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const center = CANVAS_SIZE / 2;

      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.age += 1;
        if (particle.inward) {
          const distance = Math.hypot(particle.x, particle.y);
          if (distance < BUBBLE_RADIUS - 4) return false;
          // Attirées de plus en plus vite, en tournant un peu : un tourbillon.
          const pull = 0.9 + (170 - distance) * 0.035;
          particle.vx =
            (-particle.x / distance) * pull + (particle.y / distance) * 0.6;
          particle.vy =
            (-particle.y / distance) * pull - (particle.x / distance) * 0.6;
        } else {
          particle.vx *= 0.97;
          particle.vy *= 0.97;
        }
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.age > particle.life) return false;

        const fadeIn = Math.min(particle.age / 12, 1);
        const fadeOut = Math.min((particle.life - particle.age) / 30, 1);
        context!.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut)) * 0.85;
        context!.fillStyle = particle.color;
        context!.shadowColor = particle.color;
        context!.shadowBlur = 8;
        context!.beginPath();
        context!.arc(
          center + particle.x,
          center + particle.y,
          particle.size,
          0,
          Math.PI * 2,
        );
        context!.fill();
        return true;
      });

      frameId = requestAnimationFrame(tick);
    }
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="aroma-particles"
      style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
      aria-hidden="true"
    />
  );
}
