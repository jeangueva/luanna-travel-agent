import type { Metadata } from "next";
import { Escena, Titular } from "@/components/care/Escena";
import { CareFooter, CareHeader } from "@/components/care/Shell";
import { esIdAviso } from "@/lib/avisos";
import { buscarNota } from "@/lib/cuenta-store";
import { calendario } from "@/lib/eventos";
import { ASPECTOS } from "@/lib/notas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu calificación", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = esIdAviso(id) ? await buscarNota(id) : null;
  const e = n && (await calendario()).find((x) => x.slug === n.slug);
  const boton = (texto: string, accion: string, clase: string) => <form method="post" action={`/api/notas/${id}`}><input type="hidden" name="accion" value={accion} /><button className={clase}>{texto}</button></form>;
  return (
    <div className="care">
      <CareHeader volver />
      <main id="contenido" className="care-event-page">
        <Titular>{!n ? "Aquí no hay ninguna calificación" : n.confirmada ? "Gracias por calificar" : "Publica tu calificación"}</Titular>
        {e && <p className="care-event-meta">{e.nombre}</p>}
        <Escena><div className="care-flight care-aviso-estado">
          {!n ? <><p>La borraste, venció o la reemplazaste por otra.</p><a className="care-button" href="/">Ver competencias</a></> : <>
            <dl className="care-propuesta">{ASPECTOS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{n[k]} de 5</dd></div>)}</dl>
            <p>{n.confirmada ? "Ya cuenta en el promedio. Puede tardar hasta una hora en verse." : "Solo se muestra el promedio, nunca tu correo."}</p>
            {!n.confirmada && boton("Publicar", "publicar", "care-button")}
            {n.confirmada && e && <a className="care-button" href={`/eventos/${e.categoria}/${e.slug}`}>Ver la carrera</a>}
            {boton("Borrar mi calificación", "borrar", "care-text-link")}
          </>}
        </div></Escena>
      </main>
      <CareFooter />
    </div>
  );
}
