import assert from "node:assert/strict";
import test from "node:test";
import datos from "../data/eventos.json";
import { km } from "../src/components/eventos/CercaDeTi";
import { AEROLINEAS } from "../src/lib/bici";
import { enlacePermitido, type Evento } from "../src/lib/eventos-types";
import { costoPorPersona, noches, nochePromedio } from "../src/lib/hotel";
import { calendarioIcs, enlaceGoogle } from "../src/lib/ics";
import { anios, carrerasEn, paisesDe, slugPais } from "../src/lib/por-pais";
import { validarPropuesta, webValida } from "../src/lib/propuestas";

const todos = datos as Evento[];
const e = todos.find((x) => x.slug === "ironman-70-3-panama-2027") ?? todos[0];

test("cuánto cuesta: hotel compartido entre dos y vuelo por persona", () => {
  assert.equal(noches("2027-02-25", "2027-03-02"), 5);
  assert.equal(nochePromedio("París", "FR"), 180);
  assert.equal(nochePromedio("Ciudad nueva", "PE"), 60);
  assert.equal(nochePromedio("Ciudad nueva", "XX"), 100);
  const solo = costoPorPersona({ ciudad: "Lima", iso: "PE", llegada: "2027-04-23", salida: "2027-04-26", personas: 1, vuelo: 300 });
  assert.deepEqual(solo, { noches: 3, hotel: 240, vuelo: 300, total: 540 });
  const dos = costoPorPersona({ ciudad: "Lima", iso: "PE", llegada: "2027-04-23", salida: "2027-04-26", personas: 2, vuelo: null });
  assert.equal(dos.hotel, 120); assert.equal(dos.total, 120);
  // Tres personas: dos habitaciones.
  assert.equal(costoPorPersona({ ciudad: "Lima", iso: "PE", llegada: "2027-04-23", salida: "2027-04-26", personas: 3, vuelo: null }).hotel, 160);
});

test("el calendario .ics usa días completos, UID fijo y líneas cortas", () => {
  const ics = calendarioIcs([{ ...e, nombre: "Prueba, con; comas", inicio: "2027-02-28", fin: "2027-02-28" }], "Mi temporada · Luanna", new Date("2026-12-22T10:00:00Z"));
  assert.match(ics, /DTSTART;VALUE=DATE:20270228\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270301\r\n/);
  assert.match(ics, new RegExp(`UID:${e.slug}@luanna.app`));
  assert.match(ics, /SUMMARY:Prueba\\, con\\; comas/);
  for (const l of ics.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  assert.match(enlaceGoogle({ ...e, inicio: "2027-02-28", fin: "2027-02-28" }), /dates=20270228%2F20270301/);
});

test("cerca de ti: distancia en línea recta", () => {
  assert.ok(Math.abs(km([-12.05, -77.04], [-13.53, -71.97]) - 573) < 10); // Lima–Cusco
  assert.equal(Math.round(km([0, 0], [0, 0])), 0);
});

test("páginas por país: slug sin tildes y sin chocar con competencias", () => {
  assert.equal(slugPais("Perú"), "peru");
  assert.equal(slugPais("Estados Unidos"), "estados-unidos");
  const prox = todos.filter((x) => x.fin >= "2026-12-22");
  for (const c of new Set(prox.map((x) => x.categoria))) for (const p of paisesDe(prox, c)) assert.ok(!todos.some((x) => x.slug === p.slug), p.slug);
  const trail = paisesDe(prox, "trail");
  assert.ok(trail.length > 1 && trail[0].n >= trail[1].n);
  const en = carrerasEn(prox, "trail", trail[0].slug)!;
  assert.equal(en.lista.length, trail[0].n);
  assert.equal(anios([{ inicio: "2026-12-01" }, { inicio: "2027-01-01" }]), "2026 y 2027");
  assert.equal(carrerasEn(prox, "trail", "narnia"), null);
});

test("agrega tu competencia: valida y limpia", () => {
  const ok = { nombre: "  Maratón   de Prueba ", categoria: "running", iso: "pe", inicio: "2027-05-10", fin: "", ciudad: "Lima", url: "https://maraton.pe/inscripcion", detalle: "10K y 42K", correo: "a@b.co" };
  const p = validarPropuesta(ok, "2026-12-22");
  assert.equal(p.nombre, "Maratón de Prueba"); assert.equal(p.iso, "PE"); assert.equal(p.fin, "2027-05-10");
  assert.throws(() => validarPropuesta({ ...ok, inicio: "2026-01-01" }, "2026-12-22"), /hoy en adelante/);
  assert.throws(() => validarPropuesta({ ...ok, url: "http://maraton.pe" }, "2026-12-22"), /https/);
  assert.throws(() => validarPropuesta({ ...ok, nombre: "<b>x</b>" }, "2026-12-22"), /nombre/);
  assert.throws(() => validarPropuesta({ ...ok, categoria: "golf" }, "2026-12-22"), /deporte/);
  assert.throws(() => validarPropuesta({ ...ok, iso: "ZZ" }, "2026-12-22"), /país/);
  assert.throws(() => validarPropuesta({ ...ok, fin: "2027-06-30" }, "2026-12-22"), /cierre/);
  assert.equal(webValida("https://user:pw@x.com"), null);
  assert.equal(webValida("https://x.com:8443/"), null);
  // La web del organizador se acepta solo con esa fuente.
  assert.ok(enlacePermitido("https://maraton.pe/", "Organizador"));
  assert.ok(!enlacePermitido("https://maraton.pe/", "HYROX"));
  assert.ok(!enlacePermitido("http://maraton.pe/", "Organizador"));
});

test("la guía de la bici enlaza a páginas oficiales con https", () => {
  for (const a of AEROLINEAS) assert.match(a.url, /^https:\/\//);
});

test("fechas sugeridas: más noches con altura o con bici", async () => {
  const { nochesAntes, ventanaEstadia } = await import("../src/lib/afiliados.ts");
  assert.equal(nochesAntes({ categoria: "running", guia: { alt: 100, max: 20, min: 10, lluvia: 10 } }), 1);
  assert.equal(nochesAntes({ categoria: "triatlon", guia: { alt: 100, max: 20, min: 10, lluvia: 10 } }), 2);
  assert.equal(nochesAntes({ categoria: "running", guia: { alt: 3400, max: 20, min: 10, lluvia: 10 } }), 3);
  assert.equal(nochesAntes({ categoria: "running" }), 1);
  assert.equal(ventanaEstadia("2027-05-23", "2027-05-23", 3).checkin, "2027-05-20");
});

test("plan de entrenamiento: termina el día de la carrera, sube de a poco y afloja", async () => {
  const { crearPlan, METAS, metasDe, NIVELES, planIcs } = await import("../src/lib/entrenamiento");
  for (const [id, m] of Object.entries(METAS)) for (const [nivel] of NIVELES) for (const hoy of ["2027-01-01", "2027-06-01"]) {
    const plan = crearPlan({ carrera: "2027-07-25", nombre: "Carrera", meta: id, nivel, hoy })!;
    const ss = plan.semanas, fechas = ss.flatMap((s) => s.sesiones.map((x) => x.fecha));
    assert.equal(fechas[fechas.length - 1], "2027-07-25");
    assert.ok(ss[0].desde >= hoy, `${id} empieza antes de hoy`);
    assert.deepEqual(fechas, [...new Set(fechas)].sort());
    const suben = ss.filter((s) => s.tipo === "sube").map((s) => s.larga);
    for (let i = 1; i < suben.length; i++) assert.ok(suben[i] - suben[i - 1] <= 4 && suben[i] >= suben[i - 1], `${id} ${nivel} salta ${suben[i - 1]}→${suben[i]}`);
    assert.ok(Math.max(...suben) <= m.larga[nivel][1]);
    if (hoy === "2027-01-01") assert.equal(Math.max(...suben), m.larga[nivel][1]);
    if (ss.length > 2) assert.ok(ss[ss.length - 2].larga < Math.max(...suben));
    assert.ok(!planIcs(plan, "x", "Carrera").includes("SUMMARY:Carrera"));
  }
  assert.equal(crearPlan({ carrera: "2027-01-05", nombre: "x", meta: "5k", nivel: "corro", hoy: "2027-01-01" }), null);
  assert.deepEqual(metasDe("running", "Distancias: media maratón y 10K"), ["10k", "21k"]);
  assert.deepEqual(metasDe("running", "Distancias: maratón y 5K"), ["5k", "42k"]);
  assert.deepEqual(metasDe("hyrox"), []);
});

test("condiciones: altura y calor cuentan; bajo techo no hay clima", async () => {
  const { condiciones } = await import("../src/lib/condiciones");
  assert.equal(condiciones({ categoria: "running", guia: { alt: 3400, max: 18, min: 5, lluvia: 10 } })!.nivel, "Exigentes");
  assert.equal(condiciones({ categoria: "running", guia: { alt: 10, max: 29, min: 24, lluvia: 10 } })!.porque, "Por calor");
  assert.equal(condiciones({ categoria: "hyrox", guia: { alt: 10, max: 38, min: 24, lluvia: 300 } })!.nivel, "Favorables");
});
