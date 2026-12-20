import assert from "node:assert/strict";
import test from "node:test";
import datos from "../data/eventos.json";
import { correoNuevas, correoVuelo } from "../src/lib/avisos-correo";
import { bajo, coincide, describir, nuevasPara, validarFiltro } from "../src/lib/busquedas";
import type { Evento } from "../src/lib/eventos-types";
import { falta, limpiar } from "../src/lib/temporada";

const base = (datos as Evento[])[0];
const ev = (x: Partial<Evento>): Evento => ({ ...base, categoria: "trail", iso: "CL", inicio: "2027-04-10", fin: "2027-04-11", ...x });

test("una búsqueda necesita deporte o país, y descarta lo que no conoce", () => {
  assert.deepEqual(validarFiltro({ deportes: ["trail", "ajedrez", "trail"], paises: ["PE", "CL", "perú"], meses: [4, 13, "5"] }), { deportes: ["trail"], paises: ["CL", "PE"], meses: [4] });
  for (const malo of [null, {}, { meses: [4] }, { deportes: ["x"], paises: ["xx"] }]) assert.throws(() => validarFiltro(malo));
});
test("se describe en palabras simples", () => {
  assert.equal(describir({ deportes: ["trail"], paises: ["PE", "CL"], meses: [4] }), "Trail running en Perú y Chile, en abril");
  assert.equal(describir({ deportes: [], paises: ["ES", "IT"], meses: [] }), "Competencias en España e Italia");
});
test("solo llegan las nuevas que coinciden y dan tiempo a viajar", () => {
  const f = { deportes: ["trail" as const], paises: ["CL"], meses: [4] };
  assert.ok(coincide(ev({}), f)); assert.ok(!coincide(ev({ iso: "PE" }), f)); assert.ok(!coincide(ev({ inicio: "2027-05-10", fin: "2027-05-10" }), f));
  const lista = [ev({ slug: "b", inicio: "2027-04-20", fin: "2027-04-20" }), ev({ slug: "a" }), ev({ slug: "vieja" }), ev({ slug: "otro", categoria: "running" })];
  const vistos = new Map([["a", 20], ["b", 20], ["vieja", 5], ["otro", 20]]);
  assert.deepEqual(nuevasPara([f], lista, vistos, 10, "2027-01-01").map((e) => e.slug), ["a", "b"]);
  assert.deepEqual(nuevasPara([f], lista, vistos, 10, "2027-04-05").map((e) => e.slug), ["b"]);
  assert.deepEqual(nuevasPara([f], lista, vistos, 20, "2027-01-01"), []);
});
test("un vuelo baja con 10 % o más", () => { assert.ok(bajo(300, 270)); assert.ok(!bajo(300, 271)); assert.ok(!bajo(300, null)); });
test("el correo muestra cinco como máximo, con su motivo, y siempre cómo salir", () => {
  const muchas = Array.from({ length: 7 }, (_, i) => ev({ slug: `c-${i}`, nombre: `Carrera <${i}>` }));
  const c = correoNuevas("a@b.co", "id-1", muchas, new Map([["c-0", { usd: 301, ciudad: "Lima" }]]));
  assert.equal(c.subject, "7 competencias nuevas para ti");
  assert.equal(c.html.match(/Carrera &lt;/g)!.length, 5); assert.ok(!c.html.includes("Carrera <"));
  assert.match(c.text, /Trail running en Chile, en abril, vuelos desde US\$ 301 desde Lima\./);
  assert.match(c.text, /avisos\/id-1/); assert.ok(c.headers!["List-Unsubscribe"].includes("id-1"));
  assert.match(correoVuelo("a@b.co", "id-2", ev({}), "Lima", 250, 300).subject, /Bajó el vuelo .*US\$ 250/);
});
test("la temporada limpia lo raro y cuenta los días", () => {
  assert.deepEqual(limpiar(["a-1", "a-1", "../x", 3, ""]), ["a-1"]);
  const hoy = new Date(2027, 3, 8);
  assert.deepEqual(["2027-04-10", "2027-04-09", "2027-04-08", "2027-04-07"].map((d) => falta(d, hoy)), ["Faltan 2 días", "Es mañana", "Es hoy", "En curso"]);
});
