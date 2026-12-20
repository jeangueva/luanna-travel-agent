/**
 * Agrega a data/eventos.json el clima habitual del mes y la altitud de cada sede.
 * Clima: CHELSA V2.1 (CC0), promedio 1981–2010 a 1 km de resolución.
 * Altitud: Mapzen en OpenTopoData. Lo ya consultado queda en data/guia.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import type { Evento, Guia } from "../src/lib/eventos-types";

const DATA = fileURLToPath(new URL("../data/", import.meta.url));
const eventos = JSON.parse(readFileSync(DATA + "eventos.json", "utf8")) as Evento[];
const guardado: Record<string, Guia> = existsSync(DATA + "guia.json") ? JSON.parse(readFileSync(DATA + "guia.json", "utf8")) : {};
const hoy = new Date().toISOString().slice(0, 10);
/** Mismo lugar y mismo mes: mismo clima. */
const clave = (e: Evento) => `${e.lat.toFixed(2)},${e.lng.toFixed(2)},${e.inicio.slice(5, 7)}`;
const pedir = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${new URL(url).host} respondió ${r.status}`); return r.json(); };

// Cada mapa es un GeoTIFF de 120 MB con una fila por bloque: se lee el índice y luego solo la fila que hace falta.
const ANCHO = 43200, ALTO = 20880, PASO = 1 / 120, OESTE = -180.00013888885002, NORTE = 83.99986041515001, VACIO = 65535;
async function trozo(url: string, desde: number, bytes: number): Promise<Buffer> {
  const r = await fetch(url, { headers: { Range: `bytes=${desde}-${desde + bytes - 1}` }, signal: AbortSignal.timeout(60_000) });
  if (r.status !== 206) throw new Error(`CHELSA respondió ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
const indices = new Map<string, Promise<{ url: string; inicio: (f: number) => number; largo: (f: number) => number }>>();
function mapa(variable: string, mes: string) {
  const url = `https://os.zhdk.cloud.switch.ch/chelsav2/GLOBAL/climatologies/1981-2010/${variable}/CHELSA_${variable}_${mes}_1981-2010_V.2.1.tif`;
  if (!indices.has(url)) indices.set(url, (async () => {
    const b = await trozo(url, 0, 170_000), ifd = b.readUInt32LE(4), tags = new Map<number, number>();
    for (let i = 0; i < b.readUInt16LE(ifd); i++) { const t = ifd + 2 + i * 12, corto = b.readUInt16LE(t + 2) === 3 && b.readUInt32LE(t + 4) === 1; tags.set(b.readUInt16LE(t), corto ? b.readUInt16LE(t + 8) : b.readUInt32LE(t + 8)); }
    // Si un día cambia el formato, mejor quedarse sin clima que mostrar uno inventado.
    for (const [t, v] of [[256, ANCHO], [257, ALTO], [258, 16], [259, 8], [278, 1], [317, 2]]) if (tags.get(t) !== v) throw new Error(`CHELSA cambió de formato (${t})`);
    return { url, inicio: (f: number) => b.readUInt32LE(tags.get(273)! + f * 4), largo: (f: number) => b.readUInt32LE(tags.get(279)! + f * 4) };
  })());
  return indices.get(url)!;
}
async function leer(variable: string, e: Evento): Promise<number> {
  const m = await mapa(variable, e.inicio.slice(5, 7)), f = Math.floor((NORTE - e.lat) / PASO), c = Math.floor((e.lng - OESTE) / PASO);
  const fila = inflateSync(await trozo(m.url, m.inicio(f), m.largo(f)));
  let v = 0;
  for (let i = 0; i <= c; i++) v = (v + fila.readUInt16LE(i * 2)) & 0xffff; // Cada valor se guarda como diferencia con el anterior.
  if (v === VACIO) throw new Error("sin dato en ese punto");
  return v * 0.1;
}
async function clima(e: Evento, alt: number): Promise<Guia> {
  const [max, min, lluvia] = await Promise.all([leer("tasmax", e), leer("tasmin", e), leer("pr", e)]);
  const g = { alt, max: Math.round(max - 273.15), min: Math.round(min - 273.15), lluvia: Math.round(lluvia) };
  if (g.max < g.min || g.max > 48 || g.min < -45 || g.lluvia > 2500) throw new Error(`valores imposibles ${JSON.stringify(g)}`);
  return g;
}

const faltan = [...new Map(eventos.filter((e) => e.fin >= hoy && !guardado[clave(e)]).map((e) => [clave(e), e])).values()];
console.log(`Guía: ${faltan.length} por consultar.`);
try {
  const alturas = new Map<string, number>();
  for (let i = 0; i < faltan.length; i += 100) {
    if (i) await new Promise((r) => setTimeout(r, 1100)); // OpenTopoData pide una consulta por segundo.
    const tanda = faltan.slice(i, i + 100);
    const d = await pedir(`https://api.opentopodata.org/v1/mapzen?locations=${tanda.map((e) => `${e.lat},${e.lng}`).join("|")}`) as { results: { elevation: number | null }[] };
    tanda.forEach((e, n) => { const a = d.results[n]?.elevation; if (typeof a === "number") alturas.set(clave(e), Math.max(0, Math.round(a))); });
  }
  const cola = faltan.filter((e) => alturas.has(clave(e)));
  let fallos = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let e = cola.shift(); e && fallos < 10; e = cola.shift()) {
      try { guardado[clave(e)] = await clima(e, alturas.get(clave(e))!); } catch (x) { fallos++; console.warn("⚠", e.nombre, x instanceof Error ? x.message : x); }
    }
  }));
} catch (x) { console.warn("⚠ Guía incompleta:", x instanceof Error ? x.message : x); } // Se completa mañana; el calendario sale igual.

const con = eventos.map(({ guia: _, ...e }) => (guardado[clave(e)] ? { ...e, guia: guardado[clave(e)] } : e));
const usadas = new Set(eventos.map(clave));
writeFileSync(DATA + "guia.json", `{\n${Object.entries(guardado).filter(([k]) => usadas.has(k)).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
writeFileSync(DATA + "eventos.json", "[\n" + con.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n");
console.log(`${con.filter((e) => "guia" in e).length} de ${con.length} con guía.`);
