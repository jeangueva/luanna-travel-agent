import { ArrowLeft, Bookmark, ChevronDown } from 'lucide-react'
import { Apoyanos } from './Apoyanos'

export const CONTACTO = 'team@luanna.app'

export function Brand() {
  return <a className="care-brand" href="/" aria-label="Luanna, inicio">luanna</a>
}

/** Marca al centro. `volver` muestra el regreso a la lista, en las páginas interiores. */
export function CareHeader({ volver = false, temporada = false }: { volver?: boolean; temporada?: boolean }) {
  return (
    <header className="care-header">
      <a className="care-skip" href="#contenido">Saltar al contenido</a>
      <div className="care-container care-header-inner care-header-site">
        <div>{volver && <a className="care-pill" href="/" aria-label="Volver a las competencias"><ArrowLeft size={18} aria-hidden="true" /> Volver</a>}{temporada && <a className="care-pill" href="/mis-carreras"><Bookmark size={18} aria-hidden="true" /> Mis carreras</a>}</div>
        <Brand />
        <nav aria-label="Principal" className="care-menu"><Apoyanos /><a className="care-pill" href="/ayuda">Ayuda</a></nav>
      </div>
    </header>
  )
}

export function CareFooter() {
  return (
    <footer className="care-footer">
      <div className="care-container care-footer-inner">
        <span>© {new Date().getFullYear()} Luanna</span>
        <nav aria-label="Información">
          <a href="/mis-carreras">Mis carreras</a>
          <a href="/carreras">Carreras por mes y ciudad</a>
          <a href="/guias">Guías</a>
          <a href="/organizadores">Para organizadores</a>
          <a href="/ayuda">Ayuda</a>
          <a href="/privacidad">Privacidad</a>
          <a href="/terminos">Términos</a>
          <a href="/plataforma">¿Problemas con una reserva?</a>
        </nav>
      </div>
    </footer>
  )
}

export const questions = [
  ['¿Qué hace Luanna?', 'Reúne competencias deportivas y te ayuda a organizar el viaje: alojamiento cerca del evento y vuelos a esa ciudad.'],
  ['¿Cuánto cuesta?', 'Nada. Si reservas un hotel o un vuelo desde nuestros enlaces, el sitio de reservas puede pagarnos una comisión. A ti no te cuesta más.'],
  ['¿Puedo inscribirme en la competencia aquí?', 'No. La inscripción se hace en la web del evento; la enlazamos en cada página.'],
  ['¿Las fechas son seguras?', 'Las tomamos de los organizadores y de calendarios deportivos, pero pueden cambiar. Confírmalas en la web del evento antes de pagar hotel o vuelo.'],
  ['¿Ustedes eligen los hoteles?', 'No los hemos visitado. Te mostramos los que están cerca del evento, y tú comparas precio, opiniones y condiciones.'],
  ['¿Quién me atiende si hay un problema con mi reserva?', 'El hotel, la aerolínea o el sitio donde pagaste. Si no sabes qué decirles, en "¿Problemas con una reserva?" te ayudamos a escribirles.'],
  ['Falta una competencia, ¿la pueden agregar?', `Sí. Escríbenos a ${CONTACTO} con el nombre y la web del evento.`],
] as const

export const questionsReserva = [
  ['¿Qué hace Luanna por mí?', 'Lee tu reserva contigo, te la resume en palabras simples y te deja listo un mensaje para la aerolínea o el hotel. Tú lo revisas y lo envías.'],
  ['¿Me aseguran que me devuelven el dinero?', 'No. Eso lo decide la aerolínea o el hotel, según tu reserva y las normas de cada país. Lo que sí hacemos es ayudarte a pedirlo de forma clara.'],
  ['¿Cuánto cuesta?', 'Nada. No pedimos tarjeta. Si decides buscar otro alojamiento desde nuestros enlaces, el sitio de reservas puede pagarnos una comisión; a ti no te cuesta más.'],
  ['¿Qué necesito tener a mano?', 'La confirmación de tu vuelo o de tu hotel: el correo, un PDF o una captura. Antes de compartirla, tapa números de tarjeta y documentos de identidad.'],
  ['¿Qué pasa con mis datos?', `Los usamos solo para leer tu reserva y preparar tu mensaje. Puedes pedir que los borremos escribiendo a ${CONTACTO}.`],
  ['¿Se guardan mis consultas?', 'Por ahora solo mientras tienes la página abierta. Si la recargas, la lista empieza de cero. Copia tu mensaje antes de salir.'],
] as const

export function Questions({ all = false, lista = questions }: { all?: boolean; lista?: readonly (readonly [string, string])[] }) {
  return (
    <div className="care-faq">
      {lista.slice(0, all ? undefined : 4).map(([q, a]) => (
        <details key={q}>
          <summary>{q}<ChevronDown size={20} aria-hidden="true" /></summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  )
}
