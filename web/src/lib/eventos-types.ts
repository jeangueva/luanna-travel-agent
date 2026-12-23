/** Deportes del calendario, en el orden en que se muestran. */
export const CATEGORIAS = ["running", "trail", "natacion", "ciclismo", "triatlon", "duatlon", "acuatlon", "acuabike", "hyrox"] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  running: "Running",
  trail: "Trail running",
  natacion: "Natación",
  ciclismo: "Ciclismo",
  triatlon: "Triatlón",
  duatlon: "Duatlón",
  acuatlon: "Acuatlón",
  acuabike: "Acuabike",
  hyrox: "HYROX",
};

export const DESCRIPCION_CATEGORIA: Record<Categoria, string> = {
  running: "Carreras de calle: 10K, medias maratones y maratones.",
  trail: "Carreras de montaña y ultras.",
  natacion: "Travesías y competencias en aguas abiertas.",
  ciclismo: "Granfondos, ruta y bici de montaña.",
  triatlon: "Natación, bici y carrera, en todas las distancias.",
  duatlon: "Carrera, bici y carrera.",
  acuatlon: "Natación y carrera.",
  acuabike: "Natación y bici.",
  hyrox: "Carrera y estaciones de fuerza, bajo techo.",
};

export function esCategoria(value: string): value is Categoria {
  return (CATEGORIAS as readonly string[]).includes(value);
}

/** Altitud en metros, temperaturas habituales del mes en °C y lluvia en mm. La calcula scripts/guia.ts. */
export interface Guia { alt: number; max: number; min: number; lluvia: number }

/** Una fila de data/eventos.json. La genera scripts/importar-eventos.ts. */
export interface Evento {
  slug: string;
  nombre: string;
  categoria: Categoria;
  /** YYYY-MM-DD */
  inicio: string;
  fin: string;
  ciudad: string;
  pais: string;
  iso: string;
  lat: number;
  lng: number;
  /** 'sede' = punto del evento; 'ciudad' = centro de la ciudad, porque la fuente no da más. */
  precision: "sede" | "ciudad";
  /** Punto que acepta el mapa de Stay22, a pocos cientos de metros del real. "ciudad" = solo acepta el nombre de la ciudad. null = no hay mapa. Sin valor = el propio lat/lng. */
  mapa?: { lat: number; lng: number } | "ciudad" | null;
  aeropuerto: { codigo: string; nombre: string; km: number } | null;
  fuente: string;
  /** Página del evento, o la de inscripción si está abierta. */
  url: string;
  /** Distancias o formato, en una línea. */
  detalle?: string;
  /** La fuente dice que ya se puede comprar la inscripción. */
  abierta?: boolean;
  guia?: Guia;
}

/** Sitios a los que puede enlazar cada fuente. El calendario se publica sin revisión humana. */
const SITIOS = new Map<string, string[]>(Object.entries({
  "Finisher Data": ["finisherdata.com"],
  HYROX: ["hyrox.com"],
  "UTMB World Series": ["utmb.world", "wser.org"],
  GFNY: ["gfny.com"],
  "Worlds Marathons": ["worldsmarathons.com"],
  Oceanman: ["oceanmanswim.com"],
  "World Triathlon": ["triathlon.org"],
  "L'Étape": ["letapeseries.com", "letapeczech.cz", "letapedutourdefrance.com"],
  XTERRA: ["xterraplanet.com"],
  "Publicado en prensa": ["ironman.com", "elnuevodia.com", "ntn24.com", "laestrella.com.pa", "record.com.mx", "verdesmares.com.br"],
  // Agregadas a mano después de comprobar la fecha en la web del organizador.
  "Sitio oficial": ["maratondebuenosaires.com", "maratonmedellin.com", "maratonaoficialdebh.com.br", "mediamaratondelsol.com", "prefeitura.poa.br"],
}));
export function enlacePermitido(url: unknown, fuente: string): boolean {
  try {
    const u = new URL(String(url));
    if (u.protocol !== "https:" || u.username || u.port) return false;
    // Lo mandó el organizador y alguien del equipo lo aprobó a mano: su web puede ser cualquiera.
    if (fuente === "Organizador") return true;
    return (SITIOS.get(fuente) ?? []).some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`));
  } catch { return false; }
}
/** Letras, números y puntuación corriente: ni etiquetas, ni enlaces, ni caracteres invisibles. */
export const textoSano = (t: unknown): t is string => typeof t === "string" && t.length > 1 && t.length <= 120 && /^[\p{L}\p{M}\p{N} .,:;'’"“”&+\-–—()/!¡°º#]+$/u.test(t) && !/https?:|www\./i.test(t);
