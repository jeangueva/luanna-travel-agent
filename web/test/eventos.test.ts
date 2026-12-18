import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aFechaLocal,
  diasFaltantes,
  fechaCorta,
  fechaLarga,
  rangoFechas,
  sumarDias,
} from "../src/lib/fechas.js";
import { urlHoteles, urlStay22, urlVuelos, ventanaEstadia } from "../src/lib/afiliados.js";
import { calendario, obtenerEvento, proximos, validarCalendario } from "../src/lib/eventos.js";
import { esCategoria, type Evento } from "../src/lib/eventos-types.js";
import { aSlug, candidatos, elegirAeropuerto, enumerar, ofertas, fechaInglesa, km } from "../scripts/importar-eventos.js";
import { buscarAeropuertos, entender } from "../src/lib/aeropuertos.js";
import datos from "../data/eventos.json";

test("la fecha se interpreta en calendario local, no en UTC", () => {
  // Con `new Date("2026-11-07")` esto daría 6 en cualquier zona al oeste de
  // Greenwich: la carrera aparecería un día antes de lo que es.
  const d = aFechaLocal("2026-11-07");
  assert.equal(d.getDate(), 7);
  assert.equal(d.getMonth(), 10);
  assert.equal(fechaLarga("2026-11-07"), "7 de noviembre de 2026");
  assert.equal(fechaCorta("2026-12-13"), "13 dic 2026");
});

test("sumarDias cruza fin de mes y de año sin pasar por UTC", () => {
  assert.equal(sumarDias("2026-11-07", -1), "2026-11-06");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(sumarDias("2028-03-01", -1), "2028-02-29");
});

test("diasFaltantes cuenta días de calendario", () => {
  assert.equal(diasFaltantes("2026-11-07", new Date(2026, 10, 5, 23, 59)), 2);
  assert.equal(diasFaltantes("2026-11-07", new Date(2026, 10, 7, 6, 0)), 0);
  assert.equal(diasFaltantes("2026-11-07", new Date(2026, 10, 8)), -1);
});

test("la ventana de estadía cubre víspera y recuperación", () => {
  assert.deepEqual(ventanaEstadia("2026-11-07"), {
    checkin: "2026-11-06",
    checkout: "2026-11-08",
  });
});

test("Stay22 se ancla en la coordenada de partida, no en la ciudad", () => {
  const url = new URL(
    urlStay22({
      aid: "luanna",
      lat: -12.1745,
      lng: -77.0221,
      checkin: "2026-11-06",
      checkout: "2026-11-08",
      titulo: "Reto Olaya Inverso",
    }),
  );
  assert.equal(url.origin + url.pathname, "https://www.stay22.com/embed/gm");
  assert.equal(url.searchParams.get("aid"), "luanna");
  assert.equal(url.searchParams.get("lat"), "-12.1745");
  assert.equal(url.searchParams.get("lng"), "-77.0221");
  assert.equal(url.searchParams.get("checkin"), "2026-11-06");
});

test("los hoteles se abren por Stay22 con ciudad, fechas y nuestro ID", () => {
  const url = new URL(urlHoteles({ aid: "luanna", destino: "Lima, Perú", checkin: "2027-04-24", checkout: "2027-04-26" }));
  assert.equal(url.origin + url.pathname, "https://www.stay22.com/allez/booking");
  assert.deepEqual([url.searchParams.get("aid"), url.searchParams.get("address"), url.searchParams.get("checkin")], ["luanna", "Lima, Perú", "2027-04-24"]);
});

test("los vuelos llevan origen, destino, fechas, personas y marker", () => {
  assert.equal(urlVuelos({ marker: "9", origen: "BOG", destino: "LIM", ida: "2027-04-24", vuelta: "2027-04-26", adultos: 2 }), "https://www.aviasales.com/search/BOG2404LIM26042?marker=9");
});

test("en eventos largos se sugieren pocas noches", () => {
  assert.deepEqual(ventanaEstadia("2027-01-20", "2027-01-31"), { checkin: "2027-01-19", checkout: "2027-01-23" });
  assert.deepEqual(ventanaEstadia("2027-03-05", "2027-03-07"), { checkin: "2027-03-04", checkout: "2027-03-08" });
});

test("rangoFechas evita repetir mes y año", () => {
  assert.equal(rangoFechas("2027-03-07", "2027-03-07"), "7 mar 2027");
  assert.equal(rangoFechas("2027-03-05", "2027-03-07"), "5 – 7 mar 2027");
  assert.equal(rangoFechas("2027-04-30", "2027-05-02"), "30 abr – 2 may 2027");
});

test("el calendario publicado está completo y bien formado", () => {
  const eventos = datos as Evento[];
  assert.ok(eventos.length > 100);
  assert.equal(new Set(eventos.map((e) => e.slug)).size, eventos.length);
  for (const e of eventos) {
    assert.ok(esCategoria(e.categoria), e.slug);
    assert.match(e.inicio, /^20\d\d-\d\d-\d\d$/); assert.ok(e.fin >= e.inicio, e.slug);
    assert.ok(Math.abs(e.lat) <= 90 && Math.abs(e.lng) <= 180 && (e.lat || e.lng), e.slug);
    assert.ok(e.ciudad && e.pais && e.fuente, e.slug); assert.match(e.url, /^https:\/\//);
    if (e.aeropuerto) assert.match(e.aeropuerto.codigo, /^[A-Z]{3}$/);
  }
});

test("solo se listan eventos vigentes y se encuentran por deporte y slug", () => {
  const todos = datos as Evento[], e = proximos(todos, "2027-03-01")[0];
  assert.ok(proximos(todos, "2027-03-01").every((x) => x.inicio >= "2027-03-01"));
  assert.equal(obtenerEvento(todos, e.categoria, e.slug)?.nombre, e.nombre);
  assert.equal(obtenerEvento(todos, "acuabike", e.slug), null);
});

test("el importador interpreta fechas, nombres y aeropuertos", () => {
  assert.equal(fechaInglesa("7. Jan. 2027"), "2027-01-07");
  assert.equal(fechaInglesa("25 Apr 2027"), "2027-04-25");
  assert.equal(fechaInglesa("Date coming soon!"), null);
  assert.equal(aSlug("Media Maratón de Bogotá 2027"), "media-maraton-de-bogota-2027");
  assert.ok(Math.abs(km({ lat: -12.02, lng: -77.11 }, { lat: 4.7, lng: -74.14 }) - 1890) < 30);
  const a = (codigo: string, lng: number, grande: boolean) => ({ codigo, nombre: codigo, ciudad: codigo, iso: "PE", lat: 0, lng, grande });
  // Una pista a 60 km pierde frente a un aeropuerto grande a 100 km; una a 10 km, no.
  assert.equal(elegirAeropuerto({ lat: 0, lng: 0 }, [a("CHI", 0.54, false), a("GRA", 0.9, true)])?.codigo, "GRA");
  assert.equal(elegirAeropuerto({ lat: 0, lng: 0 }, [a("CHI", 0.09, false), a("GRA", 0.9, true)])?.codigo, "CHI");
  assert.equal(elegirAeropuerto({ lat: 0, lng: 0 }, [a("LEJ", 9, true)]), null);
});

test("el calendario que llega de GitHub se valida antes de mostrarse", () => {
  const todos = datos as Evento[];
  assert.equal(validarCalendario(todos).length, todos.length);
  const malos = [{ ...todos[0], url: "javascript:alert(1)" }, { ...todos[0], slug: "../x" }, { ...todos[0], url: "https://malo.com/hyrox.com" }, { ...todos[0], url: "https://hyrox.com.malo.com/" }, { ...todos[0], fuente: "constructor" }, { ...todos[0], nombre: "<b>Gana</b>" }, { ...todos[0], nombre: "Premio en www.malo.com" }, { ...todos[0], lat: 999 }, null];
  assert.equal(validarCalendario([...todos, ...malos]).length, todos.length);
  assert.throws(() => validarCalendario([]));
  assert.throws(() => validarCalendario({ error: "404" }));
});

test("el sitio usa el calendario de GitHub y, si falla, la copia incluida", async () => {
  const original = globalThis.fetch, reloj = Date.now, aviso = console.warn;
  const todos = datos as Evento[], nuevo = { ...todos[0], slug: "carrera-nueva-2027", nombre: "Carrera Nueva" };
  console.warn = () => {};
  try {
    globalThis.fetch = async () => { throw new Error("sin red"); };
    assert.equal((await calendario()).length, todos.length);
    Date.now = () => reloj() + 6 * 60_000; // Vence la espera tras el fallo.
    globalThis.fetch = async () => Response.json([...todos, nuevo]);
    assert.ok((await calendario()).some((e) => e.slug === nuevo.slug));
    Date.now = () => reloj() + 60 * 60_000;
    globalThis.fetch = async () => new Response("roto", { status: 500 });
    assert.ok((await calendario()).some((e) => e.slug === nuevo.slug), "conserva lo último bueno");
  } finally { globalThis.fetch = original; Date.now = reloj; console.warn = aviso; }
});

test("los puntos alternativos del mapa quedan a menos de 2,5 km del real", () => {
  const p = { lat: -25.26969, lng: -57.61297 }, c = candidatos(p);
  assert.deepEqual(c[0], p);
  assert.ok(c.every((x) => km(p, x) < 2.5));
});

test("la ciudad de salida se entiende por nombre, sin tildes o por código", () => {
  const l = ["Lima, Perú (LIM)", "Limassol, Chipre (XXL)", "Bogotá, Colombia (BOG)", "Ciudad de México, México (MEX)", "San José, Costa Rica (SJO)", "San Juan, Argentina (UAQ)"];
  assert.deepEqual(buscarAeropuertos(l, "lim").slice(0, 2), [l[0], l[1]]);
  assert.deepEqual(buscarAeropuertos(l, "bogota"), [l[2]]);
  assert.deepEqual(buscarAeropuertos(l, "mexico"), [l[3]]);
  assert.deepEqual(buscarAeropuertos(l, "l"), []);
  assert.equal(entender(l, "lima"), "LIM");
  assert.equal(entender(l, "bog"), "BOG");
  assert.equal(entender(l, l[3]), "MEX");
  assert.equal(entender(l, "san"), "");
  assert.equal(entender([], "lim"), "LIM");
});

test("el importador lee distancias e inscripción abierta", () => {
  const o = (d: string, n: string) => `{"availability":"http://schema.org/${d}","@type":"Offer","itemOffered":"${n}","price":"1"}`;
  assert.deepEqual(ofertas(o("InStock", "10K") + o("InStock", "Marathon") + o("SoldOut", "Half Marathon") + o("InStock", "VIP Package")), { distancias: ["maratón", "media maratón", "10K"], abierta: true });
  assert.deepEqual(ofertas(o("SoldOut", "Marathon")), { distancias: ["maratón"], abierta: false });
  assert.equal(enumerar(["20K", "50K", "100K"]), "20K, 50K y 100K");
});
