import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Brand } from '@/components/care/Shell'
import { EntrarNumeros, SalirNumeros } from '@/components/care/EntrarNumeros'
import { claveAdmin, COOKIE_PORTAL, sujetoDeSesion } from '@/lib/portal-auth'
import { NOMBRE_PASO, PASOS } from '@/lib/medicion'
import { resumenPasos, type Conteo } from '@/lib/medicion-store'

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

export default async function Page() {
  const secret = claveAdmin()
  const esAdmin = sujetoDeSesion((await cookies()).get(COOKIE_PORTAL)?.value, secret) === 'admin'
  let datos: Awaited<ReturnType<typeof resumenPasos>> | null = null
  let fallo = false
  if (esAdmin) { try { datos = await resumenPasos(30) } catch { fallo = true } }

  return (
    <div className="care">
      <header className="care-header"><div className="care-container care-header-inner"><Brand />{esAdmin && <SalirNumeros />}</div></header>
      <main className="care-narrow care-workspace" id="contenido">
        <div className="care-workspace-heading">
          <h1>Números</h1>
          <p>Cuántas visitas llegaron a cada paso en los últimos 30 días. Cada visita cuenta una vez por paso.</p>
        </div>
        {!esAdmin && <EntrarNumeros configurado={Boolean(secret)} />}
        {fallo && <p className="care-error" role="alert">No pudimos leer los datos. Revisa que la migración 005_care_pasos.sql esté aplicada.</p>}
        {datos && <div className="care-result">
          <Tabla titulo="Reservas reales" conteo={datos.real} />
          <Tabla titulo="Ejemplo (/demo)" conteo={datos.demo} />
          <p className="care-helper">No se guarda la IP, no se usan cookies y no se guarda nada de la reserva.</p>
        </div>}
      </main>
    </div>
  )
}
