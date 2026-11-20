"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import type { WeddingSettings } from "@/lib/types";

interface ShellProps {
  settings: WeddingSettings;
  children: React.ReactNode;
}

/**
 * Cortina de entrada + reproductor flotante.
 * El audio se inicia dentro del manejador del click del botón "Abrir invitación",
 * que es la interacción del usuario que los navegadores móviles exigen.
 */
export function InvitationShell({ settings, children }: ShellProps) {
  const [entered, setEntered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const hasAudio = Boolean(settings.song_url?.trim()) && !audioFailed;

  // Bloquea el scroll mientras la cortina está cerrada
  useEffect(() => {
    document.body.style.overflow = entered ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [entered]);

  const enter = async () => {
    setEntered(true);
    const audio = audioRef.current;
    if (!audio || !hasAudio) return;
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {settings.song_url?.trim() ? (
        <audio
          ref={audioRef}
          src={settings.song_url}
          loop
          preload="none"
          onError={() => {
            setAudioFailed(true);
            setPlaying(false);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      ) : null}

      {children}

      {/* Cortina de entrada */}
      <AnimatePresence>
        {!entered && (
          <motion.div
            key="curtain"
            className="fixed inset-0 z-[100] flex items-center justify-center"
            exit={{ transition: { duration: 1.4 } }}
            role="dialog"
            aria-modal="true"
            aria-label="Abrir invitación"
          >
            <motion.div
              className="absolute inset-y-0 left-0 w-1/2 border-r border-sand bg-champagne"
              exit={{ x: "-100%" }}
              transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }}
            />
            <motion.div
              className="absolute inset-y-0 right-0 w-1/2 border-l border-sand bg-champagne"
              exit={{ x: "100%" }}
              transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }}
            />

            <motion.div
              className="relative z-10 flex flex-col items-center px-8 text-center"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.5 } }}
              transition={{ duration: 1.1, delay: 0.2 }}
            >
              <p className="eyebrow mb-8">Estás invitado</p>
              <p className="font-display text-6xl font-light italic tracking-wide text-coffee md:text-7xl">
                {settings.monogram}
              </p>
              <div className="my-8 h-px w-16 bg-olive/60" />
              <p className="mb-10 max-w-xs font-display text-xl italic text-coffee/80">
                {settings.partner_one} &amp; {settings.partner_two}
              </p>
              <button type="button" onClick={enter} className="btn-primary">
                Abrir invitación
              </button>
              {hasAudio ? (
                <p className="mt-6 text-[0.65rem] uppercase tracking-wideish text-taupe">
                  Con música · sube el volumen
                </p>
              ) : null}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reproductor flotante */}
      <AnimatePresence>
        {entered && hasAudio && (
          <motion.button
            key="player"
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pausar música" : "Reproducir música"}
            aria-pressed={playing}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="fixed bottom-4 right-4 z-50 flex items-center gap-3 border border-sand bg-ivory/90 py-2 pl-3 pr-4 text-coffee shadow-sm backdrop-blur transition-colors hover:border-olive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-olive/50 text-olive">
              {playing ? <Pause size={12} /> : <Play size={12} className="translate-x-px" />}
            </span>
            <span className={`flex h-4 items-end gap-[3px] ${playing ? "" : "eq-paused"}`} aria-hidden="true">
              {[0, 0.25, 0.5, 0.15].map((d, i) => (
                <span
                  key={i}
                  className="eq-bar block h-full w-[2px] bg-olive"
                  style={{ animationDelay: `${d}s` }}
                />
              ))}
            </span>
            <span className="text-[0.62rem] uppercase tracking-wideish">{settings.song_title}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
