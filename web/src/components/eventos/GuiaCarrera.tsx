import { CalendarCheck, CloudSun, Mountain } from "lucide-react";
import type { Categoria, Evento } from "@/lib/eventos-types";

const CON_BICI: readonly Categoria[] = ["ciclismo", "triatlon", "duatlon", "acuabike"];
const ALTA = 2000;

/** Cuándo conviene llegar, según la altura y si hay que armar la bici. */
export function cuandoLlegar(e: Pick<Evento, "categoria">, alt: number): string {
  if (alt >= ALTA) return "Unos días antes, si vives a nivel del mar: vas a sentir la altura.";
  return CON_BICI.includes(e.categoria) ? "Dos días antes, para armar la bici con calma." : "Un día antes como mínimo, para recoger tu número y descansar.";
}
const lluvia = (mm: number) => (mm < 25 ? "Casi no llueve" : mm < 100 ? "Puede llover algún día" : "Es época de lluvia");

/** Tres datos para preparar el viaje. Los calcula scripts/guia.ts. */
export function GuiaCarrera({ evento: e }: { evento: Evento }) {
  const g = e.guia;
  if (!g) return null;
  const datos = [
    [CloudSun, "Clima habitual", `${g.min} a ${g.max} °C`, `${lluvia(g.lluvia)}.${e.categoria === "hyrox" ? " La competencia es bajo techo." : ""}`],
    [Mountain, "Altitud", `${g.alt.toLocaleString("es-PE")} m`, g.alt >= ALTA ? "Es altura: cuesta más respirar." : g.alt >= 1000 ? "Altura moderada." : "Sin efecto de la altura."],
    [CalendarCheck, "Cuándo llegar", "", cuandoLlegar(e, g.alt)],
  ] as const;
  return (
    <section className="care-guia" aria-labelledby="guia">
      <h2 id="guia">Antes de viajar</h2>
      <ul>{datos.map(([Icono, titulo, dato, texto]) => <li key={titulo}><span className="care-icon-box"><Icono size={22} aria-hidden="true" /></span><div><h3>{titulo}</h3>{dato && <strong>{dato}</strong>}<p>{texto}</p></div></li>)}</ul>
      {CON_BICI.includes(e.categoria) && <p className="care-bici-enlace"><a className="care-button care-button-secondary" href="/viajar-con-bici">Viajar con la bici: cuánto cobra cada aerolínea</a></p>}
      <p className="care-helper">Clima promedio de ese mes, según CHELSA. Confirma el pronóstico antes de viajar. Altitud de {e.precision === "sede" ? "la sede" : e.ciudad}.</p>
    </section>
  );
}
