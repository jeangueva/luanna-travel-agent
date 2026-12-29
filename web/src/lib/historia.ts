import type { Categoria } from "./eventos-types";
import { INTER_TIGHT } from "./fuente-imagen";

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
/** 1080×1920, el tamaño de las historias. */
export const HISTORIA = () => ({ width: 1080, height: 1920, fonts: ([400, 500] as const).map((weight) => ({ name: "Inter Tight", data: bytes(INTER_TIGHT[weight]), weight, style: "normal" as const })) });

/** "Voy a nadar en Panamá", "Hoy nado en Panamá". */
export function frase(deporte: Categoria, dias: number): string {
  const [va, hoy, fue] = deporte === "natacion" ? ["nadar", "nado", "Nadé"] : deporte === "ciclismo" ? ["pedalear", "pedaleo", "Pedaleé"] : deporte === "running" || deporte === "trail" ? ["correr", "corro", "Corrí"] : ["competir", "compito", "Competí"];
  return dias > 0 ? `Voy a ${va} en` : dias === 0 ? `Hoy ${hoy} en` : `${fue} en`;
}
