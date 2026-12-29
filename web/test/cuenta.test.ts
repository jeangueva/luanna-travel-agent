import assert from "node:assert/strict";
import test from "node:test";
import { delMes } from "../src/lib/avisos-correo";
import type { Evento } from "../src/lib/eventos-types";
import { serieDe, validarEstrellas } from "../src/lib/notas";

test("la serie de una carrera es la misma cada año", () => {
  assert.equal(serieDe("maraton-lima-42k-2027"), "maraton-lima-42k");
  assert.equal(serieDe("hyrox-paris-2026-12-12"), "hyrox-paris");
  assert.throws(() => validarEstrellas({ organizacion: 5, recorrido: 0, hidratacion: 3 }));
  assert.throws(() => validarEstrellas({ organizacion: 5, recorrido: 2.5, hidratacion: 3 }));
});

test("correo del mes: solo ese país, recién abiertas aparte y nada que ya empezó", () => {
  const e = (slug: string, inicio: string, x: Partial<Evento> = {}) => ({ slug, inicio, fin: inicio, iso: "PE", ...x }) as Evento;
  const ahora = new Date("2027-01-02T13:00:00Z");
  const d = delMes("PE", [e("vieja", "2027-01-01"), e("pronto", "2027-02-01"), e("lejos", "2027-11-01"), e("abre", "2027-10-01", { abierta: true }), e("abrio-antes", "2027-03-01", { abierta: true }), e("chile", "2027-02-01", { iso: "CL" })],
    new Map([["abre", ahora.getTime() - 5 * 86400000], ["abrio-antes", 0]]), ahora);
  assert.deepEqual(d.recien.map((x) => x.slug), ["abre"]);
  assert.deepEqual(d.vienen.map((x) => x.slug), ["pronto", "abrio-antes"]);
});

test("Mi temporada entre equipos: junta al vincular, guarda lo pendiente sin internet y no revive lo quitado", async () => {
  const disco = new Map<string, string>();
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => disco.get(k) ?? null, setItem: (k: string, v: string) => void disco.set(k, v), removeItem: (k: string) => void disco.delete(k) } });
  const t = await import("../src/lib/temporada"), real = globalThis.fetch;
  let servidor: string[] | null = ["x"], red = true;
  globalThis.fetch = (async (_: string, o: { body: string }) => {
    if (!red) throw new TypeError("sin red");
    if (!servidor) return Response.json({}, { status: 404 });
    const c = JSON.parse(o.body); servidor = [...new Set([...servidor, ...c.mas])].filter((s) => !c.menos.includes(s));
    return Response.json({ slugs: servidor });
  }) as unknown as typeof fetch;
  try {
    t.guardarTemporada(["a"]); assert.deepEqual(servidor, ["x"], "sin llave no se manda nada");
    assert.ok(t.vincular("00000000-0000-0000-0000-000000000000"));
    assert.deepEqual(await t.sincronizarTemporada(), ["x", "a"]);
    red = false; t.guardarTemporada(["a", "b"]); assert.equal(await t.sincronizarTemporada(), null);
    assert.deepEqual(t.leerTemporada(), ["a", "b"]);
    red = true; servidor.push("c"); assert.deepEqual(await t.sincronizarTemporada(), ["a", "c", "b"]);
    servidor = null; assert.equal(await t.sincronizarTemporada(), null);
    assert.equal(t.llave(), null); assert.deepEqual(t.leerTemporada(), ["a", "c", "b"], "este equipo conserva su lista");
  } finally { globalThis.fetch = real; }
});
