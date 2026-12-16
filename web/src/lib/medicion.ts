/**
 * Medición del recorrido de revisión (ver migrations/005_care_pasos.sql).
 * Solo cuenta en qué paso se queda la gente; nunca guarda datos de la reserva.
 */
export const AMBITO = 'care'
export const PASOS = ['inicio', 'enviada', 'fallo', 'resultado', 'mensaje', 'copiado', 'alojamientos'] as const
export type Paso = (typeof PASOS)[number]
export type Reserva = 'vuelo' | 'hotel'
export interface Registro { paso: Paso; reserva: Reserva; demo: boolean; ficha: string }

export const NOMBRE_PASO: Record<Paso, string> = {
  inicio: 'Abrieron el formulario',
  enviada: 'Enviaron su reserva',
  fallo: 'No pudimos leerla',
  resultado: 'Vieron el resultado',
  mensaje: 'Prepararon el mensaje',
  copiado: 'Copiaron el mensaje',
  alojamientos: 'Buscaron otro alojamiento',
}

export function validarRegistro(input: unknown): Registro {
  const e = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  if (!PASOS.includes(e.paso as Paso)) throw new Error('Paso inválido.')
  if (e.reserva !== 'vuelo' && e.reserva !== 'hotel') throw new Error('Reserva inválida.')
  if (typeof e.ficha !== 'string' || e.ficha.length > 120) throw new Error('Falta la ficha de la visita.')
  return { paso: e.paso as Paso, reserva: e.reserva, demo: e.demo === true, ficha: e.ficha }
}

/** Lo envía el navegador sin bloquear nada. Sin ficha (servidor sin clave) no mide. */
export function medir(registro: Registro) {
  if (!registro.ficha) return
  try {
    const cuerpo = JSON.stringify(registro)
    if (!navigator.sendBeacon?.('/api/medicion', new Blob([cuerpo], { type: 'application/json' }))) {
      void fetch('/api/medicion', { method: 'POST', body: cuerpo, headers: { 'Content-Type': 'application/json' }, keepalive: true })
    }
  } catch { /* Medir nunca debe romper la página. */ }
}
