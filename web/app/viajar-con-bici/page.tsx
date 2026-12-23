import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { AEROLINEAS, CONSEJOS, REVISADO } from "@/lib/bici";
import { SITE_URL } from "@/lib/config";

export const metadata: Metadata = { title: "Viajar con la bici en avión: cuánto cobra cada aerolínea", description: "Cómo cobran LATAM, Avianca, Copa, Aerolíneas Argentinas, SKY, JetSMART, Aeroméxico, Iberia, United y American por llevar tu bicicleta, y cómo embalarla.", alternates: { canonical: `${SITE_URL}/viajar-con-bici` } };

export default function Page() {
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>Viajar con la bici</Titular>
        <p className="care-event-meta">Cuánto cobra cada aerolínea y cómo embalarla.</p>
        <Escena><div className="care-calendar care-bici">
          <ul>{AEROLINEAS.map((a) => (
            <li key={a.nombre}><a href={a.url} target="_blank" rel="noopener noreferrer">
              <span><strong>{a.nombre}</strong><b>{a.cobro}</b><small>{a.detalle}</small></span><ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (abre la página de la aerolínea)</span>
            </a></li>
          ))}</ul>
          <p className="care-helper">Revisado en {REVISADO}, en la página de cada aerolínea. Los precios cambian y dependen de la ruta: confírmalos antes de comprar.</p>
        </div></Escena>
        <section className="care-guia care-consejos" aria-labelledby="consejos">
          <h2 id="consejos">Cómo embalarla</h2>
          <ol>{CONSEJOS.map(([t, d], i) => <li key={t}><span className="care-icon-box">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
        </section>
      </main>
      <CareFooter />
    </div>
  );
}
