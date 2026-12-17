import test from "node:test";
import assert from "node:assert/strict";
import { AMBITO_CLICS, validarClic } from "../src/lib/clics";
import { crearFicha, visitaDeFicha } from "../src/lib/ficha-visita";
import { GET, POST } from "../app/api/clics/route";
import datos from "../data/eventos.json";

const url = "https://luanna.test/api/clics";
const enviar = (body: unknown, origin = "https://luanna.test") => POST(new Request(url, { method: "POST", headers: { origin }, body: JSON.stringify(body) }));

test("solo se aceptan acciones conocidas y con su competencia", () => {
  assert.equal(validarClic({ accion: "portada", slug: "", ficha: "x" }).accion, "portada");
  assert.throws(() => validarClic({ accion: "portada", slug: "algo", ficha: "x" }));
  assert.throws(() => validarClic({ accion: "hoteles", slug: "", ficha: "x" }));
  assert.throws(() => validarClic({ accion: "comprar", slug: "a", ficha: "x" }));
  assert.throws(() => validarClic({ accion: "ver", slug: "../x", ficha: "x" }));
});

test("los clics exigen ficha firmada, mismo origen y una competencia real", async () => {
  const antes = process.env.ANCLA_ADMIN_SECRET, red = globalThis.fetch, aviso = console.warn;
  process.env.ANCLA_ADMIN_SECRET = "s".repeat(40);
  globalThis.fetch = async () => Response.json(datos); console.warn = () => {};
  try {
    const { ficha } = await GET(new Request(url, { headers: { "sec-fetch-site": "same-origin" } })).json();
    assert.ok(visitaDeFicha(ficha, AMBITO_CLICS));
    assert.equal(GET(new Request(url, { headers: { "sec-fetch-site": "cross-site" } })).status, 403);
    const slug = datos[0].slug;
    assert.equal((await enviar({ accion: "ver", slug, ficha })).status, 204);
    assert.equal((await enviar({ accion: "ver", slug: "no-existe-2027", ficha })).status, 400);
    assert.equal((await enviar({ accion: "ver", slug, ficha }, "https://evil.test")).status, 403);
    assert.equal((await enviar({ accion: "ver", slug, ficha: crearFicha("care") })).status, 403);
  } finally { globalThis.fetch = red; console.warn = aviso; if (antes === undefined) delete process.env.ANCLA_ADMIN_SECRET; else process.env.ANCLA_ADMIN_SECRET = antes; }
});
