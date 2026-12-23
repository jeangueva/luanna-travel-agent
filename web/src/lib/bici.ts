/**
 * Cómo cobra cada aerolínea por llevar una bicicleta. Sale de sus páginas
 * oficiales, revisadas en diciembre de 2026. Cambia seguido: por eso cada una
 * enlaza a su página y no damos un precio cuando la aerolínea no lo publica.
 */
export const REVISADO = "diciembre de 2026";
export interface Aerolinea { nombre: string; cobro: string; detalle: string; url: string }
export const AEROLINEAS: Aerolinea[] = [
  { nombre: "LATAM", cobro: "Cargo extra según la ruta", detalle: "Va como equipaje especial. El precio de tu vuelo aparece en Mis viajes.", url: "https://www.latamairlines.com/us/es/centro-ayuda/preguntas/equipaje/especial/equipaje-deportivo" },
  { nombre: "Avianca", cobro: "Cargo fijo por bicicleta", detalle: "Cambia según la región; desde o hacia Norteamérica parte en unos US$ 150.", url: "https://www.avianca.com/es/mi-reserva/servicios/gestiona-tu-reserva/tarifas-de-servicios-adicionales" },
  { nombre: "Copa Airlines", cobro: "US$ 150 por bicicleta", detalle: "Aparte de tu equipaje incluido. Hasta 45 kg y en embalaje rígido.", url: "https://www.copaair.com/es-gs/informacion-al-viajar/informacion-de-equipaje/equipaje-deportivo/" },
  { nombre: "Aerolíneas Argentinas", cobro: "Cargo fijo por tramo", detalle: "No cuenta como maleta adicional. En vuelos internacionales, unos US$ 150.", url: "https://ww2.aerolineas.com.ar/es-cl/equipaje/especial" },
  { nombre: "SKY Airline", cobro: "Equipaje especial", detalle: "Hasta 23 kg. En vuelos nacionales, desde unos US$ 54 si lo compras al reservar.", url: "https://www.skyairline.com/en/unitedstates/tarifas-y-servicios" },
  { nombre: "JetSMART", cobro: "Equipaje sobredimensionado", detalle: "Hasta 23 kg. Comprarlo en línea sale más barato que en el aeropuerto.", url: "https://jetsmart.com/pe/es/opcionales" },
  { nombre: "Aeroméxico", cobro: "Cargo fijo", detalle: "Distinto en vuelos nacionales e internacionales. Hasta 45 kg.", url: "https://world.aeromexico.com/es/viaja-con-aeromexico/equipaje/equipaje-especial/equipo-deportivo/?site=mx" },
  { nombre: "Iberia", cobro: "Equipaje especial", detalle: "Menos en vuelos cortos que en intercontinentales. Sale más barato en línea.", url: "https://www.iberia.com/co/luggage/special/" },
  { nombre: "United", cobro: "Como una maleta normal", detalle: "Sin cargo por tamaño si va bien embalada. Paga la maleta y el sobrepeso, si hay.", url: "https://www.united.com/en/us/fly/baggage/sports-equipment.html" },
  { nombre: "American Airlines", cobro: "Como una maleta normal, si cumple", detalle: "Dentro del peso y la medida de una maleta; si pesa más, paga extra.", url: "https://www.aa.com/i18n/travel-info/baggage/specialty-and-sports.jsp" },
];

export const CONSEJOS: [string, string][] = [
  ["Avisa al comprar el pasaje", "El espacio para bicicletas es limitado y casi siempre sale más barato pagarlo en línea que en el aeropuerto."],
  ["Usa una caja o maleta rígida", "Muchas aerolíneas no se hacen cargo de daños si la bici no va en un embalaje rígido."],
  ["Desarma lo justo", "Saca los pedales, gira o suelta el manubrio, desmonta la rueda delantera y desinfla un poco las llantas."],
  ["Protege el cambio", "Desmonta la pata de cambio o envuélvela, y pon un separador entre las pastillas si tienes frenos de disco."],
  ["Pésala en casa", "El límite suele ser 23 kg, a veces 32 o 45. Pasarse cuesta más que llevar algo en tu maleta."],
  ["Lleva tus herramientas", "Llaves Allen, llave de pedales e inflador. Los cartuchos de CO₂ muchas veces no se permiten: cómpralos allá."],
  ["Llega con tiempo", "Dos días antes de la competencia, para armarla, probarla y arreglar lo que se haya movido en el viaje."],
];
