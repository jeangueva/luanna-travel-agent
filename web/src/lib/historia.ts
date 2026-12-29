import type { Categoria } from "./eventos-types";
import { INTER_TIGHT } from "./fuente-imagen";
import { CERROS, paletaDe } from "./paletas";

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
export const enDatos = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;
/** 1080×1920, el tamaño de las historias. */
export const HISTORIA = () => ({ width: 1080, height: 1920, fonts: ([400, 500] as const).map((weight) => ({ name: "Inter Tight", data: bytes(INTER_TIGHT[weight]), weight, style: "normal" as const })) });

/** El mismo paisaje de la página de la carrera, en vertical. */
export function fondoVertical(deporte: Categoria): string {
  const p = paletaDe(deporte);
  return enDatos(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${p.cielo.map((c, i) => `<stop offset="${[0, 0.35, 0.65, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient><radialGradient id="o"><stop stop-color="rgb(${p.sol})"/><stop offset=".35" stop-color="rgb(${p.sol})" stop-opacity=".6"/><stop offset="1" stop-color="rgb(${p.sol})" stop-opacity="0"/></radialGradient>${p.cerros.map(([a, b], i) => `<linearGradient id="c${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}</defs>`
    + `<rect width="1080" height="1920" fill="url(#s)"/><circle cx="760" cy="1150" r="440" fill="url(#o)"/><g transform="translate(-260 1290) scale(1 1.13)">${CERROS.map((d, i) => `<path fill="url(#c${i})" d="${d}"/>`).join("")}</g></svg>`);
}

/** "Voy a nadar en Panamá", "Hoy nado en Panamá". */
export function frase(deporte: Categoria, dias: number): string {
  const [va, hoy, fue] = deporte === "natacion" ? ["nadar", "nado", "Nadé"] : deporte === "ciclismo" ? ["pedalear", "pedaleo", "Pedaleé"] : deporte === "running" || deporte === "trail" ? ["correr", "corro", "Corrí"] : ["competir", "compito", "Competí"];
  return dias > 0 ? `Voy a ${va} en` : dias === 0 ? `Hoy ${hoy} en` : `${fue} en`;
}
