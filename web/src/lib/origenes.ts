import aeropuertos from "../../public/aeropuertos.json";

const regiones = new Intl.DisplayNames("es", { type: "region", fallback: "none" }), LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const ISO = new Map(LETRAS.flatMap((a) => LETRAS.map((b) => [regiones.of(a + b), a + b] as const)).reverse());
/** "Lima, Perú (LIM)" → LIM: { pais: "PE", ciudad: "Lima" } */
export const ORIGENES = new Map(aeropuertos.map((a) => [a.slice(-4, -1), { pais: ISO.get(a.slice(0, -6).split(", ").pop()), ciudad: a.split(",")[0] }]));
