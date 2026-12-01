import { useEffect, useRef, useState } from "react";

/** Un calque découpé de l'illustration (fruit, bulles, ombre).
 *  depth : 0 = immobile, 1 = suit franchement la souris. float : il flotte tout seul. */
export type VisualLayer = {
  src: string;
  depth: number;
  float?: { durationSeconds: number; delaySeconds: number };
};

type Props = {
  variant: "peach" | "berry";
  layers?: VisualLayer[];
  className?: string;
};

/** Visuel d'ambiance : l'illustration découpée en calques qui bougent chacun à leur rythme,
 *  ou un dessin de secours en CSS si on ne lui donne pas de calques. */
export default function Visual({ variant, layers, className = "" }: Props) {
  const visualRef = useRef<HTMLDivElement>(null);
  const [layersOk, setLayersOk] = useState(Boolean(layers?.length));
  const [layersReady, setLayersReady] = useState(false);

  // Les calques apparaissent ensemble, en fondu, une fois tous chargés : pas d'image qui arrive à moitié.
  useEffect(() => {
    if (!layers?.length) return;
    let cancelled = false;
    const decoding = layers.map((layer) => {
      const image = new Image();
      image.src = layer.src;
      return image.decode();
    });
    Promise.all(decoding)
      .then(() => !cancelled && setLayersReady(true))
      .catch(() => !cancelled && setLayersOk(false));
    return () => {
      cancelled = true;
    };
  }, [layers]);

  // Parallaxe : la position de la souris et le défilement passent en variables CSS,
  // sans faire réafficher React à chaque mouvement.
  useEffect(() => {
    const visual = visualRef.current;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!visual || !layersOk || reduceMotion) return;

    function followPointer(event: PointerEvent) {
      const pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      const pointerY = (event.clientY / window.innerHeight) * 2 - 1;
      visual!.style.setProperty("--pointer-x", pointerX.toFixed(3));
      visual!.style.setProperty("--pointer-y", pointerY.toFixed(3));
    }
    function followScroll() {
      visual!.style.setProperty("--scroll-y", String(window.scrollY));
    }

    window.addEventListener("pointermove", followPointer);
    window.addEventListener("scroll", followScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", followPointer);
      window.removeEventListener("scroll", followScroll);
    };
  }, [layersOk]);

  if (layers && layersOk) {
    return (
      <div
        ref={visualRef}
        className={`visual visual-${variant} visual-layered${layersReady ? " is-ready" : ""} ${className}`}
        aria-hidden="true"
      >
        {layers.map((layer) => (
          <div
            key={layer.src}
            className="visual-layer"
            style={{ "--depth": layer.depth } as React.CSSProperties}
          >
            <img
              className={`visual-image${layer.float ? " is-floating" : ""}`}
              src={layer.src}
              alt=""
              style={
                layer.float
                  ? ({
                      "--float-duration": `${layer.float.durationSeconds}s`,
                      "--float-delay": `${layer.float.delaySeconds}s`,
                    } as React.CSSProperties)
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`visual visual-${variant} ${className}`} aria-hidden="true">
      <span className="veil veil-1" />
      <span className="veil veil-2" />
      <span className="fruit fruit-1" />
      <span className="fruit fruit-2" />
      <span className="drop drop-1" />
      <span className="drop drop-2" />
      <span className="drop drop-3" />
      <span className="drop drop-4" />
    </div>
  );
}
