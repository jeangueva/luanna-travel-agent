import assert from "node:assert/strict";
import test from "node:test";
import { DESDE_FINAL, toca } from "../src/lib/avisos";
import { correoActivado, correoFinal } from "../src/lib/avisos-correo";
import { enlaceClub, leerClub, nombreClub } from "../src/lib/club";
import { calendario, proximos } from "../src/lib/eventos";
import type { Evento } from "../src/lib/eventos-types";
import { candidatas, cercanas, kilometros, semanasAntes } from "../src/lib/preparacion";

const e = (x: Partial<Evento> = {}) => ({ slug: "meta", nombre: "Meta <b>", categoria: "running", inicio: "2027-05-30", fin: "2027-05-30", ciudad: "Lima", pais: "Perú", iso: "PE", lat: -12, lng: -77, ...x }) as Evento;
const id = "0b9f8a52-6c8e-4f0e-9a59-0f6a3c1d2e4b";

test("correo del final: al día siguiente, una semana como mucho y solo a quien se le dijo", () => {
  const nuevo = { creado: "2027-01-05T00:00:00Z" };
  assert.ok(!toca(nuevo, e(), "2027-05-30")); assert.ok(toca(nuevo, e(), "2027-05-31")); assert.ok(toca(nuevo, e(), "2027-06-06")); assert.ok(!toca(nuevo, e(), "2027-06-07"));
  assert.ok(!toca(nuevo, e({ fin: "2027-06-06" }), "2027-06-02")); assert.ok(!toca(nuevo, undefined, "2027-05-31"));
  assert.ok(!toca({ creado: new Date(Date.parse(DESDE_FINAL) - 1) }, e(), "2027-05-31")); assert.ok(!toca({}, e(), "2027-05-31"));
  const c = correoFinal("a@b.com", id, e());
  assert.ok(!c.html.includes("<b>")); assert.ok(c.text.includes("/mis-carreras?corri=meta")); assert.ok(!c.html.includes(`/avisos/${id}`));
  assert.match(correoActivado("a@b.com", id, e()).text, /al terminar, con tu medalla/);
});
test("club: el enlace va y vuelve, y el nombre no lleva direcciones ni código", () => {
  const u = new URL(enlaceClub(["a-2027", "b-2027", "MALO!"], "  Runners  del Parque "));
  assert.equal(u.pathname, "/club"); assert.deepEqual(leerClub(u.search), { nombre: "Runners del Parque", slugs: ["a-2027", "b-2027"] });
  for (const malo of ["visita evil.com", "https://x", "<b>hola</b>", "x".repeat(41), "", null]) assert.equal(nombreClub(malo), "", String(malo));
  assert.equal(nombreClub("Equipo Ñandú 42K"), "Equipo Ñandú 42K"); assert.deepEqual(leerClub(""), { nombre: "", slugs: [] });
});
test("preparación: a tiempo, más corta y cerca", async () => {
  assert.deepEqual(kilometros("Distancias: maratón, 15K y 4,2K"), [42, 15, 4.2]); assert.deepEqual(kilometros("Distancia: media maratón"), [21]); assert.deepEqual(kilometros(), []);
  const meta = e({ detalle: "Distancia: maratón" }), x = (slug: string, fin: string, o: Partial<Evento> = {}) => e({ slug, inicio: fin, fin, ...o });
  const todas = [meta, x("pronto", "2027-05-20"), x("bien", "2027-04-25", { detalle: "Distancia: media maratón" }), x("larga", "2027-04-25", { detalle: "Distancia: maratón" }), x("lejos", "2027-04-25", { lat: 48, lng: 2 }), x("antes", "2027-03-01"), x("nombre", "2027-04-25", { nombre: "Maratón de Miami" }), x("otro", "2027-04-25", { categoria: "hyrox" })];
  const c = candidatas(meta, todas, "2027-01-01");
  assert.deepEqual(c.map((y) => y.slug), ["bien", "lejos"]); assert.deepEqual(cercanas(c, meta).map((y) => y.slug), ["bien"]); assert.deepEqual(cercanas(c, { lat: 48, lng: 2 }).map((y) => y.slug), ["lejos"]);
  assert.equal(semanasAntes(c[0], meta.inicio), "5 semanas antes");
  assert.deepEqual(candidatas(e({ categoria: "triatlon" }), todas, "2027-01-01").map((y) => y.slug).includes("bien"), true);
  const prox = proximos(await calendario());
  for (const ev of prox) for (const p of candidatas(ev, prox, "2026-12-31")) assert.ok(p.fin < ev.inicio, ev.slug);
});
