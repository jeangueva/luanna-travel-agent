import { calendarioCon } from "./ics";
import type { Categoria } from "./eventos-types";
import { diasFaltantes, sumarDias } from "./fechas";

/** Planes generales para terminar bien, no para una marca. Sube de a poco y afloja cada cuarta semana. */
export const NIVELES = [["empiezo", "Empiezo"], ["corro", "Ya corro seguido"]] as const;
export type Nivel = (typeof NIVELES)[number][0];

interface Meta { nombre: string; km: number; semanas: number; afloje: number; larga: Record<Nivel, [number, number]>; suave: Record<Nivel, number> }
/** larga = [primera semana, la más larga], en km. afloje = semanas más suaves antes de la de la carrera. */
export const METAS: Record<string, Meta> = {
  "5k": { nombre: "5K", km: 5, semanas: 8, afloje: 1, larga: { empiezo: [3, 6], corro: [6, 10] }, suave: { empiezo: 3, corro: 5 } },
  "10k": { nombre: "10K", km: 10, semanas: 10, afloje: 1, larga: { empiezo: [5, 10], corro: [8, 14] }, suave: { empiezo: 4, corro: 6 } },
  "21k": { nombre: "Media maratón", km: 21, semanas: 12, afloje: 1, larga: { empiezo: [8, 18], corro: [12, 20] }, suave: { empiezo: 5, corro: 8 } },
  "42k": { nombre: "Maratón", km: 42, semanas: 18, afloje: 2, larga: { empiezo: [12, 30], corro: [16, 32] }, suave: { empiezo: 6, corro: 10 } },
  "20k-trail": { nombre: "20K de trail", km: 20, semanas: 12, afloje: 1, larga: { empiezo: [8, 16], corro: [10, 20] }, suave: { empiezo: 5, corro: 8 } },
  "50k-trail": { nombre: "50K de trail", km: 50, semanas: 20, afloje: 2, larga: { empiezo: [14, 32], corro: [18, 38] }, suave: { empiezo: 7, corro: 10 } },
};

/** Solo running y trail: los otros deportes necesitan planes con varias disciplinas. */
export function metasDe(categoria: Categoria, detalle = ""): string[] {
  if (categoria === "trail") return ["20k-trail", "50k-trail"];
  if (categoria !== "running") return [];
  const d = detalle.toLowerCase(), hay = [
    /(^|\D)5k\b/.test(d) && "5k", /(^|\D)10k\b/.test(d) && "10k", /media marat/.test(d) && "21k", /marat/.test(d.replace(/media marat[oó]n/g, "")) && "42k",
  ].filter((x): x is string => Boolean(x));
  return hay.length ? hay : ["5k", "10k", "21k", "42k"];
}

export interface Sesion { fecha: string; titulo: string; detalle: string }
export interface Semana { numero: number; desde: string; hasta: string; tipo: "sube" | "descarga" | "afloja" | "carrera"; larga: number; sesiones: Sesion[] }
export interface Plan { meta: Meta; semanas: Semana[]; /** No alcanza el tiempo para el plan completo. */ corto: boolean; /** Ni cerca: la tirada más larga queda bajo el 60 % de la distancia. */ insuficiente: boolean }

export function crearPlan({ carrera, nombre, meta, nivel, hoy }: { carrera: string; nombre: string; meta: string; nivel: Nivel; hoy: string }): Plan | null {
  const m = METAS[meta];
  const quedan = m ? Math.floor((diasFaltantes(carrera, new Date(`${hoy}T12:00:00`)) + 1) / 7) : 0;
  if (!m || quedan < 2) return null;
  const total = Math.min(m.semanas, quedan), trail = meta.endsWith("trail"), [inicio, pico] = m.larga[nivel], suave = m.suave[nivel];
  const afloje = Math.min(m.afloje, total - 1);
  // El paso sale del plan completo: con menos semanas se llega a menos, no se sube más rápido.
  const subidas = Array.from({ length: m.semanas - m.afloje - 1 }, (_, i) => i + 1).filter((n) => n % 4).length;
  const paso = (pico - inicio) / Math.max(1, subidas - 1);
  let subida = -1, tope = inicio;
  const semanas = Array.from({ length: total }, (_, i): Semana => {
    const numero = i + 1, hasta = sumarDias(carrera, -7 * (total - numero)), faltan = total - numero;
    const tipo = faltan === 0 ? "carrera" : faltan <= afloje ? "afloja" : numero % 4 === 0 ? "descarga" : "sube";
    let larga: number;
    if (tipo === "sube") { subida++; tope = Math.min(pico, inicio + paso * subida); larga = tope; }
    else if (tipo === "descarga") larga = tope * 0.7;
    else larga = tope * (faltan === 1 ? 0.5 : 0.7);
    larga = Math.max(3, Math.round(larga));
    const dia = (n: number) => sumarDias(hasta, n);
    const lugar = trail ? " Si puedes, en tierra y con subidas." : "";
    if (tipo === "carrera") return { numero, desde: dia(-6), hasta, tipo, larga: m.km, sesiones: [
      { fecha: dia(-5), titulo: `Suave, ${Math.min(5, suave)} km`, detalle: "Muy cómodo, para soltar las piernas." },
      { fecha: dia(-3), titulo: "Corto, 3 km", detalle: "Suave, con 4 aceleraciones de 20 segundos." },
      { fecha: hasta, titulo: nombre, detalle: "Sal más lento de lo que te pide el cuerpo. No estrenes nada." },
    ] };
    const calidad = trail
      ? { titulo: `Subidas, ${nivel === "empiezo" ? 6 : 8} × 1 minuto`, detalle: "Fuerte cuesta arriba, baja caminando o al trote. Calienta 10 minutos antes." }
      : numero % 2 ? { titulo: `Cambios de ritmo, ${nivel === "empiezo" ? 6 : 8} × 1 minuto`, detalle: "Rápido pero controlado, con 2 minutos suaves entre cada uno. Calienta 10 minutos antes." }
        : { titulo: `Ritmo sostenido, ${nivel === "empiezo" ? 15 : 25} minutos`, detalle: "A un ritmo en el que solo te salen frases cortas. Calienta 10 minutos antes." };
    const sesiones = [
      { fecha: dia(-5), titulo: `Suave, ${suave} km`, detalle: "Puedes conversar mientras corres." },
      tipo === "sube" ? { fecha: dia(-3), ...calidad } : { fecha: dia(-3), titulo: `Suave, ${suave} km`, detalle: "Semana más ligera: sin apurarte." },
      ...(nivel === "corro" && tipo === "sube" ? [{ fecha: dia(-2), titulo: `Suave, ${suave} km`, detalle: "Muy cómodo, para recuperar." }] : []),
      { fecha: hasta, titulo: `Larga, ${larga} km`, detalle: `Lenta y cómoda.${m.km >= 21 ? " Practica lo que vas a comer y tomar en la carrera." : ""}${lugar}` },
    ];
    return { numero, desde: dia(-6), hasta, tipo, larga, sesiones };
  });
  return { meta: m, semanas, corto: quedan < m.semanas, insuficiente: quedan < m.semanas && tope < m.km * 0.6 };
}

export function planIcs(plan: Plan, slug: string, nombre: string, ahora = new Date()): string {
  return calendarioCon(plan.semanas.flatMap((s) => s.sesiones).filter((x) => x.titulo !== nombre).map((x) => ({
    uid: `plan-${slug}-${x.fecha}@luanna.app`, inicio: x.fecha, fin: x.fecha, titulo: x.titulo, detalle: x.detalle,
  })), `Entrenar: ${nombre}`, ahora);
}
