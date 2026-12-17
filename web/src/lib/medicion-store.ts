import { neon } from '@neondatabase/serverless'
import { PASOS, type Paso, type Registro } from './medicion'

function database() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL no configurada')
  return neon(url)
}

/** Cada paso cuenta una sola vez por visita. */
export async function registrarPaso(r: Omit<Registro, 'ficha'>, visita: string): Promise<void> {
  await database()`INSERT INTO care_pasos (visita, paso, reserva, demo)
    VALUES (${visita}, ${r.paso}, ${r.reserva}, ${r.demo})
    ON CONFLICT (visita, paso) DO NOTHING`
}

export type Conteo = Record<Paso, { vuelo: number; hotel: number }>
export const conteoVacio = (): Conteo =>
  Object.fromEntries(PASOS.map(p => [p, { vuelo: 0, hotel: 0 }])) as Conteo

/** Visitas por paso en los últimos `dias` días, separando reservas reales y ejemplo. */
export async function resumenPasos(dias = 30): Promise<{ real: Conteo; demo: Conteo }> {
  const rows = await database()`SELECT paso, reserva, demo, count(*)::int AS n FROM care_pasos
    WHERE creado > now() - make_interval(days => ${dias}) GROUP BY paso, reserva, demo`
  const out = { real: conteoVacio(), demo: conteoVacio() }
  for (const r of rows) {
    const fila = (r.demo ? out.demo : out.real)[r.paso as Paso]
    if (fila && (r.reserva === 'vuelo' || r.reserva === 'hotel')) fila[r.reserva as 'vuelo' | 'hotel'] = r.n
  }
  return out
}
