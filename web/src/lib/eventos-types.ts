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
  aeropuerto: { codigo: string; nombre: string; km: number } | null;
  fuente: string;
  url: string;
}
