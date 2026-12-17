import { mismoOrigen } from '@/lib/portal-auth'
import { AMBITO, validarRegistro } from '@/lib/medicion'
import { registrarPaso } from '@/lib/medicion-store'
import { visitaDeFicha } from '@/lib/ficha-visita'

/** Recibe los pasos del recorrido. Responde 204 aunque falle la base: medir nunca bloquea a nadie. */
export async function POST(request: Request) {
  if (!mismoOrigen(request)) return new Response(null, { status: 403 })
  const raw = await request.text()
  if (raw.length > 512) return new Response(null, { status: 413 })
  let registro
  try { registro = validarRegistro(JSON.parse(raw)) } catch { return new Response(null, { status: 400 }) }
  // El origen solo frena a otras webs; la ficha firmada frena a los scripts.
  const visita = visitaDeFicha(registro.ficha, AMBITO)
  if (!visita) return new Response(null, { status: 403 })
  try { await registrarPaso(registro, visita) } catch { /* Sin base o sin tabla se pierde el dato y nada más. */ }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
