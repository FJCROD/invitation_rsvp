"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import type { GalleryPhoto } from "@/lib/types";

const RATIOS = ["aspect-[3/4]", "aspect-square", "aspect-[4/5]", "aspect-[4/3]", "aspect-[3/4]", "aspect-square"];

/** Imagen con respaldo elegante si la URL no carga. */
function Photo({ photo, className = "", eager = false }: { photo: GalleryPhoto; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-champagne ${className}`} role="img" aria-label={photo.alt_text || "Foto"}>
        <span className="font-display text-3xl italic text-sand">&amp;</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.image_url}
      alt={photo.alt_text || photo.caption || "Foto de los novios"}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [active, setActive] = useState<number | null>(null);
  const count = photos.length;

  const close = useCallback(() => setActive(null), []);
  const next = useCallback(() => setActive((i) => (i === null ? i : (i + 1) % count)), [count]);
  const prev = useCallback(() => setActive((i) => (i === null ? i : (i - 1 + count) % count)), [count]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [active, close, next, prev]);

  if (!count) return null;
  const current = active !== null ? photos[active] : null;

  return (
    <Section id="galeria" tone="champagne">
      <SectionHeading eyebrow="Momentos" title="Nuestra historia" 
      intro="La vida y Dios nos regalaron la dicha de encontrarnos, caminar juntos y descubrir que nuestro mejor lugar es el uno al lado del otro. Hoy, con el corazón lleno de gratitud y rodeados del amor de nuestras familias, hemos decidido unir nuestras vidas para siempre frente al altar. Queremos que seas parte de este momento tan especial, que nos acompañes con tu presencia y tus oraciones para celebrar el inicio de nuestra propia familia."
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {photos.map((photo, i) => (
          <Reveal key={photo.id} delay={(i % 3) * 0.08}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Ampliar foto ${i + 1} de ${count}`}
              className="group relative block w-full overflow-hidden border border-sand bg-ivory p-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive md:p-2"
            >
              <div className="overflow-hidden">
                <Photo
                  photo={photo}
                  className="aspect-[3/4] w-full transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                />
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      <AnimatePresence>
        {current && active !== null && (
          <motion.div
            key="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Galería de fotos"
            className="fixed inset-0 z-[90] flex items-center justify-center bg-coffee/95 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center text-ivory/90 transition-colors hover:text-ivory"
            >
              <X size={24} strokeWidth={1.2} />
            </button>

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); prev(); }}
                  aria-label="Foto anterior"
                  className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-ivory/90 transition-colors hover:text-ivory md:left-6"
                >
                  <ChevronLeft size={30} strokeWidth={1.1} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); next(); }}
                  aria-label="Foto siguiente"
                  className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-ivory/90 transition-colors hover:text-ivory md:right-6"
                >
                  <ChevronRight size={30} strokeWidth={1.1} />
                </button>
              </>
            )}

            <motion.figure
              key={current.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="flex max-h-full max-w-4xl flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <Photo photo={current} eager className="max-h-[78vh] w-auto max-w-full min-h-[40vh] min-w-[60vw] md:min-w-0" />
              <figcaption className="mt-4 text-center text-[0.7rem] uppercase tracking-wideish text-sand">
                {current.caption ? `${current.caption} · ` : ""}
                {active + 1} / {count}
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  );
}
