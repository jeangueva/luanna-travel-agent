import { SITE_URL } from "./config";
import type { Evento } from "./eventos-types";
import { sumarDias } from "./fechas";

type ParaCalendario = Pick<Evento, "slug" | "nombre" | "categoria" | "inicio" | "fin" | "ciudad" | "pais" | "url">;
const dia = (iso: string) => iso.replace(/-/g, "");
const texto = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545: líneas de 75 bytes como máximo; la continuación empieza con un espacio. */
function doblar(linea: string): string {
  const partes: string[] = []; let actual = "", bytes = 0;
  for (const ch of linea) {
    const n = new TextEncoder().encode(ch).length;
    if (bytes + n > (partes.length ? 74 : 75)) { partes.push(actual); actual = ""; bytes = 0; }
    actual += ch; bytes += n;
  }
  return [...partes, actual].join("\r\n ");
}
export const paginaDe = (e: Pick<Evento, "categoria" | "slug">) => `${SITE_URL}/eventos/${e.categoria}/${e.slug}`;

/** Un calendario con días completos. El UID es fijo: si la fecha cambia, el calendario la mueve en vez de duplicarla. */
export function calendarioIcs(eventos: ParaCalendario[], nombre: string, ahora = new Date()): string {
  const sello = ahora.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lineas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Luanna//Calendario//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${texto(nombre)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"];
  for (const e of eventos) lineas.push("BEGIN:VEVENT", `UID:${e.slug}@luanna.app`, `DTSTAMP:${sello}`,
    `DTSTART;VALUE=DATE:${dia(e.inicio)}`, `DTEND;VALUE=DATE:${dia(sumarDias(e.fin, 1))}`, `SUMMARY:${texto(e.nombre)}`,
    `LOCATION:${texto(`${e.ciudad}, ${e.pais}`)}`, `URL:${paginaDe(e)}`,
    `DESCRIPTION:${texto(`Hoteles cerca y vuelos: ${paginaDe(e)}\nWeb oficial: ${e.url}`)}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  lineas.push("END:VCALENDAR");
  return lineas.map(doblar).join("\r\n") + "\r\n";
}

/** Enlace que abre Google Calendar con la competencia ya escrita. */
export function enlaceGoogle(e: ParaCalendario): string {
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.nombre, dates: `${dia(e.inicio)}/${dia(sumarDias(e.fin, 1))}`, location: `${e.ciudad}, ${e.pais}`, details: `Hoteles cerca y vuelos: ${paginaDe(e)}\nWeb oficial: ${e.url}` })}`;
}
