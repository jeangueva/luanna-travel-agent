import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Brand } from '@/components/care/Shell'
import { EntrarNumeros, SalirNumeros } from '@/components/care/EntrarNumeros'
import { claveAdmin, COOKIE_PORTAL, sujetoDeSesion } from '@/lib/portal-auth'
import { NOMBRE_PASO, PASOS } from '@/lib/medicion'
import { resumenPasos, type Conteo } from '@/lib/medicion-store'
import { resumenClics, type ResumenClics } from '@/lib/clics-store'
import { contarAvisos } from '@/lib/avisos-store'
import { calendario } from '@/lib/eventos'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Números', robots: { index: false, follow: false } }

const total = (c: Conteo, p: (typeof PASOS)[number]) => c[p].vuelo + c[p].hotel

function Tabla({ titulo, conteo }: { titulo: string; conteo: Conteo }) {
  const base = total(conteo, 'inicio')
  return (
    <section className="care-panel">
      <h2>{titulo}</h2>
      <div className="care-table-wrap">
        <table className="care-table">
          <thead><tr><th scope="col">Paso</th><th scope="col">Vuelo</th><th scope="col">Hotel</th><th scope="col">Total</th><th scope="col">De quienes abrieron</th></tr></thead>
          <tbody>
            {PASOS.map(p => (
              <tr key={p}>
                <th scope="row">{NOMBRE_PASO[p]}</th>
                <td>{conteo[p].vuelo}</td><td>{conteo[p].hotel}</td><td>{total(conteo, p)}</td>
                <td>{base ? `${Math.round((total(conteo, p) / base) * 100)}%` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Calendario({ r, nombres }: { r: ResumenClics; nombres: Map<string, string> }) {
  const t = r.total
  const filas: [string, number][] = [['Entraron a la lista', t.portada], ['Abrieron una competencia', t.ver], ['Tocaron el mapa de hoteles', t.mapa], ['Fueron a ver más hoteles', t.hoteles], ['Fueron a buscar vuelos', t.vuelos], ['Fueron a inscribirse o ver detalles', t.web], ['Pidieron avisos', t.avisame], ['Invitaron a su grupo', t.compartir], ['Añadieron al calendario', t.calendario], ['Compartieron la imagen de su carrera', t.cuenta], ['Compartieron su medalla', t.medalla], ['Compartieron su año en carreras', t.anio], ['Abrieron Prepara tu carrera', t.preparar], ['Fueron a la tienda', t.tienda], ['Fueron a eSIM, seguro, traslado o tours', t.socio], ['Tocaron una carrera patrocinada', t.destacada]]
  return (
    <>
      <section className="care-panel">
        <h2>Competencias</h2>
        <div className="care-table-wrap"><table className="care-table"><thead><tr><th scope="col">Qué hicieron</th><th scope="col">Visitas</th></tr></thead><tbody>{filas.map(([n, v]) => <tr key={n}><th scope="row">{n}</th><td>{v}</td></tr>)}</tbody></table></div>
      </section>
      <section className="care-panel">
        <h2>Las que más interesan</h2>
        {r.competencias.length ? <div className="care-table-wrap"><table className="care-table"><thead><tr><th scope="col">Competencia</th><th scope="col">Vistas</th><th scope="col">Mapa</th><th scope="col">Hoteles</th><th scope="col">Vuelos</th></tr></thead><tbody>{r.competencias.map(c => <tr key={c.slug}><th scope="row">{nombres.get(c.slug) ?? c.slug}</th><td>{c.ver}</td><td>{c.mapa}</td><td>{c.hoteles}</td><td>{c.vuelos}</td></tr>)}</tbody></table></div> : <p>Aún no hay visitas.</p>}
      </section>
    </>
  )
}

export default async function Page() {
  const secret = claveAdmin()
  const esAdmin = sujetoDeSesion((await cookies()).get(COOKIE_PORTAL)?.value, secret) === 'admin'
  let datos: Awaited<ReturnType<typeof resumenPasos>> | null = null
  let fallo = false
  let clics: ResumenClics | null = null
  let falloClics = false
  let avisos: Awaited<ReturnType<typeof contarAvisos>> | null = null
  let nombres = new Map<string, string>()
  if (esAdmin) {
    try { datos = await resumenPasos(30) } catch { fallo = true }
    try { clics = await resumenClics(30); nombres = new Map((await calendario()).map(e => [e.slug, e.nombre])) } catch { falloClics = true }
    try { avisos = await contarAvisos() } catch { /* Falta la migración 007. */ }
  }

  return (
    <div className="care">
      <header className="care-header"><div className="care-container care-header-inner"><Brand />{esAdmin && <SalirNumeros />}</div></header>
      <main className="care-narrow care-workspace" id="contenido">
        <div className="care-workspace-heading">
          <h1>Números</h1>
          <p>Últimos 30 días. Cada visita cuenta una vez por acción.</p>
        </div>
        {!esAdmin && <EntrarNumeros configurado={Boolean(secret)} />}
        {falloClics && <p className="care-error" role="alert">Falta aplicar la migración 006_calendario_clics.sql para ver las competencias.</p>}
        {clics && <div className="care-result"><Calendario r={clics} nombres={nombres} /></div>}
        {esAdmin && !avisos && <p className="care-error" role="alert">Falta aplicar la migración 007_calendario_avisos.sql para ver los avisos.</p>}
        {avisos && <section className="care-panel" style={{ marginTop: 'var(--care-6)' }}>
          <h2>Esperan avisos</h2>
          {avisos.length ? <div className="care-table-wrap"><table className="care-table"><thead><tr><th scope="col">Competencia</th><th scope="col">Personas</th></tr></thead><tbody>{avisos.map(a => <tr key={a.slug}><th scope="row">{nombres.get(a.slug) ?? a.slug}</th><td>{a.n}</td></tr>)}</tbody></table></div> : <p>Aún nadie.</p>}
        </section>}
        {fallo && <p className="care-error" role="alert">Falta aplicar la migración 005_care_pasos.sql para ver la ayuda con reservas.</p>}
        {datos && <div className="care-result" style={{ marginTop: 'var(--care-6)' }}>
          <Tabla titulo="Ayuda con reservas" conteo={datos.real} />
          <Tabla titulo="Ayuda con reservas: ejemplo" conteo={datos.demo} />
          <p className="care-helper">No se guarda la IP, no se usan cookies y no se guarda nada de la reserva ni la ciudad de salida.</p>
        </div>}
      </main>
    </div>
  )
}
