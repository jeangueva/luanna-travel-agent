import {
  listarHotelesActivosParaCron,
  marcarRevisionAuditoria,
} from '@/lib/auditor-store'
import { enviarMensual, enviarNovedades, enviarNuevas, enviarVuelosQueBajaron } from '@/lib/avisos-correo'
import { enviarReporteAuditoria } from '@/lib/correo'
import { iguales } from '@/lib/portal-auth'

/**
 * Endpoint invocado por el Cron de Cloudflare cada 6 horas (`POST /api/auditar/cron`)
 * para revisar todas las reservas de hotel activas antes de que venza su cancelación gratuita
 * y disparar la alerta por correo con el enlace afiliado de Stay22 / Travelpayouts.
 */
export async function POST(req: Request) {
  // Cierra en falso: sin secreto configurado, el cron no corre (antes quedaba abierto a cualquiera).
  const secretEsperado = process.env.REVALIDATE_SECRET || ''
  if (!secretEsperado) {
    return Response.json({ error: 'REVALIDATE_SECRET no configurado' }, { status: 503 })
  }
  const authHeader = req.headers.get('authorization') ?? ''
  const tokenRecibido = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!iguales(tokenRecibido, secretEsperado)) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  // Los avisos de competencias van primero y aparte: si algo falla aquí, lo demás sigue, y al revés.
  let avisos = 0
  for (const tarea of [enviarNovedades, enviarNuevas, enviarVuelosQueBajaron, enviarMensual]) {
    try { avisos += await tarea() } catch (e) { console.warn('avisos:', tarea.name, e instanceof Error ? e.message : e) }
  }

  const activos = await listarHotelesActivosParaCron()
  let revisados = 0
  let alertasEnviadas = 0

  for (const item of activos) {
    revisados += 1
    if (item.email && item.caso.ahorroNetoViajeroUsd > 0) {
      const res = await enviarReporteAuditoria(item.email, item.caso)
      if (res.enviado) {
        alertasEnviadas += 1
        await marcarRevisionAuditoria(item.id, 'alerta_enviada')
        continue
      }
    }
    await marcarRevisionAuditoria(item.id)
  }

  return Response.json({
    ok: true,
    revisados,
    alertasEnviadas,
    avisos,
    timestamp: new Date().toISOString(),
  })
}
