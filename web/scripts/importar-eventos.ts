/**
 * Arma data/eventos.json con las próximas competencias.
 *
 *   npm run eventos
 *
 * Solo toma datos de hecho (nombre, fecha, lugar, enlace) y siempre enlaza a la
 * fuente. No copia textos ni imágenes. Lo corre cada día la tarea de GitHub
 * .github/workflows/calendario.yml, y el sitio lee el resultado desde ahí.
 *
 * Fuentes que NO se usan: Finishers (sus términos prohíben extraer el
 * calendario), Ahotu (bloquea el acceso) e IRONMAN (bloquea consultas
 * automáticas). Lo que falte de ahí se agrega a mano en data/manual.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { enlacePermitido, textoSano, type Categoria, type Evento } from "../src/lib/eventos-types";

const DATA = fileURLToPath(new URL("../data/", import.meta.url));
const UA = "Mozilla/5.0 (compatible; LuannaBot/1.0; +https://luanna.app)";
const hoy = process.env.HOY ?? new Date().toISOString().slice(0, 10);
const limite = `${Number(hoy.slice(0, 4)) + 1}-12-31`;

interface Crudo { nombre: string; categoria: Categoria; inicio: string; fin: string; sede: string; ciudad: string; iso: string; url: string; fuente: string; lat?: number; lng?: number; buscar?: string; detalle?: string; abierta?: boolean; /** Dirección completa, si la fuente la publica. */ direccion?: string }

/** ["a", "b", "c"] → "a, b y c" */
export const enumerar = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} y ${x[x.length - 1]}`);
const guardarJson = (ruta: string, x: unknown) => writeFileSync(ruta, JSON.stringify(x, null, 1) + "\n");
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function bajar(url: string): Promise<string> {
  const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${r.status} en ${url}`);
  return r.text();
}
const limpio = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&#8211;/g, "–").replace(/&#0?38;|&amp;/g, "&").replace(/&#8217;/g, "’").replace(/\s+/g, " ").trim();
const MES: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
/** "7. Jan. 2027" o "04 Apr 2027" → "2027-01-07" */
export function fechaInglesa(s: string): string | null {
  const m = /(\d{1,2})\.?\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/.exec(s);
  const mes = m && MES[m[2].toLowerCase()];
  return m && mes ? `${m[3]}-${mes}-${m[1].padStart(2, "0")}` : null;
}

// ── Finisher Data (Perú, Ecuador y alrededores) ────────────────────────
const DEPORTE_FD: Record<string, Categoria> = {
  running: "running", "trail run": "trail", "aguas abiertas": "natacion", triatlón: "triatlon", "triatlón cross": "triatlon",
  acuatlón: "acuatlon", duatlón: "duatlon", acuabike: "acuabike", aquabike: "acuabike", "ciclismo de montana": "ciclismo", "ciclismo de ruta": "ciclismo", enduro: "ciclismo", hyrox: "hyrox",
};
const ISO_FD: Record<string, string> = { Perú: "PE", Ecuador: "EC", Argentina: "AR", Brasil: "BR", Colombia: "CO", Chile: "CL", Bolivia: "BO", México: "MX" };
/** La fuente da la región, no la localidad. Aquí se precisa cuando el nombre lo deja claro. */
const SEDE_FD: Record<string, [sede: string, ciudad: string]> = {
  "Ultra Kuelap 2027": ["Tingo Nuevo, Amazonas, Perú", "Kuélap"],
  "Cruce de la Laguna Azul 2027": ["Sauce, San Martín, Perú", "Sauce"],
  "Rioja Trail Run 2027": ["Rioja, San Martín, Perú", "Rioja"],
  "8K Punta Hermosa 2027": ["Punta Hermosa, Lima, Perú", "Punta Hermosa"],
};
async function finisherData(): Promise<Crudo[]> {
  const html = await bajar("https://finisherdata.com/eventos");
  const flujo = [...html.matchAll(/self\.__next_f\.push\(\[1,"(.*?)"\]\)/gs)].map((m) => JSON.parse(`"${m[1]}"`) as string).join("");
  const a = flujo.indexOf('"initialEvents":[') + 16;
  let prof = 0, b = a, enTexto = false;
  for (; b < flujo.length; b++) {
    const c = flujo[b];
    if (enTexto) { if (c === "\\") b++; else if (c === '"') enTexto = false; continue; }
    if (c === '"') enTexto = true; else if (c === "[") prof++; else if (c === "]" && --prof === 0) break;
  }
  const filas = JSON.parse(flujo.slice(a, b + 1)) as { id: string; name: string; date: string; country: string; city: string; sport: string; services?: { inscriptions?: boolean } }[];
  const enlaces = new Map([...html.matchAll(/https:\/\/finisherdata\.com\/eventos\/[^"\\]+?id_event=(\d+)/g)].map((m) => [m[1], m[0]]));
  return filas.flatMap((f) => {
    const categoria = DEPORTE_FD[f.sport.toLowerCase()], iso = ISO_FD[f.country];
    if (!categoria || !iso) return [];
    const [sede, ciudad] = SEDE_FD[f.name] ?? [`${f.city}, ${f.country}`, f.city];
    return [{ nombre: f.name.replace(/\s+20\d\d$/, ""), categoria, inicio: f.date, fin: f.date, sede, ciudad, iso, url: enlaces.get(f.id) ?? "https://finisherdata.com/eventos", fuente: "Finisher Data", ...(f.services?.inscriptions ? { abierta: true } : {}) }];
  });
}

// ── HYROX ──────────────────────────────────────────────────────────────
/** Código del cartel → ciudad y país, para no depender del nombre del patrocinador. */
const CIUDAD_HYROX: Record<string, [string, string]> = {
  "hong-kong": ["Hong Kong", "HK"], noida: ["Noida", "IN"], manchester: ["Manchester", "GB"], osaka: ["Osaka", "JP"], amsterdam: ["Amsterdam", "NL"], verona: ["Verona", "IT"],
  toulouse: ["Toulouse", "FR"], auckland: ["Auckland", "NZ"], bilbao: ["Bilbao", "ES"], bangkok: ["Bangkok", "TH"], chicago: ["Chicago", "US"], basel: ["Basel", "CH"], cancun: ["Cancún", "MX"],
  katowice: ["Katowice", "PL"], vienna: ["Viena", "AT"], phoenix: ["Phoenix", "US"], shanghai: ["Shanghai", "CN"], mechelen: ["Mechelen", "BE"], hanoi: ["Hanoi", "VN"], santiago: ["Santiago", "CL"],
  glasgow: ["Glasgow", "GB"], taipei: ["Taipei", "TW"], "las-vegas": ["Las Vegas", "US"], madrid: ["Madrid", "ES"], guadalajara: ["Guadalajara", "MX"], "buenos-aires": ["Buenos Aires", "AR"],
  copenhagen: ["Copenhague", "DK"], "cape-town": ["Ciudad del Cabo", "ZA"], "miami-beach": ["Miami Beach", "US"], brisbane: ["Brisbane", "AU"], rotterdam: ["Rotterdam", "NL"], houston: ["Houston", "US"],
  bari: ["Bari", "IT"], warsaw: ["Varsovia", "PL"], paris: ["París", "FR"], cologne: ["Colonia", "DE"], malaga: ["Málaga", "ES"], nagoya: ["Nagoya", "JP"], helsinki: ["Helsinki", "FI"], monterrey: ["Monterrey", "MX"],
  ottawa: ["Ottawa", "CA"], atlanta: ["Atlanta", "US"], london: ["Londres", "GB"], krakow: ["Cracovia", "PL"], minneapolis: ["Minneapolis", "US"], "sao-paulo": ["São Paulo", "BR"], lyon: ["Lyon", "FR"],
  incheon: ["Incheon", "KR"], "san-diego": ["San Diego", "US"], bengaluru: ["Bengaluru", "IN"], cardiff: ["Cardiff", "GB"], portland: ["Portland, Oregon", "US"], leon: ["León, Guanajuato", "MX"], rimini: ["Rímini", "IT"], riga: ["Riga", "LV"],
  "new-york": ["Nueva York", "US"], gent: ["Gante", "BE"], vancouver: ["Vancouver", "CA"], bogota: ["Bogotá", "CO"], lima: ["Lima", "PE"], puebla: ["Puebla", "MX"], singapore: ["Singapur", "SG"], berlin: ["Berlín", "DE"],
};
/** Recintos que el mapa encuentra por su nombre y no por la dirección que publica el evento. */
const SEDE_HYROX: Record<string, string> = {
  guadalajara: "Expo Guadalajara", monterrey: "Cintermex, Monterrey", cancun: "Malecón Tajamar, Cancún", "buenos-aires": "La Rural, Palermo, Buenos Aires", leon: "Poliforum León", shanghai: "Shanghai New International Expo Centre",
  noida: "India Expo Mart, Greater Noida", toulouse: "MEETT, Aussonne", vienna: "Messe Wien", glasgow: "Scottish Event Campus, Glasgow", brisbane: "Brisbane Convention & Exhibition Centre", bari: "Fiera del Levante, Bari",
  atlanta: "Georgia World Congress Center", lyon: "Eurexpo Lyon", incheon: "Songdo Convensia", bengaluru: "Bangalore International Exhibition Centre", riga: "Ķīpsalas iela 8, Rīga", taipei: "Taipei Nangang Exhibition Center", copenhagen: "Bella Center",
};
/** Dirección que publica cada evento. Se recuerda; solo se vuelve a preguntar por las que faltan. */
const sedesPath = DATA + "sedes.json";
const sedes: Record<string, string> = existsSync(sedesPath) ? JSON.parse(readFileSync(sedesPath, "utf8")) : {};
export function direccionHyrox(pagina: string): string | null {
  const texto = limpio(pagina.replace(/<(script|style)\b.*?<\/\1>/gs, " ").replace(/<(p|div|br|h\d|li)\b/g, "\n<$1").split("\n").map(limpio).filter(Boolean).join(" | "));
  const d = /Event Location:[\s|]*([^|]+)/i.exec(texto)?.[1].replace(/For more information.*$/i, "").trim() ?? "";
  return d.length > 5 && d.length < 200 && !/\b(TB[ACD]|to be (announced|confirmed)|coming soon)\b/i.test(d) ? d : null;
}
async function sedeHyrox(url: string): Promise<string | undefined> {
  if (!sedes[url]) {
    await espera(1000);
    try { const d = direccionHyrox(await bajar(url)); if (d) sedes[url] = d; } catch { /* Sin sede se usa la ciudad. */ }
  }
  return sedes[url];
}
async function hyrox(): Promise<Crudo[]> {
  const html = await bajar("https://hyrox.com/find-my-race/");
  const filas: Crudo[] = [...html.matchAll(/<article.*?<\/article>/gs)].flatMap(([art]) => {
    const url = /href="(https:\/\/hyrox\.com\/event\/([^"/]+)\/)"/.exec(art);
    if (!url || /youngstars/.test(url[2])) return []; // Youngstars es la categoría infantil del mismo fin de semana.
    const fechas = limpio(art).match(/\d{1,2}\.\s+[A-Z][a-z]{2}\.\s+\d{4}/g)?.map(fechaInglesa) ?? [];
    const clave = Object.keys(CIUDAD_HYROX).sort((x, y) => y.length - x.length).find((k) => url[2].includes(k));
    if (!fechas[0] || !clave) { if (fechas[0]) console.warn("HYROX sin ciudad conocida:", url[2]); return []; }
    const [ciudad, iso] = CIUDAD_HYROX[clave];
    const mundial = url[2].includes("world-championships");
    const extra = url[2].includes("grand-palais") ? " Grand Palais" : "";
    return [{ nombre: mundial ? `HYROX World Championships ${ciudad}` : `HYROX ${ciudad.split(",")[0]}${extra}`, categoria: "hyrox" as const, inicio: fechas[0], fin: fechas[1] ?? fechas[0], sede: SEDE_HYROX[clave] ?? ciudad, ciudad: ciudad.split(",")[0], iso, url: url[1], fuente: "HYROX", detalle: "8 km corriendo y 8 estaciones de fuerza", ...(/Buy Tickets/i.test(art) ? { abierta: true } : {}) }];
  });
  const cola = filas.filter((e) => e.fin >= hoy);
  // De tres en tres: son unas 70 páginas.
  await Promise.all([0, 1, 2].map(async () => { for (let e; (e = cola.shift()); ) if (!Object.values(SEDE_HYROX).includes(e.sede)) e.direccion = await sedeHyrox(e.url); }));
  guardarJson(sedesPath, sedes);
  return filas;
}

// ── UTMB World Series ──────────────────────────────────────────────────
const CIUDAD_UTMB: Record<string, string> = { "Vietnam Highlands Trail by UTMB": "Da Lat", "Patagonia BARILOCHE by UTMB": "Bariloche", "Ultra Trail Chattanooga by UTMB": "Chattanooga", "Ultra Trail Whistler by UTMB": "Whistler" };
async function utmb(): Promise<Crudo[]> {
  const html = await bajar("https://utmb.world/utmb-world-series-events");
  const vistos = new Map<string, Crudo>();
  for (const m of html.matchAll(/\{"continent":"[^"]*","country":"[^"]*","countryCode":"([A-Z]{2})","dateBegin":"([\d-]{10})","dateEnd":"([\d-]{10})".*?"latitude":(-?[\d.]+),"longitude":(-?[\d.]+).*?"placeName":"([^"]*)".*?"title":"([^"]*)".*?"url":"([^"]*)"/gs)) {
    const ciudad = CIUDAD_UTMB[m[7].replace(/[®™]/g, "").trim()] ?? m[6].split(",")[0].trim();
    const categorias = ["ws20KM", "ws50KM", "ws100KM", "ws100M"].filter((c) => /"raceCategories":\[([^\]]*)\]/.exec(m[0])?.[1].includes(`"${c}"`)).map((c) => ({ ws20KM: "20K", ws50KM: "50K", ws100KM: "100K", ws100M: "100 millas" })[c]!);
    const abierta = html.startsWith('"status":{"open":true', m.index + m[0].length + 1);
    vistos.set(m[7], { nombre: m[7].replace(/[®™]/g, "").replace(/\s+/g, " ").trim(), categoria: "trail", inicio: m[2], fin: m[3], sede: m[6], ciudad, iso: m[1], lat: +m[4], lng: +m[5], url: m[8], fuente: "UTMB World Series", ...(categorias.length ? { detalle: `Categorías: ${enumerar(categorias)}` } : {}), ...(abierta ? { abierta } : {}) });
  }
  return [...vistos.values()];
}

// ── GFNY ───────────────────────────────────────────────────────────────
const CIUDAD_GFNY: Record<string, [string, string]> = {
  "Punta del Este": ["Punta del Este", "UY"], "José Ignacio": ["José Ignacio", "UY"], Villavicencio: ["Villavicencio", "CO"], Cali: ["Cali", "CO"], Miami: ["Miami", "US"], Ventura: ["Ventura, California", "US"],
  "Walnut Creek": ["Walnut Creek", "US"], "Villard de Lans": ["Villard-de-Lans", "FR"], "Lourdes Tourmalet": ["Lourdes", "FR"], Nyborg: ["Nyborg", "DK"], Bremen: ["Bremen", "DE"], Ottawa: ["Ottawa", "CA"], "Maryland Cambridge": ["Cambridge, Maryland", "US"], "World Championship NYC": ["Nueva York", "US"],
  Chile: ["Casablanca, Valparaíso", "CL"], Cozumel: ["Cozumel", "MX"], Monterrey: ["Monterrey", "MX"],
};
async function gfny(): Promise<Crudo[]> {
  const html = await bajar("https://www.gfny.com");
  const vistos = new Map<string, Crudo>();
  for (const m of html.matchAll(/<a\s+href="([^"]+)"[^>]*class="event">.*?<h3 class="event-title">([^<]+)<\/h3>.*?<p class="event-date">([^<]+)<\/p>/gs)) {
    const nombre = limpio(m[2]), lugar = CIUDAD_GFNY[nombre.replace(/^GFNY /, "")], inicio = fechaInglesa(m[3]);
    if (!inicio) continue;
    if (!lugar) { if (inicio >= hoy) console.warn("GFNY sin ciudad conocida:", nombre, inicio); continue; }
    vistos.set(nombre, { nombre, categoria: "ciclismo", inicio, fin: inicio, sede: lugar[0], ciudad: lugar[0].split(",")[0], buscar: lugar[0], iso: lugar[1], url: m[1], fuente: "GFNY" });
  }
  return [...vistos.values()];
}

// ── L'Étape by Tour de France (ciclismo) ───────────────────────────────
const CIUDAD_LETAPE: Record<string, Partial<Crudo>> = { Pardibice: { ciudad: "Pardubice", sede: "Pardubice" }, Praha: { ciudad: "Praga", sede: "Praha", buscar: "Praha" }, "Campos de Jordao": { ciudad: "Campos do Jordão", sede: "Campos do Jordão" }, "Club La Santa": { ciudad: "Lanzarote", sede: "Club La Santa, Tinajo", buscar: "Tinajo, Lanzarote" }, Sparta: { ciudad: "Esparta", sede: "Sparta", buscar: "Sparta" } };
export function leerLetape(html: string): Crudo[] {
  const t = (r: RegExp, x: string) => limpio((r.exec(x)?.[1] ?? "").replace(/&#0?39;/g, "'"));
  return html.split('<div class="events-list__item">').slice(1).flatMap((x) => {
    const inicio = fechaInglesa(`${t(/__day">(.*?)<\/span>/s, x)} ${t(/__month">(.*?)<\/span>/s, x)} ${t(/__year">(.*?)<\/span>/s, x)}`);
    const [lugar] = t(/alt="">([^<]*)<\/div>\s*<a/s, x).split(/,\s*(?=[^,]*$)/), iso = /flags\/4x3\/([a-z]{2})\.svg/.exec(x)?.[1].toUpperCase();
    const url = /href="(https?:[^"]+)"\s+class="overlay"/.exec(x)?.[1].replace(/^http:/, "https:"), nombre = t(/<h3>(.*?)<\/h3>/s, x).replace(/^L'[EÉ]tape/, "L'Étape");
    if (!inicio || !nombre || !url || !lugar || !iso || /new location|tb[acd]/i.test(lugar)) return []; // Aún sin fecha o sin sede.
    return [{ nombre, categoria: "ciclismo" as const, inicio, fin: inicio, sede: lugar, ciudad: lugar, iso, url, fuente: "L'Étape", ...(/Registrations? Open/i.test(x) ? { abierta: true } : {}), ...CIUDAD_LETAPE[lugar] }];
  });
}
async function letape(): Promise<Crudo[]> {
  const vistos = new Map<string, Crudo>();
  for (let p = 1; p <= 10; p++) {
    const html = await bajar(`https://www.letapeseries.com/events?page=${p}`);
    if (!html.includes("events-list__item")) break;
    for (const e of leerLetape(html)) vistos.set(`${e.nombre} ${e.inicio}`, e);
    await espera(1000);
  }
  return [...vistos.values()];
}

// ── Worlds Marathons (running) ─────────────────────────────────────────
/** Su mapa tiene 7.000 carreras; solo se consultan las de esta lista, una por segundo. */
const AJUSTE_WM: Record<string, Partial<Crudo> | null> = {
  "miami-marathon": { nombre: "Maratón de Miami" },
  "rome-marathon": { nombre: "Maratón de Roma", ciudad: "Roma", sede: "Via dei Fori Imperiali, Roma" },
  "boston-athletic-association-boston-marathon": { nombre: "Maratón de Boston", ciudad: "Boston", sede: "Copley Square, Boston" },
  "new-york-city-marathon": { nombre: "Maratón de Nueva York", ciudad: "Nueva York", sede: "Tavern on the Green, New York" },
  "tokyo-marathon": { nombre: "Maratón de Tokio", ciudad: "Tokio", sede: "Tokyo Station" },
  "bank-of-america-chicago-marathon": { nombre: "Maratón de Chicago", sede: "Grant Park, Chicago" },
  "sydney-marathon": { nombre: "Maratón de Sídney", ciudad: "Sídney" },
  "marathon-lima42k": { nombre: "Maratón Lima 42K", sede: "San Isidro, Lima" },
  "bogota-international-half-marathon": { nombre: "Media Maratón de Bogotá" },
  "cancun-half-marathon": { nombre: "Media Maratón de Cancún" },
  "guayaquil-half-marathon": { nombre: "Media Maratón de Guayaquil" },
  "maraton-de-la-paz": { nombre: "Maratón de La Paz" },
  "medio-maraton-valencia-trinidad-alfonso": { nombre: "Medio Maratón Valencia" },
  "valencia-half-marathon": { nombre: "Medio Maratón Valencia" },
  "volcano-marathon-easter-island-edition-chile": { nombre: "Volcano Marathon Isla de Pascua", ciudad: "Hanga Roa", sede: "Hanga Roa" },
  "ultra-machu-picchu-qhapac-nan-the-inca-trail-race": { nombre: "100 Ultra Machu Picchu", ciudad: "Ollantaytambo", sede: "Ollantaytambo" },
  "corrida-internacional-de-sao-silvestre": { nombre: "Corrida de São Silvestre", sede: "Avenida Paulista, São Paulo", detalle: "Distancias: 15K" },
  "maratona-de-manaus": { nombre: "Maratona de Manaus", sede: "Arena da Amazônia, Manaus" },
  "maraton-aguascalientes": { nombre: "Maratón Aguascalientes" },
  "lake-district-patagonia-running-retreat": null, // Es un viaje guiado, no una competencia.
  "patagonia-running-festival": null, // La fuente solo da la región, sin localidad.
  "tcs-amsterdam-marathon": null, // Cae en sábado y la carrera es siempre domingo: fecha dudosa.
};
/** Distancias con inscripción a la venta, de mayor a menor. */
export function ofertas(pagina: string): { distancias: string[]; abierta: boolean } {
  const km = new Map<string, number>();
  let abierta = false;
  for (const o of pagina.matchAll(/"availability":"[^"]*\/(\w+)"[^{}]*?"itemOffered":"([^"]+)"/g)) {
    if (o[1] === "InStock") abierta = true;
    const n = o[2].trim();
    if (/^marathon$/i.test(n)) km.set("maratón", 42.2);
    else if (/^half[- ]marathon$/i.test(n)) km.set("media maratón", 21.1);
    else { const d = /^(\d{1,3}(?:\.\d+)?) ?km?$/i.exec(n); if (d) km.set(`${d[1].replace(".", ",")}K`, +d[1]); }
  }
  return { distancias: [...km].sort((a, b) => b[1] - a[1]).map(([n]) => n), abierta };
}
/** Páginas que no respondieron hoy: sus carreras se conservan como estaban. */
const sinRespuesta = new Set<string>();
async function worldsMarathons(): Promise<Crudo[]> {
  const slugs = JSON.parse(readFileSync(DATA + "worlds-marathons.json", "utf8")) as Record<string, string>;
  const out: Crudo[] = [];
  for (const [slug, categoria] of Object.entries(slugs)) {
    if (AJUSTE_WM[slug] === null) continue;
    const url = `https://worldsmarathons.com/es/marathon/${slug}`;
    try {
      const pagina = await bajar(url), venta = ofertas(pagina);
      for (const m of pagina.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)) {
        if (!/"@type":\s*"(Sports)?Event"/.test(m[1])) continue;
        const d = JSON.parse(m[1].replace(/[\n\r\t]/g, " "));
        const dir = d.location?.address ?? {};
        if (!d.startDate || !dir.addressLocality || !dir.addressCountry) continue;
        const ciudad = String(dir.addressLocality).replace(/ District$/, "");
        out.push({ nombre: limpio(d.name), categoria: categoria as Categoria, inicio: d.startDate.slice(0, 10), fin: (d.endDate ?? d.startDate).slice(0, 10), sede: d.location.name ? `${d.location.name}, ${ciudad}` : ciudad, ciudad, iso: dir.addressCountry, url, fuente: "Worlds Marathons", ...(venta.distancias.length ? { detalle: `Distancias: ${enumerar(venta.distancias)}` } : {}), ...(venta.abierta ? { abierta: true } : {}), ...AJUSTE_WM[slug] });
      }
    } catch (e) { sinRespuesta.add(url); console.warn("Worlds Marathons:", slug, e instanceof Error ? e.message : e); }
    await espera(1000);
  }
  return out;
}

// ── Organizadores: las que llegan por luanna.app/agregar y el equipo aprobó ──
async function organizadores(): Promise<Crudo[]> {
  const r = await fetch(`${process.env.SITIO ?? "https://luanna.app"}/api/propuestas`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`luanna.app ${r.status}`);
  const filas = (await r.json()) as { nombre: string; categoria: Categoria; inicio: string; fin: string; ciudad: string; iso: string; url: string; detalle: string }[];
  // Sin propuestas aprobadas no es un error: la lista simplemente está vacía.
  if (!filas.length) return [];
  return filas.map((p) => ({ nombre: p.nombre, categoria: p.categoria, inicio: p.inicio, fin: p.fin, sede: p.ciudad, ciudad: p.ciudad, iso: p.iso, url: p.url, fuente: "Organizador", ...(p.detalle ? { detalle: p.detalle } : {}) }));
}

// ── Ubicación: OpenStreetMap (Nominatim), una consulta por segundo y con caché ──
type Punto = { lat: number; lng: number };
const cachePath = DATA + "geocache.json";
const cache: Record<string, Punto | null> = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};
async function buscarPunto(texto: string, iso: string): Promise<Punto | null> {
  const clave = `${iso}:${texto}`;
  if (clave in cache) return cache[clave];
  await espera(1100);
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ format: "jsonv2", limit: "1", q: texto, ...(["HK", "PR"].includes(iso) ? {} : { countrycodes: iso.toLowerCase() }) })}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`Nominatim ${r.status}`);
  const [p] = (await r.json()) as { lat: string; lon: string }[];
  return (cache[clave] = p ? { lat: +(+p.lat).toFixed(5), lng: +(+p.lon).toFixed(5) } : null);
}
/** De la dirección completa a lo esencial: los buscadores de mapas se pierden con direcciones largas. */
export function variantes(direccion: string, ciudad: string): string[] {
  const p = direccion.split(/,|\s[–-]\s/).map((x) => x.trim()).filter(Boolean);
  return [...new Set([direccion, `${p[0]}, ${ciudad}`, ...(p[1] ? [`${p[1]}, ${ciudad}`] : [])])].filter((t) => aSlug(t.split(",")[0]) !== aSlug(ciudad));
}
/** Como buscarPunto, pero solo acepta un lugar concreto: un barrio o una ciudad no son una sede. */
async function buscarRecinto(texto: string, iso: string): Promise<Punto | null> {
  const clave = `sede:${iso}:${texto}`;
  if (clave in cache) return cache[clave];
  await espera(1100);
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ format: "jsonv2", limit: "1", q: texto, ...(["HK", "PR"].includes(iso) ? {} : { countrycodes: iso.toLowerCase() }) })}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`Nominatim ${r.status}`);
  const [p] = (await r.json()) as { lat: string; lon: string; category: string; type: string }[];
  const concreto = p && !["boundary", "place", "waterway", "natural", "railway"].includes(p.category) && !(p.category === "highway" && p.type !== "pedestrian");
  return (cache[clave] = concreto ? { lat: +(+p.lat).toFixed(5), lng: +(+p.lon).toFixed(5) } : null);
}
export function km(a: Punto, b: Punto): number {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
async function ubicar(e: Crudo): Promise<(Punto & { precision: Evento["precision"] }) | null> {
  if (e.lat !== undefined && e.lng !== undefined) return { lat: e.lat, lng: e.lng, precision: "sede" };
  const ciudad = await buscarPunto(e.buscar ?? e.ciudad, e.iso);
  if (e.direccion && ciudad) for (const texto of variantes(e.direccion, e.ciudad)) {
    const sede = await buscarRecinto(texto, e.iso);
    if (sede && km(sede, ciudad) < 60) return { ...sede, precision: "sede" };
  }
  // "Lima, Perú" no es una sede: es la misma ciudad escrita más larga.
  if (e.sede !== e.ciudad && e.sede !== e.buscar && !e.sede.startsWith(`${e.ciudad},`)) {
    const sede = await buscarPunto(e.sede, e.iso);
    // Una sede a más de 60 km de su ciudad es casi siempre un homónimo.
    if (sede && (!ciudad || km(sede, ciudad) < 60)) return { ...sede, precision: "sede" };
  }
  return ciudad && { ...ciudad, precision: "ciudad" };
}

// ── Aeropuertos: OurAirports (dominio público) ─────────────────────────
/** Ciudades con varios aeropuertos: se busca por el código de ciudad, que los incluye todos. */
const METRO: Record<string, string> = { CGH: "SAO", GRU: "SAO", VCP: "SAO", AEP: "BUE", EZE: "BUE", GIG: "RIO", SDU: "RIO", JFK: "NYC", LGA: "NYC", EWR: "NYC", LHR: "LON", LGW: "LON", LCY: "LON", STN: "LON", LTN: "LON", CDG: "PAR", ORY: "PAR", HND: "TYO", NRT: "TYO", KIX: "OSA", ITM: "OSA", UKB: "OSA", ICN: "SEL", GMP: "SEL", NLU: "MEX", TLC: "MEX", MEX: "MEX", ORD: "CHI", MDW: "CHI", FCO: "ROM", CIA: "ROM", DMK: "BKK", SHA: "SHA", PVG: "SHA", TSA: "TPE", TPE: "TPE", NKM: "NGO", DWC: "DXB", MXP: "MIL", LIN: "MIL", BGY: "MIL" };
const NOMBRE_METRO: Record<string, string> = { SAO: "São Paulo", BUE: "Buenos Aires", RIO: "Río de Janeiro", NYC: "Nueva York", LON: "Londres", PAR: "París", TYO: "Tokio", OSA: "Osaka", SEL: "Seúl", MEX: "Ciudad de México", CHI: "Chicago", ROM: "Roma", BKK: "Bangkok", SHA: "Shanghái", TPE: "Taipéi", NGO: "Nagoya", DXB: "Dubái", MIL: "Milán", BRU: "Bruselas", BOG: "Bogotá", CLO: "Cali", PTY: "Ciudad de Panamá" };
/** De aquí sale la mayoría: también se ofrecen los aeropuertos regionales. */
const LATAM = new Set(["AR", "BO", "BR", "CL", "CO", "CR", "CU", "DO", "EC", "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"]);
/** Están más cerca de la ciudad, pero casi todos los vuelos llegan al otro: Tocumen y Rionegro. */
const SECUNDARIOS = new Set(["BLB", "EOH", "PAC", "XSP", "WSI", "OGD", "TKF", "CCR"]);
interface Aeropuerto extends Punto { codigo: string; nombre: string; ciudad: string; iso: string; grande: boolean }
export async function aeropuertos(): Promise<Aeropuerto[]> {
  const csv = await bajar("https://davidmegginson.github.io/ourairports-data/airports.csv");
  const celdas = (l: string) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"'));
  const [cab, ...filas] = csv.split(/\r?\n/);
  const i = Object.fromEntries(celdas(cab).map((c, n) => [c, n]));
  return filas.map(celdas).filter((f) => /^[A-Z]{3}$/.test(f[i.iata_code] ?? "") && !SECUNDARIOS.has(f[i.iata_code]) && f[i.scheduled_service] === "yes" && /^(large|medium)_airport$/.test(f[i.type]))
    .map((f) => ({ codigo: f[i.iata_code], nombre: f[i.name], ciudad: f[i.municipality], iso: f[i.iso_country], lat: +f[i.latitude_deg], lng: +f[i.longitude_deg], grande: f[i.type] === "large_airport" }));
}
/**
 * El más cercano no siempre sirve: puede ser una pista con un vuelo al día o
 * estar en una isla. Si no está prácticamente en la ciudad, se prefiere el
 * aeropuerto grande más próximo hasta 150 km.
 */
export function elegirAeropuerto(p: Punto, lista: Aeropuerto[]): Evento["aeropuerto"] {
  const cerca = lista.map((a) => ({ a, d: km(p, a) })).filter((x) => x.d <= 300).sort((x, y) => x.d - y.d);
  const mejor = cerca[0] && (cerca[0].d < 20 ? cerca[0] : cerca.find((x) => x.a.grande && x.d <= 150) ?? cerca[0]);
  if (!mejor) return null;
  const codigo = METRO[mejor.a.codigo] ?? mejor.a.codigo;
  return { codigo, nombre: NOMBRE_METRO[codigo] ?? (mejor.a.ciudad.replace(/\s*[(,/].*$/, "") || mejor.a.nombre), km: Math.round(mejor.d) };
}

// ── Mapa: Stay22 responde 404 en algunos puntos, siempre los mismos ────
const mapasPath = DATA + "mapas.json";
/** "lat,lng" → punto que sí funciona. Se recuerda para no preguntar cada día por los mismos. */
const mapas: Record<string, Punto> = existsSync(mapasPath) ? JSON.parse(readFileSync(mapasPath, "utf8")) : {};
/** El propio punto y, si falla, ocho alrededor a unos 200 m, 400 m, 800 m y 1,5 km. */
export function candidatos(p: Punto): Punto[] {
  const cerca = [0.002, 0.004, 0.008, 0.014].flatMap((d) => [[0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, -d], [d, -d], [-d, d]]);
  return [p, ...cerca.map(([a, b]) => ({ lat: +(p.lat + a).toFixed(5), lng: +(p.lng + b).toFixed(5) }))];
}
async function puntoDeMapa(p: Punto): Promise<Punto | null> {
  const clave = `${p.lat},${p.lng}`;
  if (mapas[clave]) return mapas[clave];
  for (const c of candidatos(p)) {
    await espera(400);
    const r = await fetch(`https://www.stay22.com/embed/gm?aid=luanna&lat=${c.lat}&lng=${c.lng}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20_000) });
    if (r.ok) return (mapas[clave] = c);
    // Solo el 404 habla del punto; cualquier otra cosa es un problema de Stay22 y no se anota.
    if (r.status !== 404) throw new Error(`Stay22 respondió ${r.status}`);
  }
  return null;
}

export const aSlug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " y ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const manual = JSON.parse(readFileSync(DATA + "manual.json", "utf8")) as Crudo[];
  const previos: Evento[] = existsSync(DATA + "eventos.json") ? JSON.parse(readFileSync(DATA + "eventos.json", "utf8")) : [];
  const fuentes: [string, () => Promise<Crudo[]>][] = [["Organizador", organizadores], ["Finisher Data", finisherData], ["HYROX", hyrox], ["UTMB World Series", utmb], ["GFNY", gfny], ["L'Étape", letape], ["Worlds Marathons", worldsMarathons]];
  const crudos = [...manual], conservar: Evento[] = [];
  // A la vez: cada fuente es un sitio distinto y ya espacia sus propias consultas.
  const leidas = await Promise.allSettled(fuentes.map(([, leer]) => leer()));
  for (const [n, [nombre]] of fuentes.entries()) {
    try {
      const leida = leidas[n];
      if (leida.status === "rejected") throw leida.reason;
      const filas = leida.value.filter((e) => e.fin >= hoy && e.inicio <= limite);
      if (!filas.length && nombre !== "Organizador") throw new Error("no devolvió eventos futuros");
      console.log(`${nombre}: ${filas.length}`); crudos.push(...filas);
    } catch (e) {
      // Si una fuente falla se mantienen sus eventos anteriores en vez de vaciar el calendario.
      const antes = previos.filter((p) => p.fuente === nombre && p.fin >= hoy);
      console.warn(`⚠ ${nombre}: ${e instanceof Error ? e.message : e}. Se conservan ${antes.length} anteriores.`); conservar.push(...antes);
    }
  }
  conservar.push(...previos.filter((p) => sinRespuesta.has(p.url) && p.fin >= hoy && !conservar.includes(p)));
  console.log("Buscando ubicaciones…");
  const pistas = await aeropuertos(), paises = new Intl.DisplayNames("es", { type: "region" });
  const out: Evento[] = [...conservar];
  for (const e of crudos.filter((x) => x.fin >= hoy)) {
    if (!enlacePermitido(e.url, e.fuente) || !textoSano(e.nombre) || !textoSano(e.ciudad)) { console.warn("Descartado por enlace o nombre inesperado:", e.nombre, e.url); continue; }
    const sabidos = Object.keys(cache).length;
    const p = await ubicar(e);
    if (Object.keys(cache).length > sabidos) guardarJson(cachePath, cache); // Si se corta, no se vuelve a preguntar.
    if (!p) { console.warn("Sin ubicación:", e.nombre, e.sede, e.iso); continue; }
    if (out.some((o) => o.categoria === e.categoria && Math.abs(Date.parse(o.inicio) - Date.parse(e.inicio)) <= 86400000 && km(p, o) < 30)) { console.warn("Repetido:", e.nombre); continue; }
    let slug = aSlug(`${e.nombre} ${e.inicio.slice(0, 4)}`);
    if (out.some((o) => o.slug === slug)) slug += `-${e.inicio.slice(5)}`;
    out.push({ slug, nombre: e.nombre, categoria: e.categoria, inicio: e.inicio, fin: e.fin, ciudad: e.ciudad, pais: e.iso === "HK" ? "Hong Kong" : paises.of(e.iso) ?? e.iso, iso: e.iso, ...p, aeropuerto: elegirAeropuerto(p, pistas), fuente: e.fuente, url: e.url, ...(e.detalle ? { detalle: e.detalle } : {}), ...(e.abierta ? { abierta: true } : {}) });
  }
  // Las recién terminadas se conservan 90 días para no romper enlaces compartidos; no salen en las listas.
  const desde = new Date(Date.parse(hoy) - 90 * 86400000).toISOString().slice(0, 10);
  out.push(...previos.filter((p) => p.fin < hoy && p.fin >= desde && !out.some((o) => o.slug === p.slug)));
  // Freno: si de un día para otro desaparece un tercio del calendario, algo cambió en las fuentes.
  const antes = previos.filter((p) => p.fin >= hoy).length, ahora = out.filter((o) => o.fin >= hoy).length;
  if (antes && ahora < antes * 0.67) throw new Error(`Solo ${ahora} eventos, antes había ${antes}. No se guarda nada; revisa las fuentes.`);
  let mover = 0, sinMapa = 0;
  console.log("Comprobando mapas…");
  try {
    for (const e of out) {
      if (e.fin < hoy) continue;
      const m = await puntoDeMapa(e);
      delete e.mapa;
      if (!m) {
        const r = await fetch(`https://www.stay22.com/embed/gm?${new URLSearchParams({ aid: "luanna", address: `${e.ciudad}, ${e.pais}` })}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20_000) });
        if (r.ok) { e.mapa = "ciudad"; mover++; continue; }
        e.mapa = null; sinMapa++; console.warn("Sin mapa de hoteles:", e.nombre); }
      else if (m.lat !== e.lat || m.lng !== e.lng) { e.mapa = m; mover++; }
    }
  } catch (err) { console.warn("⚠ No se pudo comprobar el mapa de todos los eventos:", err instanceof Error ? err.message : err); }
  console.log(`Mapas: ${mover} ajustados, ${sinMapa} sin mapa.`);
  out.sort((a, b) => a.inicio.localeCompare(b.inicio) || a.nombre.localeCompare(b.nombre));
  writeFileSync(DATA + "eventos.json", "[\n" + out.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n");
  writeFileSync(mapasPath, JSON.stringify(mapas).replace(/},/g, "},\n") + "\n");
  guardarJson(cachePath, cache);
  const salida = [...new Map(pistas.filter((a) => a.grande || LATAM.has(a.iso)).map((a) => { const c = METRO[a.codigo] ?? a.codigo; return [c, `${NOMBRE_METRO[c] ?? a.ciudad.replace(/\s*[(/].*$/, "")}, ${paises.of(a.iso) ?? a.iso} (${c})`]; })).values()].sort((a, b) => a.localeCompare(b));
  writeFileSync(fileURLToPath(new URL("../public/aeropuertos.json", import.meta.url)), JSON.stringify(salida) + "\n");
  guardarPosiciones(pistas);
  console.log(`\n${out.length} eventos → data/eventos.json.`);
}
/** Código de la lista de salida → [lat, lng], para buscar competencias a las que se llega por tierra. */
export function guardarPosiciones(pistas: Aeropuerto[]) {
  const pos: Record<string, [number, number]> = {};
  for (const a of pistas.filter((x) => x.grande || LATAM.has(x.iso)).sort((x, y) => Number(y.grande) - Number(x.grande))) {
    const c = METRO[a.codigo] ?? a.codigo;
    pos[c] ??= [+a.lat.toFixed(2), +a.lng.toFixed(2)];
  }
  writeFileSync(fileURLToPath(new URL("../public/aeropuertos-pos.json", import.meta.url)), JSON.stringify(pos) + "\n");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
