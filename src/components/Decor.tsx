"use client";

import { useState } from "react";
import Image from "next/image";

interface DecorProps {
  /** 1–4 → /public/decor/ImagenDecoracion{n}.jpeg */
  n: 1 | 2 | 3 | 4;
  className?: string;
  /** Atributo `sizes` de next/image (ancho aproximado en pantalla) */
  sizes: string;
  flip?: boolean;
  priority?: boolean;
  /** Desvanece la esquina inferior derecha (oculta el ruido de la imagen 1) */
  fade?: boolean;
}

const FADE = "radial-gradient(ellipse 140% 170% at 0% 0%, #000 50%, transparent 85%)";

/**
 * Ilustración decorativa con fondo blanco.
 * `mix-blend-multiply` funde el blanco con el fondo marfil/champagne.
 * IMPORTANTE: no la pongas dentro de elementos con transform/opacity
 * (p. ej. <Reveal>), porque aíslan el blend y reaparece el recuadro blanco.
 */
export function Decor({ n, className = "", sizes, flip = false, priority = false, fade = false }: DecorProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return null; // si el archivo no existe, simplemente no se muestra

  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <Image
        src={`/decor/ImagenDecoracion${n}.jpeg`}
        alt=""
        width={0}
        height={0}
        sizes={sizes}
        priority={priority}
        draggable={false}
        onError={() => setFailed(true)}
        className={`h-auto w-full mix-blend-multiply ${flip ? "-scale-x-100" : ""}`}
        style={fade ? { WebkitMaskImage: FADE, maskImage: FADE } : undefined}
      />
    </div>
  );
}
