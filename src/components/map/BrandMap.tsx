"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapaLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { crearEstilo } from "./brandStyle";
import "./brand-map.css";

interface Props {
  nombre: string;
  direccion: string;
  horario: string;
  foto: string | null;
  latitud: number;
  longitud: number;
}

/** next/font puede renombrar la familia; se lee de la variable CSS. */
function familia(variable: string, respaldo: string) {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(variable);
  return valor.split(",")[0].replace(/["']/g, "").trim() || respaldo;
}

function crear(etiqueta: string, clase: string, texto?: string) {
  const el = document.createElement(etiqueta);
  el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

export default function BrandMap({ nombre, direccion, horario, foto: fotoUrl, latitud, longitud }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const nodo = contenedor.current;
    if (!nodo) return;
    let mapa: MapaLibre | undefined;
    let observador: IntersectionObserver | undefined;
    let cancelado = false;

    (async () => {
      const { default: maplibregl } = await import("maplibre-gl");
      const titulo = familia("--font-display", "serif");
      const cuerpo = familia("--font-body", "sans-serif");

      // Carga las fuentes antes de que MapLibre dibuje el texto.
      await Promise.allSettled([
        document.fonts.load(`400 48px "${titulo}"`),
        document.fonts.load(`400 48px "${cuerpo}"`),
      ]);
      if (cancelado) return;

      mapa = new maplibregl.Map({
        container: nodo,
        style: crearEstilo({ titulo, cuerpo }),
        center: [longitud, latitud],
        zoom: 15,
        attributionControl: { compact: false }, // OpenStreetMap siempre visible
        cooperativeGestures: true, // no atrapa el scroll de la página
        dragRotate: false,
        pitchWithRotate: false,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + scroll para acercar el mapa",
          "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + scroll para acercar el mapa",
          "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
        },
      });
      mapa.panBy([0, -70], { duration: 0 }); // deja espacio a la tarjeta sobre el pin
      mapa.touchZoomRotate.disableRotation();
      mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      const tarjeta = crear("div", "tarjeta");
      tarjeta.append(
        crear("h3", "tarjeta-nombre", nombre),
        crear("p", "", direccion),
        crear("p", "", horario),
      );
      const popup = new maplibregl.Popup({ offset: 76, maxWidth: "260px", focusAfterOpen: false })
        .setDOMContent(tarjeta);

      // MapLibre mueve el elemento exterior; el rebote se anima en el interior.
      const pin = crear("div", "pin");
      pin.setAttribute("role", "button");
      pin.setAttribute("tabindex", "0");
      pin.setAttribute("aria-label", `Ver dirección y horario de ${nombre}`);
      const cuerpoPin = crear("div", "pin-cuerpo");
      const foto = crear("div", "pin-foto");
      if (fotoUrl) foto.style.backgroundImage = `url(${JSON.stringify(fotoUrl)})`;
      cuerpoPin.append(foto);
      pin.append(cuerpoPin);

      const marcador = new maplibregl.Marker({ element: pin, anchor: "bottom" })
        .setLngLat([longitud, latitud])
        .setPopup(popup)
        .addTo(mapa);

      // Cae cuando el mapa entra en pantalla y luego abre la tarjeta.
      const abrir = () => {
        if (!popup.isOpen()) marcador.togglePopup();
      };
      observador = new IntersectionObserver(
        ([entrada]) => {
          if (!entrada.isIntersecting) return;
          observador?.disconnect();
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            pin.classList.add("visible");
            abrir();
            return;
          }
          cuerpoPin.addEventListener("animationend", abrir, { once: true });
          pin.classList.add("visible", "cae");
        },
        { threshold: 0.5 },
      );
      observador.observe(nodo);
    })().catch(() => setError(true));

    return () => {
      cancelado = true;
      observador?.disconnect();
      mapa?.remove();
    };
  }, [nombre, direccion, horario, fotoUrl, latitud, longitud]);

  return (
    <div className="mapa-marca">
      {error ? (
        <p className="mapa-error">
          No pudimos cargar el mapa. Nuestra dirección: {direccion}
        </p>
      ) : (
        <div ref={contenedor} className="mapa-lienzo" />
      )}
    </div>
  );
}
