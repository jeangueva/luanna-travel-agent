import type { Metadata } from 'next'
import { ConsolaAncla } from '@/components/plataforma/ConsolaAncla'
import { crearFicha } from '@/lib/ficha-visita'
import { AMBITO } from '@/lib/medicion'

// Cada carga recibe su propia ficha de medición, así que la página no se cachea.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Prueba una revisión', robots: { index: false, follow: false } }

export default function Page() {
  return <ConsolaAncla demo ficha={crearFicha(AMBITO) ?? ''} />
}
