import type { Categoria } from "./eventos-types";
import { CERROS, paletaDe } from "./paletas";

export const enDatos = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;

/** El mismo paisaje de la página de la carrera, en vertical. */
export function fondoVertical(deporte: Categoria, /** Safari necesita la medida para dibujarlo en un lienzo. */ conMedida = false): string {
  const p = paletaDe(deporte);
  return enDatos(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"${conMedida ? ' width="1080" height="1920"' : ""}><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${p.cielo.map((c, i) => `<stop offset="${[0, 0.35, 0.65, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient><radialGradient id="o"><stop stop-color="rgb(${p.sol})"/><stop offset=".35" stop-color="rgb(${p.sol})" stop-opacity=".6"/><stop offset="1" stop-color="rgb(${p.sol})" stop-opacity="0"/></radialGradient>${p.cerros.map(([a, b], i) => `<linearGradient id="c${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}</defs>`
    + `<rect width="1080" height="1920" fill="url(#s)"/><circle cx="760" cy="1150" r="440" fill="url(#o)"/><g transform="translate(-260 1290) scale(1 1.13)">${CERROS.map((d, i) => `<path fill="url(#c${i})" d="${d}"/>`).join("")}</g></svg>`);
}
