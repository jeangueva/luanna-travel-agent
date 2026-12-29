import type { Metadata } from "next";
import { Titular } from "@/components/care/Escena";
import { Paisajes } from "@/components/care/Paisajes";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { SITE_URL } from "@/lib/config";
import { calendario, proximos } from "@/lib/eventos";
import { MIN_CIUDAD, ciudades, meses } from "@/lib/lugares";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Carreras por mes y por ciudad", description: "Elige un mes o una ciudad y mira qué carreras, triatlones, travesías y HYROX hay, con hoteles cerca y vuelos.", alternates: { canonical: `${SITE_URL}/carreras` } };

export default async function Page() {
  const prox = proximos(await calendario());
  const grupos = [["Por mes", meses(prox)], ["Por ciudad", ciudades(prox).filter((c) => c.lista.length >= MIN_CIUDAD)]] as const;
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-home">
        <div className="care-hero"><Paisajes deporte="running" />
          <Titular>Carreras por mes y por ciudad</Titular>
          <div className="care-glass"><div className="care-calendar">
            {grupos.map(([titulo, lista]) => <nav key={titulo} className="care-otros-paises care-indice" aria-label={titulo}><h2>{titulo}</h2><ul>{lista.map((g) => <li key={g.slug}><a href={`/carreras/${g.slug}`}>{g.nombre} <span>{g.lista.length}</span></a></li>)}</ul></nav>)}
          </div></div>
        </div>
      </main>
      <CareFooter />
    </div>
  );
}
