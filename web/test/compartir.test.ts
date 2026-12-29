import assert from "node:assert/strict";
import test from "node:test";
import { equipaje } from "../src/lib/equipaje";
import { calendario, proximos } from "../src/lib/eventos";
import type { Evento } from "../src/lib/eventos-types";
import { frase } from "../src/lib/historia";
import { ciudades, esSlugMes, mesEnFrase, meses, principal, slugCiudad } from "../src/lib/lugares";
import { cintaDe, medallaSvg } from "../src/lib/medalla";
import { resumir } from "../src/lib/pronostico";
import { conPronostico, fraseLluvia } from "../src/lib/pronostico-tipos";

test("medalla: todos los países del calendario tienen cinta de tres colores", async () => {
  const neutra = cintaDe("??");
  for (const e of await calendario()) {
    const c = cintaDe(e.iso);
    assert.notDeepEqual(c, neutra, e.pais); assert.equal(c.length, 3); assert.ok(c.every((x) => /^#[0-9a-f]{6}$/.test(x)), e.pais);
  }
  assert.ok(!/undefined|NaN/.test(medallaSvg("duatlon", "??")));
});

test("frase de la imagen, según el deporte y el día", () => {
  assert.equal(frase("natacion", 3), "Voy a nadar en"); assert.equal(frase("trail", 0), "Hoy corro en"); assert.equal(frase("hyrox", -1), "Competí en");
});

test("ciudades y meses: no se mezclan homónimas y cada dirección es única", async () => {
  const prox = proximos(await calendario()), c = ciudades(prox), m = meses(prox);
  assert.equal(new Set(c.map((x) => x.slug)).size, c.length);
  for (const g of c) assert.equal(new Set(g.lista.map((e) => e.pais)).size, 1);
  assert.notEqual(slugCiudad({ ciudad: "Córdoba", pais: "Argentina" }), slugCiudad({ ciudad: "Córdoba", pais: "España" }));
  assert.ok(m.every((x) => esSlugMes(x.slug))); assert.ok(!c.some((x) => esSlugMes(x.slug))); assert.ok(!prox.some((e) => esSlugMes(e.slug)));
  assert.equal(m.reduce((a, x) => a + x.lista.length, 0), prox.length);
  assert.equal(mesEnFrase("Marzo 2027"), "marzo de 2027");
  assert.equal(principal([{ categoria: "trail" }, { categoria: "hyrox" }, { categoria: "hyrox" }] as Evento[]), "hyrox");
});

const paso = (time: string, t: number, viento: number, h1?: number, h6?: [number, number, number]) => ({ time, data: { instant: { details: { air_temperature: t, wind_speed: viento } }, ...(h1 !== undefined && { next_1_hours: { details: { precipitation_amount: h1 } } }), ...(h6 && { next_6_hours: { details: { precipitation_amount: h6[0], air_temperature_min: h6[1], air_temperature_max: h6[2] } } }) } });

test("pronóstico: usa el día de la sede, reparte la lluvia y no inventa días a medias", () => {
  // Lima: su día va de 05:00 a 05:00 UTC, y los tramos caen a las 00, 06, 12, 18.
  const serie = ["01T00", "01T06", "01T12", "01T18", "02T00", "02T06", "02T12"].map((h, i) => paso(`2027-01-${h}:00:00Z`, 20 + i, 2 + i, undefined, [6, 18 + i, 24 + i]));
  const p = resumir(serie, "2027-01-01", -77)!;
  assert.equal(p.lluvia, 24); assert.equal(p.max, 27); assert.equal(p.min, 19); assert.equal(p.viento, 22);
  assert.equal(resumir(serie, "2027-01-02", -77), null); assert.equal(resumir([], "2027-01-01", 0), null);
  const horas = Array.from({ length: 25 }, (_, i) => paso(new Date(Date.UTC(2027, 0, 1, i)).toISOString(), 10, 1, 0.5));
  assert.equal(resumir(horas, "2027-01-01", 0)!.lluvia, 12);
  assert.equal(fraseLluvia(0.4), "No se espera lluvia"); assert.equal(fraseLluvia(30), "Se espera lluvia fuerte");
});

test("el equipaje cambia con el pronóstico, y sin él sigue igual", () => {
  const e = { categoria: "running" as const, guia: { alt: 100, max: 20, min: 12, lluvia: 150 } };
  assert.equal(conPronostico(e, null), e);
  const ids = (x: typeof e, real: boolean) => JSON.stringify(equipaje(x, real));
  assert.match(ids(e, false), /Es época de lluvia/);
  const seco = conPronostico(e, { dia: "2027-01-01", min: 5, max: 29, lluvia: 0, viento: 5 });
  assert.ok(!ids(seco, true).includes("lluvia")); assert.match(ids(seco, true), /Se esperan 29 °C/); assert.match(ids(seco, true), /Va a bajar a 5 °C/);
});
