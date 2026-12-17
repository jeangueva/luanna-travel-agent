import { createHmac, randomBytes } from 'node:crypto'
import { claveAdmin, iguales } from './portal-auth'

/**
 * Ficha firmada que la página entrega con cada carga. Sin ella no se cuenta
 * ningún paso, y con ella cada paso cuenta una sola vez: un script no puede
 * inflar las cifras sin cargar la página una y otra vez.
 * `ambito` ata la ficha a un uso (hoy solo 'care', el recorrido de revisión).
 */
export const DURACION_FICHA = 2 * 60 * 60

const firma = (secret: string, ambito: string, vence: string, visita: string) =>
  createHmac('sha256', secret).update(`ancla-evento:${ambito}:${vence}:${visita}`).digest('hex')

export function crearFicha(ambito: string, now = Date.now()): string | null {
  const secret = claveAdmin()
  if (!secret) return null
  const vence = String(Math.floor(now / 1000) + DURACION_FICHA)
  const visita = randomBytes(12).toString('hex')
  return `${vence}.${visita}.${firma(secret, ambito, vence, visita)}`
}

/** Devuelve el id de la visita si la ficha es auténtica, vigente y de ese ámbito. */
export function visitaDeFicha(ficha: unknown, ambito: string, now = Date.now()): string | null {
  const secret = claveAdmin()
  if (!secret || typeof ficha !== 'string' || !/^\d{10}\.[a-f0-9]{24}\.[a-f0-9]{64}$/.test(ficha)) return null
  const [vence, visita, recibida] = ficha.split('.')
  const ahora = Math.floor(now / 1000)
  if (Number(vence) <= ahora || Number(vence) > ahora + DURACION_FICHA) return null
  return iguales(recibida, firma(secret, ambito, vence, visita)) ? visita : null
}
