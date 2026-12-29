import assert from "node:assert/strict";
import test from "node:test";
import { resumenAnual } from "../src/lib/anio";
import { calendario, proximos } from "../src/lib/eventos";
import type { Evento } from "../src/lib/eventos-types";
import { sumarDias } from "../src/lib/fechas";
import type { Corrida } from "../src/lib/historial";
import { cabe, libreValido, mesesDeLibre } from "../src/lib/libre";
import { diaADia, fechasValen, sugeridas } from "../src/lib/viaje";

const e = (x: Partial<Evento> = {}) => ({ slug: "x", categoria: "running", inicio: "2027-04-11", fin: "2027-04-11", ciudad: "Lima", ...x }) as Evento;

test("día a día: con lo sugerido, cada fecha del viaje sale una sola vez", async () => {
  for (const ev of proximos(await calendario(), "2026-12-29")) {
    const f = sugeridas(ev, "2026-12-29"), dias = diaADia(ev, f);
    if (f.llegada > ev.inicio) continue;
    assert.equal(dias.filter((d) => d.carrera).length, 1, ev.slug);
    dias.forEach((d, i) => { assert.ok(d.desde <= d.hasta, ev.slug); if (i) assert.equal(d.desde, sumarDias(dias[i - 1].hasta, 1), ev.slug); });
    assert.equal(dias[0].desde, f.llegada, ev.slug); assert.equal(dias.at(-1)!.hasta, f.regreso, ev.slug);
  }
});
test("día a día: bici, altura, vuelta el mismo día y estadías largas", () => {
  const t = (x: Partial<Evento>, llegada: string, regreso: string) => diaADia(e(x), { llegada, regreso }).map((d) => d.titulo);
  assert.deepEqual(t({}, "2027-04-10", "2027-04-12"), ["Llegas a Lima", "Día de la carrera", "Vuelves a casa"]);
  assert.deepEqual(t({ categoria: "triatlon" }, "2027-04-08", "2027-04-14"), ["Llegas a Lima", "Días tranquilos", "La víspera", "Día de la carrera", "Descanso y paseo", "Vuelves a casa"]);
  assert.match(diaADia(e(), { llegada: "2027-04-10", regreso: "2027-04-11" }).at(-1)!.texto, /también vuelves/);
  assert.match(diaADia(e({ guia: { alt: 3400, max: 20, min: 5, lluvia: 10 } }), { llegada: "2027-04-08", regreso: "2027-04-12" })[0].texto, /altura/);
  assert.ok(!fechasValen(e(), { llegada: "2027-04-10", regreso: "2027-04-10" }, "2026-12-29")); assert.ok(!fechasValen(e(), {}, "2026-12-29"));
});
test("fechas libres: la carrera entera debe caber, salvo las de muchos días", () => {
  const l = { desde: "2027-04-10", hasta: "2027-04-20" };
  assert.ok(cabe(e(), l)); assert.ok(!cabe(e({ inicio: "2027-04-09", fin: "2027-04-10" }), l)); assert.ok(cabe(e({ inicio: "2027-04-05", fin: "2027-04-12" }), l)); assert.ok(!cabe(e({ inicio: "2027-04-21", fin: "2027-04-28" }), l));
  assert.ok(libreValido(l, "2026-12-29")); assert.ok(!libreValido({ desde: "2027-04-20", hasta: "2027-04-10" }, "2026-12-29")); assert.ok(!libreValido({ desde: "", hasta: "x" }, "2026-12-29"));
  assert.deepEqual(mesesDeLibre({ desde: "2027-01-31", hasta: "2027-03-01" }), [1, 2, 3]); assert.deepEqual(mesesDeLibre({ desde: "2026-12-20", hasta: "2027-01-05" }), [1, 12]);
});
test("tu año: solo en diciembre y enero, con las de ese año", () => {
  const c = (inicio: string, iso: string, categoria = "running") => ({ slug: inicio, inicio, fin: inicio, iso, categoria }) as Corrida;
  const l = [c("2026-03-01", "PE"), c("2026-08-01", "CL", "trail"), c("2026-09-01", "CL", "trail"), c("2027-01-10", "MX")];
  const r = resumenAnual(l, "2027-01-15")!;
  assert.equal(r.anio, "2026"); assert.equal(r.carreras, 3); assert.equal(r.paises, 2); assert.equal(r.deporte, "trail"); assert.equal(r.lista[0].inicio, "2026-09-01");
  assert.equal(resumenAnual(l, "2026-12-01")!.anio, "2026"); assert.equal(resumenAnual(l, "2027-02-01"), null); assert.equal(resumenAnual([], "2026-12-01"), null);
});
