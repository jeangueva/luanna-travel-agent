/**
 * Socios con comisión, aparte de hoteles y vuelos. Sin su enlace configurado, un socio no
 * aparece: nunca un hueco ni un enlace que no paga. Dónde van y dónde no: EVENTOS.md, "Dónde va cada cosa".
 */
const seguro = (v: string | undefined) => { try { return v && new URL(v).protocol === "https:" ? v : ""; } catch { return ""; } };

export const SOCIOS = {
  esim: seguro(process.env.NEXT_PUBLIC_ENLACE_ESIM),
  seguro: seguro(process.env.NEXT_PUBLIC_ENLACE_SEGURO),
  traslado: seguro(process.env.NEXT_PUBLIC_ENLACE_TRASLADO),
  tours: seguro(process.env.NEXT_PUBLIC_ENLACE_TOURS),
};
export type Socio = keyof typeof SOCIOS;
/** El enlace puede llevar {ciudad}. */
export const enlaceSocio = (enlace: string, ciudad: string) => enlace.replace(/\{ciudad\}|%7Bciudad%7D/gi, encodeURIComponent(ciudad));

const TIENDAS = [
  { region: "ES", dominio: "www.amazon.es", tag: process.env.NEXT_PUBLIC_AMAZON_TAG_ES ?? "" },
  { region: "MX", dominio: "www.amazon.com.mx", tag: process.env.NEXT_PUBLIC_AMAZON_TAG_MX ?? "" },
  { region: "US", dominio: "www.amazon.com", tag: process.env.NEXT_PUBLIC_AMAZON_TAG_US ?? "" },
];
export interface Tienda { region: string; dominio: string; tag: string }
export const hayTienda = () => TIENDAS.some((t) => t.tag);
/** La tienda del país del navegador; si no hay, la de Estados Unidos, que envía a más países. */
export function tiendaPara(idioma: string, tiendas: Tienda[] = TIENDAS): Tienda | null {
  const region = /[-_]([A-Z]{2})\b/i.exec(idioma)?.[1].toUpperCase();
  return tiendas.find((t) => t.tag && t.region === region) ?? tiendas.find((t) => t.tag && t.region === "US") ?? null;
}
export function urlTienda(t: Tienda, buscar: string): string {
  return `https://${t.dominio}/s?${new URLSearchParams({ k: buscar, tag: t.tag })}`;
}
