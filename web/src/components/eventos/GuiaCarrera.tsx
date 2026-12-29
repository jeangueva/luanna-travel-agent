import { Backpack, CalendarCheck, CloudSun, Gauge, Mountain } from "lucide-react";
import type { Evento } from "@/lib/eventos-types";
import { ALTA, CON_BICI } from "@/lib/afiliados";
import { condiciones } from "@/lib/condiciones";
import { fechaCorta } from "@/lib/fechas";
import { conPronostico, fraseLluvia, type Pronostico } from "@/lib/pronostico-tipos";

/** Cuándo conviene llegar, según la altura y si hay que armar la bici. */
export function cuandoLlegar(e: Pick<Evento, "categoria">, alt: number): string {
  if (alt >= ALTA) return "Unos días antes, si vives a nivel del mar: vas a sentir la altura.";
  return CON_BICI.includes(e.categoria) ? "Dos días antes, para armar la bici con calma." : "Un día antes como mínimo, para recoger tu número y descansar.";
}
const lluvia = (mm: number) => (mm < 25 ? "Casi no llueve" : mm < 100 ? "Puede llover algún día" : "Es época de lluvia");

/** Tres datos para preparar el viaje. Los calcula scripts/guia.ts. */
export function GuiaCarrera({ evento: e, pronostico: p = null }: { evento: Evento; /** Solo en los últimos días: reemplaza al clima habitual. */ pronostico?: Pronostico | null }) {
  const g = e.guia;
  if (!g) return <div className="care-guia"><Boton slug={e.slug} /></div>;
  const c = condiciones(conPronostico(e, p))!;
  const clima: [typeof CloudSun, string, string, string] = p ? [CloudSun, `Pronóstico, ${fechaCorta(p.dia).replace(/ \d+$/, "")}`, `${p.min} a ${p.max} °C`, `${fraseLluvia(p.lluvia)}.${p.viento >= 25 ? ` Viento de unos ${p.viento} km/h.` : ""}${e.categoria === "hyrox" ? " La competencia es bajo techo." : ""}`]
      : [CloudSun, "Clima habitual", `${g.min} a ${g.max} °C`, `${lluvia(g.lluvia)}.${e.categoria === "hyrox" ? " La competencia es bajo techo." : ""}`];
  const datos = [
    [Gauge, "Condiciones", c.nivel, `${c.porque}. No cuenta el recorrido.`],
    clima,
    [Mountain, "Altitud", `${g.alt.toLocaleString("es-PE")} m`, g.alt >= ALTA ? "Es altura: cuesta más respirar." : g.alt >= 1000 ? "Altura moderada." : "Sin efecto de la altura."],
    [CalendarCheck, "Cuándo llegar", "", cuandoLlegar(e, g.alt)],
  ] as const;
  return (
    <section className="care-guia" aria-labelledby="guia">
      <h2 id="guia">Antes de viajar</h2>
      <ul>{datos.map(([Icono, titulo, dato, texto]) => <li key={titulo}><span className="care-icon-box"><Icono size={22} aria-hidden="true" /></span><div><h3>{titulo}</h3>{dato && <strong>{dato}</strong>}<p>{texto}</p></div></li>)}</ul>
      <Boton slug={e.slug} />
      <p className="care-helper">{p ? <>Pronóstico de <a className="care-link" href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (<a className="care-link" href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>), resumido por Luanna. Puede cambiar: míralo otra vez el día antes.</> : "Clima promedio de ese mes, según CHELSA. El pronóstico aparece aquí unos 8 días antes."} Altitud de {e.precision === "sede" ? "la sede" : e.ciudad}.</p>
    </section>
  );
}

const Boton = ({ slug }: { slug: string }) => <p className="care-bici-enlace care-guia-acciones"><a className="care-button" href={`/preparar/${slug}`}><Backpack size={18} aria-hidden="true" /> Prepara tu carrera</a></p>;
