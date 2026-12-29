import assert from "node:assert/strict";
import test from "node:test";
import { correoMensual } from "../src/lib/avisos-correo";
import { equipaje } from "../src/lib/equipaje";
import { CATEGORIAS, type Evento } from "../src/lib/eventos-types";
import { calendario } from "../src/lib/eventos";
import { cifras } from "../src/lib/historial";
import { parecidas } from "../src/lib/parecidas";
import { destacadaDe, patrocinadorDe } from "../src/lib/patrocinios";
import { distancias, nutricion, pasos, reloj, ritmo } from "../src/lib/ritmo";
import { enlaceSocio, tiendaPara, urlTienda } from "../src/lib/socios";

const e = (slug: string, x: Partial<Evento> = {}) => ({ slug, nombre: slug, categoria: "running", inicio: "2027-06-01", fin: "2027-06-01", ciudad: "Lima", pais: "Perú", iso: "PE", lat: -12, lng: -77, ...x }) as Evento;

test("equipaje: lista corta, sin repetidos, y el clima solo cuando toca", () => {
  for (const categoria of CATEGORIAS) for (const guia of [undefined, { alt: 3400, max: 30, min: 2, lluvia: 200 }]) {
    const ids = equipaje({ categoria, guia }).flatMap((g) => g.cosas.map((c) => c.id));
    assert.equal(new Set(ids).size, ids.length, categoria);
    assert.ok(ids.length <= 17, `${categoria}: ${ids.length}`);
  }
  const suave = equipaje({ categoria: "running", guia: { alt: 100, max: 18, min: 12, lluvia: 10 } });
  assert.deepEqual(suave.map((g) => g.titulo), ["Para la carrera", "Para el viaje"]);
  assert.ok(!JSON.stringify(equipaje({ categoria: "hyrox", guia: { alt: 0, max: 35, min: 25, lluvia: 300 } })).includes("impermeable"));
});

test("tienda: la del país, la de EE. UU. si no hay, y ninguna sin identificador", () => {
  const t = [{ region: "ES", dominio: "www.amazon.es", tag: "" }, { region: "MX", dominio: "www.amazon.com.mx", tag: "mx-20" }, { region: "US", dominio: "www.amazon.com", tag: "us-20" }];
  assert.equal(tiendaPara("es-MX", t)?.tag, "mx-20"); assert.equal(tiendaPara("es-ES", t)?.tag, "us-20"); assert.equal(tiendaPara("es", t)?.tag, "us-20");
  assert.equal(tiendaPara("es-MX"), null);
  assert.equal(urlTienda(t[2], "geles & sales"), "https://www.amazon.com/s?k=geles+%26+sales&tag=us-20");
  assert.equal(enlaceSocio("https://x.com/s?q={ciudad}", "São Paulo"), "https://x.com/s?q=S%C3%A3o%20Paulo");
});

test("ritmo y nutrición", () => {
  assert.equal(ritmo(42.195, 240, "km"), "5:41 por km"); assert.equal(ritmo(5, 100, "100m"), "2:00 cada 100 m"); assert.equal(ritmo(100, 240, "kmh"), "25,0 km/h");
  assert.equal(reloj(3599.6), "1:00:00");
  const p = pasos(21.0975, 120); assert.deepEqual([p[0].km, p.at(-1)!.km, p.at(-1)!.tiempo, p.length], ["Km 5", "Meta", "2:00:00", 5]);
  assert.equal(nutricion(60).carbos, null); assert.deepEqual(nutricion(240).geles, [10, 14]);
  assert.deepEqual(distancias("running", "Distancias: media maratón y 10K").map((d) => d.nombre), ["10K", "Media maratón"]);
  assert.deepEqual(distancias("triatlon"), []);
});

test("parecidas: mismo deporte, futuras, sin otra edición de la misma", async () => {
  const base = e("a-2027"), r = parecidas(base, [base, e("a-2028", { inicio: "2028-06-01" }), e("lejos-2027", { lat: 48, lng: 2 }), e("cerca-2027"), e("ayer-2027", { inicio: "2027-01-01" }), e("trail-2027", { categoria: "trail" })], "2027-05-01");
  assert.deepEqual(r.map((x) => x.slug), ["cerca-2027", "lejos-2027"]);
  const todos = await calendario(); for (const x of todos.slice(0, 40)) assert.ok(parecidas(x, todos, "2026-12-28").length <= 3);
});

test("patrocinios: uno a la vez, del deporte de la página, vigente y con etiqueta", () => {
  const lista = [{ slug: "a-2027", desde: "2027-01-01", hasta: "2027-01-31" }, { slug: "b-2027", desde: "2027-01-01", hasta: "2027-01-31" }], ev = [e("a-2027"), e("b-2027")];
  assert.notEqual(destacadaDe(ev, "2027-01-10", undefined, lista), destacadaDe(ev, "2027-01-11", undefined, lista));
  assert.equal(destacadaDe(ev, "2027-02-01", undefined, lista), null); assert.equal(destacadaDe(ev, "2027-01-10", "trail", lista), null); assert.equal(destacadaDe(ev, "2027-01-10"), null);
  const m = { mes: "2027-01", nombre: "Marca", texto: "Hola", url: "https://marca.com" };
  assert.equal(patrocinadorDe("2027-02", "PE", [m]), null); assert.equal(patrocinadorDe("2027-01", "PE", [m, { ...m, iso: "PE", nombre: "Local" }])?.nombre, "Local");
  const d = { recien: [e("a-2027")], vienen: [] };
  assert.match(correoMensual("a@x.com", "id", "PE", "2027-01", d, m).text, /Marca\nPublicidad\. Hola/); assert.ok(!correoMensual("a@x.com", "id", "PE", "2027-01", d).text.includes("Publicidad"));
});

test("historial: cuenta países y deportes sin repetir", () => assert.deepEqual(cifras([e("a"), e("b", { iso: "CL" }), e("c", { categoria: "trail" })]), { carreras: 3, paises: 2, deportes: 2 }));
