import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { DondeConseguir } from "@/components/eventos/DondeConseguir";
import { TarjetaEvento } from "@/components/eventos/TarjetaEvento";
import { SITE_URL } from "@/lib/config";
import { cosasDe } from "@/lib/equipaje";
import { calendario, proximos } from "@/lib/eventos";
import { esCategoria } from "@/lib/eventos-types";
import { GUIAS } from "@/lib/guias";

export const revalidate = 3600;
type Props = { params: Promise<{ deporte: string }> };
async function cargar({ params }: Props) { const { deporte: d } = await params, g = esCategoria(d) ? GUIAS[d] : undefined; return g && esCategoria(d) ? { d, g } : null; }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const x = await cargar(props);
  return x ? { title: x.g.titulo, description: `${x.g.bajada} Lista de equipo y consejos para el viaje.`, alternates: { canonical: `${SITE_URL}/guias/${x.d}` } } : { title: "Guía no encontrada" };
}

export default async function Page(props: Props) {
  const x = await cargar(props);
  if (!x) notFound();
  const cosas = cosasDe(x.d), prox = proximos(await calendario(), undefined, x.d).slice(0, 3);
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{x.g.titulo}</Titular>
        <p className="care-event-meta">{x.g.bajada}</p>
        <Escena><div className="care-calendar">
          <ul className="care-filas care-lista-guia">{cosas.map((c) => <li key={c.id}><div><span><strong>{c.nombre}</strong>{c.nota && <small>{c.nota}</small>}</span></div></li>)}</ul>
          <div className="care-more"><DondeConseguir cosas={cosas} texto="Ver dónde conseguirlo" /></div>
        </div></Escena>
        <section className="care-guia care-consejos" aria-labelledby="consejos"><h2 id="consejos">Consejos</h2>
          <ol>{x.g.consejos.map(([t, d], i) => <li key={t}><span className="care-icon-box">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
        </section>
        {prox.length > 0 && <section className="care-parecidas" aria-labelledby="proximas"><h2 id="proximas">Elige tu carrera</h2><ul className="care-event-list">{prox.map((e) => <li key={e.slug}><TarjetaEvento evento={e} /></li>)}</ul></section>}
      </main>
      <CareFooter />
    </div>
  );
}
