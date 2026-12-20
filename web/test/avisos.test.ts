import test from "node:test";
import assert from "node:assert/strict";
import { buzon, esIdAviso, estadoInicial, novedades, validarCorreo } from "../src/lib/avisos";
import { correoNovedad } from "../src/lib/avisos-correo";
import { red64 } from "../src/lib/limite";
import { nombreMes } from "../src/lib/fechas";
import { POST } from "../app/api/avisos/route";
import { GET } from "../app/api/precio/route";
import { direccionHyrox, leerLetape, variantes } from "../scripts/importar-eventos";
import { crearFicha } from "../src/lib/ficha-visita";
import type { Evento } from "../src/lib/eventos-types";
import datos from "../data/eventos.json";

const e = { slug: "carrera-2027", nombre: "Carrera <b>", categoria: "running", inicio: "2027-09-19", fin: "2027-09-19", ciudad: "Lima", pais: "Perú", iso: "PE" } as Evento;
const id = "0b9f8a52-6c8e-4f0e-9a59-0f6a3c1d2e4b";

test("el correo se valida y se normaliza", () => {
  assert.equal(validarCorreo("  Ana@Correo.COM "), "ana@correo.com");
  for (const malo of ["", "ana", "ana@correo", "a b@c.com", "a@b.com,c@d.com", "a@b.com\nbcc: x@y.com", 5, null]) assert.throws(() => validarCorreo(malo));
  assert.ok(esIdAviso(id)); assert.ok(!esIdAviso("1' or 1=1"));
});

test("los alias de un mismo buzón cuentan juntos", () => {
  for (const c of ["a.na+1@gmail.com", "ana@googlemail.com", "ana+x+y@gmail.com"]) assert.equal(buzon(c), "ana@gmail.com");
  assert.equal(buzon("a.na+1@correo.com"), "a.na@correo.com");
  assert.equal(red64("2001:0db8:0:1:aaaa::1"), red64("2001:db8:0:1:bbbb:1:2:3"));
  assert.notEqual(red64("2001:db8::1"), red64("2001:db8:0:1::1"));
});

test("solo se avisa de lo nuevo, una vez", () => {
  const a = estadoInicial(e, "2027-01-10");
  assert.equal(novedades(a, e, "2027-01-11"), null);
  const abre = novedades(a, { ...e, abierta: true }, "2027-01-11")!;
  assert.deepEqual(abre.motivos, ["inscripcion"]);
  assert.equal(novedades(abre.estado, { ...e, abierta: true }, "2027-01-12"), null);
  assert.equal(novedades(abre.estado, e, "2027-01-12"), null); // La fuente titubea.
  assert.deepEqual(novedades(a, { ...e, inicio: "2027-09-26", fin: "2027-09-26" }, "2027-01-11")!.motivos, ["fecha"]);
  assert.equal(novedades(a, undefined, "2027-01-11"), null);
  assert.equal(novedades(a, e, "2027-09-19"), null);
});

test("la reserva se recuerda a 60 y a 21 días, nunca dos veces", () => {
  const a = estadoInicial(e, "2027-01-10");
  const r60 = novedades(a, e, "2027-07-25")!;
  assert.deepEqual(r60.motivos, ["reserva"]);
  assert.equal(novedades(r60.estado, e, "2027-08-01"), null);
  const r21 = novedades(r60.estado, e, "2027-09-01")!;
  assert.deepEqual(r21.motivos, ["reserva"]);
  assert.equal(novedades(r21.estado, e, "2027-09-10"), null);
  assert.equal(novedades(estadoInicial(e, "2027-09-05"), e, "2027-09-06"), null); // Se apuntó tarde: ya lo sabe.
});

test("el correo escapa el nombre y permite la baja de un toque", () => {
  const c = correoNovedad("a@b.com", id, e, ["fecha", "inscripcion"]);
  assert.ok(!c.html.includes("<b>")); assert.ok(c.html.includes(`/avisos/${id}`));
  assert.match(c.subject, /Cambió la fecha/);
  assert.ok(c.headers!["List-Unsubscribe"].includes(`/api/avisos/${id}`));
});

test("pedir avisos exige mismo origen, ficha, correo y competencia reales", async () => {
  const antes = { ...process.env }, red = globalThis.fetch;
  process.env.ANCLA_ADMIN_SECRET = "s".repeat(40); process.env.RESEND_API_KEY = "x"; delete process.env.DATABASE_URL;
  globalThis.fetch = async () => Response.json(datos);
  const pedir = (b: object, origin = "https://luanna.test") => POST(new Request("https://luanna.test/api/avisos", { method: "POST", headers: { origin }, body: JSON.stringify(b) }));
  try {
    const ficha = crearFicha("calendario");
    assert.equal((await pedir({ correo: "a@b.com", slug: "x", ficha }, "https://evil.test")).status, 403);
    assert.equal((await pedir({ correo: "a@b.com", slug: "x", ficha: "falsa" })).status, 403);
    assert.equal((await pedir({ correo: "nada", slug: "x", ficha })).status, 400);
    assert.equal((await pedir({ correo: "a@b.com", slug: "no-existe", ficha })).status, 400);
  } finally { globalThis.fetch = red; process.env = antes; }
});

test("los vuelos: primero tus fechas, luego los que sirven para la carrera", async () => {
  const antes = { ...process.env }, red = globalThis.fetch;
  const ev = (datos as Evento[]).filter((x) => x.aeropuerto && x.inicio > "2027-06-01")[0];
  const pedidas: string[] = [], mas = (f: string, n: number) => new Date(Date.parse(f) + n * 864e5).toISOString().slice(0, 10);
  const v = (price: number, ida: string, vuelta: string, airline = "LA", transfers = 0) => ({ price, airline, transfers, return_transfers: 0, departure_at: `${ida}T08:00:00-05:00`, return_at: `${vuelta}T10:00:00-05:00` });
  const ida = mas(ev.inicio, -1), vuelta = mas(ev.fin, 1);
  let delDia: object[] = [], falla = false, tramos = false;
  const delMes = [v(420, mas(ev.inicio, -2), vuelta, "??", 1), v(380.4, mas(ev.inicio, -3), vuelta), v(380.4, mas(ev.inicio, -3), vuelta), v(90, ev.inicio, vuelta), v(80, ida, ev.fin), v(0, ida, vuelta), { price: 50 }];
  process.env.TRAVELPAYOUTS_TOKEN = "clave"; process.env.ANCLA_ADMIN_SECRET = "s".repeat(40);
  const buena = crearFicha("calendario")!, desde = ev.aeropuerto!.codigo === "LIM" ? "BOG" : "LIM";
  globalThis.fetch = async (u) => {
    const url = String(u);
    if (!url.includes("travelpayouts")) return Response.json(datos);
    pedidas.push(url);
    if (url.includes("one_way=true")) return Response.json({ data: !tramos ? [] : url.includes(`origin=${ev.aeropuerto!.codigo}`)
      ? [v(100, mas(ev.fin, 2), ""), v(60, ev.fin, "")] : [v(120, mas(ev.inicio, -2), "", "CM"), v(150, mas(ev.inicio, -2), ""), v(40, ev.inicio, "")] });
    if (url.includes("week-matrix")) return falla ? new Response(null, { status: 500 }) : Response.json({ data: [{ value: 350, depart_date: ida, return_date: mas(ev.fin, 4), number_of_changes: 1 }, { value: 70, depart_date: mas(ev.inicio, -3), return_date: vuelta, number_of_changes: 0 }] });
    return Response.json({ data: /departure_at=\d{4}-\d\d&/.test(url) ? delMes : delDia });
  };
  const pedir = (origen: string, extra = {}, ficha = buena) => GET(new Request(`https://luanna.test/api/precio?${new URLSearchParams({ slug: ev.slug, origen, ida, vuelta, ...extra })}`, { headers: { "x-ficha": ficha } }));
  try {
    assert.deepEqual(await (await pedir(desde)).json(), { desde: 350, vuelos: [
      { usd: 350, aerolinea: null, ida, vuelta: mas(ev.fin, 4), escalas: 1 },
      { usd: 380, aerolinea: "LATAM", ida: mas(ev.inicio, -3), vuelta, escalas: 0 },
      { usd: 420, aerolinea: null, ida: mas(ev.inicio, -2), vuelta, escalas: 1 }] });
    const n = pedidas.length; assert.ok(n <= 24 && pedidas.some((u) => u.includes(`market=${desde === "LIM" ? "pe" : "co"}`))); assert.ok(!pedidas.some((u) => u.includes("clave")));
    await pedir(desde); assert.equal(pedidas.length, n);
    assert.equal((await pedir("ZZZ")).status, 400);
    assert.equal((await pedir(desde, {}, "falsa")).status, 403);
    assert.equal((await pedir(desde, { slug: "no-existe" })).status, 400);
    assert.equal((await pedir(desde, { vuelta: "2020-01-01" })).status, 400);
    falla = true; delDia = [v(500, ida, vuelta, "CM")];
    const r = await (await pedir(desde === "BOG" ? "MIA" : "BOG")).json() as { desde: number; vuelos: { usd: number }[] };
    assert.deepEqual(r.desde, 380);
    assert.deepEqual(r.vuelos.map((x) => x.usd), [380, 420, 500]);
    tramos = true;
    const t = await (await pedir("MEX")).json() as { vuelos: object[] };
    assert.deepEqual(t.vuelos[0], { usd: 220, aerolinea: null, ida: mas(ev.inicio, -2), vuelta: mas(ev.fin, 2), escalas: 0, tramos: [
      { usd: 120, aerolinea: "Copa Airlines", fecha: mas(ev.inicio, -2), escalas: 0 }, { usd: 100, aerolinea: "LATAM", fecha: mas(ev.fin, 2), escalas: 0 }] });
    assert.equal(t.vuelos.length, 4);
  } finally { globalThis.fetch = red; process.env = antes; }
});

test("la sede de HYROX y el calendario de L'Étape se leen bien", () => {
  assert.equal(direccionHyrox("<p>Event Location: <b>INTEX Osaka, Japan</b></p><p>For more</p>"), "INTEX Osaka, Japan");
  assert.equal(direccionHyrox("<p>Event Location: TBC</p>"), null);
  assert.deepEqual(variantes("INTEX Osaka, Suminoe-ku, Osaka", "Osaka"), ["INTEX Osaka, Suminoe-ku, Osaka", "INTEX Osaka, Osaka", "Suminoe-ku, Osaka"]);
  const item = (dia: string) => `<div class="events-list__item"><span class="events-list__day">${dia}</span><span class="events-list__month">Mar</span><span class="events-list__year">2027</span> Registrations Open <h3>L&#039;Etape Pucón</h3><img src="/img/flags/4x3/cl.svg" alt=""> Pucón, Chile </div> <a href="http://pucon.letapeseries.com" class="overlay"></a>`;
  const [p, ...resto] = leerLetape(item("21") + item("TBD"));
  assert.equal(resto.length, 0);
  assert.deepEqual([p.nombre, p.inicio, p.iso, p.abierta, p.url], ["L'Étape Pucón", "2027-03-21", "CL", true, "https://pucon.letapeseries.com"]);
  assert.equal(nombreMes("2027-04"), "Abril 2027");
});
