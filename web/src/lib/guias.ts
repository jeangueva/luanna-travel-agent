import type { Categoria } from "./eventos-types";

/** Una guía por deporte: qué llevar y cómo preparar el viaje. La lista de equipo sale de equipaje.ts. */
export const GUIAS: Partial<Record<Categoria, { titulo: string; bajada: string; consejos: [string, string][] }>> = {
  running: { titulo: "Qué llevar a una carrera de calle", bajada: "De un 10K a una maratón, sin olvidar nada ni cargar de más.", consejos: [
    ["No estrenes nada", "Zapatillas, medias, ropa y geles: todo probado antes en una tirada larga."],
    ["Lleva lo de la carrera en la mano", "Si se pierde la maleta, igual corres."],
    ["Recoge tu número el día antes", "Las colas crecen a última hora, y así conoces el camino a la salida."],
    ["Cena simple", "Algo que ya comas en casa. No es la noche para probar platos nuevos."]] },
  trail: { titulo: "Qué llevar a una carrera de trail", bajada: "Lo básico para la montaña y lo que casi siempre exigen.", consejos: [
    ["Revisa el material obligatorio", "Cambia en cada carrera y lo controlan. Sin él no sales."],
    ["Prueba el chaleco lleno", "Con agua y comida pesa y roza distinto."],
    ["Mira el clima de arriba, no el del pueblo", "En la cumbre puede hacer mucho más frío."],
    ["Guarda el recorrido en el reloj", "Y descarga el mapa: en la montaña suele no haber señal."]] },
  natacion: { titulo: "Qué llevar a una travesía en aguas abiertas", bajada: "Para nadar tranquilo en mar, lago o río.", consejos: [
    ["Pregunta por la temperatura del agua", "De eso depende si puedes, debes o no te dejan usar neopreno."],
    ["Lleva dos pares de lentes", "Uno claro y uno oscuro, según el sol."],
    ["Nada nunca solo al entrenar", "Con boya visible y alguien que te acompañe."],
    ["Protege cuello y axilas", "Con sal y neopreno, los roces aparecen rápido."]] },
  ciclismo: { titulo: "Qué llevar a un granfondo", bajada: "La bici, lo que va contigo y lo que evita quedarte a pie.", consejos: [
    ["Revisa la bici una semana antes", "Así hay tiempo si algo falla."],
    ["Llega dos días antes", "Armarla con calma evita sustos el día de la salida."],
    ["Confirma cuánto cobra tu aerolínea", "Cambia mucho de una a otra."],
    ["Come antes de tener hambre", "En una salida larga, si esperas, ya es tarde."]] },
  triatlon: { titulo: "Qué llevar a un triatlón", bajada: "Tres deportes, una sola maleta.", consejos: [
    ["Arma tres montones", "Agua, bici y carrera. Es la forma más fácil de ver qué falta."],
    ["Practica la transición", "Ponte casco y zapatos en el mismo orden, varias veces."],
    ["Llega dos días antes", "Hay que armar la bici, dejarla en boxes y recoger el número."],
    ["Marca tu lugar en boxes", "Cuenta las filas desde la entrada: cansado, todo se parece."]] },
  hyrox: { titulo: "Qué llevar a un HYROX", bajada: "Poco equipo, bien elegido.", consejos: [
    ["Elige zapatillas con agarre", "El trineo se empuja con los pies: si resbalas, cansa el doble."],
    ["Sal más lento", "Son 8 km en total. Los primeros se sienten fáciles y se pagan después."],
    ["Llega con tiempo", "Hay registro, calentamiento y turnos de salida."],
    ["Lleva ropa seca", "Después de sudar, afuera se siente el frío."]] },
};
