import type { StyleSpecification, ExpressionSpecification } from "maplibre-gl";

/** Cambia aquí los colores de tu marca. */
export const colores = {
  fondo: "#F8F4EC",
  agua: "#AFC8C6",
  parque: "#CFD6B9",
  edificio: "#EDE5D6",
  calle: "#FFFFFF",
  avenida: "#EBD3A8",
  borde: "#DDD0BA",
  texto: "#3B342C",
  textoAgua: "#2F5557",
  textoParque: "#4C5A34",
};

export interface Fuentes {
  titulo: string; // nombre de familia CSS
  cuerpo: string;
}

const nombre: ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name"]];
const ancho = (z12: number, z18: number): ExpressionSpecification => [
  "interpolate", ["exponential", 1.5], ["zoom"], 12, z12, 18, z18,
];
const principales: ExpressionSpecification = [
  "match", ["get", "class"], ["motorway", "trunk", "primary", "secondary"], true, false,
];
const menores: ExpressionSpecification = [
  "match", ["get", "class"], ["tertiary", "minor", "service"], true, false,
];
const halo = { "text-halo-color": colores.fondo, "text-halo-width": 1.5 };

/**
 * Sin la propiedad `glyphs`, MapLibre (5.11+) dibuja las etiquetas
 * con las fuentes web ya cargadas en la página.
 */
export function crearEstilo({ titulo, cuerpo }: Fuentes): StyleSpecification {
  return {
    version: 8,
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    },
    layers: [
      { id: "fondo", type: "background", paint: { "background-color": colores.fondo } },
      {
        id: "vegetacion", type: "fill", source: "omt", "source-layer": "landcover",
        filter: ["match", ["get", "class"], ["grass", "wood"], true, false],
        paint: { "fill-color": colores.parque, "fill-opacity": 0.6 },
      },
      {
        id: "parques", type: "fill", source: "omt", "source-layer": "park",
        paint: { "fill-color": colores.parque },
      },
      {
        id: "agua", type: "fill", source: "omt", "source-layer": "water",
        paint: { "fill-color": colores.agua },
      },
      {
        id: "rios", type: "line", source: "omt", "source-layer": "waterway",
        paint: { "line-color": colores.agua, "line-width": ancho(1, 6) },
      },
      {
        id: "edificios", type: "fill", source: "omt", "source-layer": "building", minzoom: 14,
        paint: { "fill-color": colores.edificio },
      },
      {
        id: "calles-borde", type: "line", source: "omt", "source-layer": "transportation",
        filter: menores,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colores.borde, "line-width": ancho(1.5, 18) },
      },
      {
        id: "calles", type: "line", source: "omt", "source-layer": "transportation",
        filter: menores,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colores.calle, "line-width": ancho(0.8, 15) },
      },
      {
        id: "avenidas-borde", type: "line", source: "omt", "source-layer": "transportation",
        filter: principales,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colores.borde, "line-width": ancho(4, 26) },
      },
      {
        id: "avenidas", type: "line", source: "omt", "source-layer": "transportation",
        filter: principales,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": colores.avenida, "line-width": ancho(2.5, 22) },
      },
      {
        id: "nombre-calles", type: "symbol", source: "omt", "source-layer": "transportation_name",
        minzoom: 13,
        layout: {
          "symbol-placement": "line", "text-field": nombre,
          "text-font": [cuerpo], "text-size": 12,
        },
        paint: { "text-color": colores.texto, ...halo },
      },
      {
        id: "nombre-agua", type: "symbol", source: "omt", "source-layer": "water_name",
        layout: { "text-field": nombre, "text-font": [titulo], "text-size": 16, "text-letter-spacing": 0.08 },
        paint: { "text-color": colores.textoAgua, ...halo },
      },
      {
        id: "nombre-parques", type: "symbol", source: "omt", "source-layer": "poi", minzoom: 13,
        filter: ["==", ["get", "class"], "park"],
        layout: { "text-field": nombre, "text-font": [titulo], "text-size": 15, "text-max-width": 8 },
        paint: { "text-color": colores.textoParque, ...halo },
      },
      {
        id: "nombre-lugares", type: "symbol", source: "omt", "source-layer": "place",
        filter: ["match", ["get", "class"], ["city", "town", "suburb", "neighbourhood"], true, false],
        layout: { "text-field": nombre, "text-font": [titulo], "text-size": 18, "text-max-width": 8 },
        paint: { "text-color": colores.texto, ...halo },
      },
    ],
  };
}
