import test from 'node:test'
import assert from 'node:assert/strict'
import { AMBITO, PASOS, NOMBRE_PASO, validarRegistro } from '../src/lib/medicion'
import { crearFicha, visitaDeFicha, DURACION_FICHA } from '../src/lib/ficha-visita'
import { crearSesion, sujetoDeSesion, sesionValida, mismoOrigen, DURACION_SESION } from '../src/lib/portal-auth'
import { POST as medir } from '../app/api/medicion/route'
import { POST as login, DELETE as logout } from '../app/api/sesion/route'

const secret = 's'.repeat(40)
function conClave<T>(fn: () => T | Promise<T>) {
  const antes = process.env.ANCLA_ADMIN_SECRET
  process.env.ANCLA_ADMIN_SECRET = secret
  return Promise.resolve(fn()).finally(() => { if (antes === undefined) delete process.env.ANCLA_ADMIN_SECRET; else process.env.ANCLA_ADMIN_SECRET = antes })
}

test('cada paso tiene nombre y solo se aceptan pasos y reservas conocidos', () => {
  for (const p of PASOS) assert.ok(NOMBRE_PASO[p])
  assert.deepEqual(validarRegistro({ paso: 'copiado', reserva: 'hotel', demo: true, ficha: 'x' }), { paso: 'copiado', reserva: 'hotel', demo: true, ficha: 'x' })
  assert.equal(validarRegistro({ paso: 'inicio', reserva: 'vuelo', ficha: 'x' }).demo, false)
  assert.throws(() => validarRegistro({ paso: 'pago', reserva: 'hotel', ficha: 'x' }))
  assert.throws(() => validarRegistro({ paso: 'inicio', reserva: 'crucero', ficha: 'x' }))
  assert.throws(() => validarRegistro({ paso: 'inicio', reserva: 'hotel' }))
})

test('la ficha de visita está firmada, vence y no sirve para otro ámbito', () => conClave(() => {
  const now = Date.UTC(2026, 10, 13)
  const ficha = crearFicha(AMBITO, now)!
  assert.match(visitaDeFicha(ficha, AMBITO, now)!, /^[a-f0-9]{24}$/)
  assert.equal(visitaDeFicha(ficha, 'otro', now), null)
  assert.equal(visitaDeFicha(ficha, AMBITO, now + DURACION_FICHA * 1000), null)
  assert.equal(visitaDeFicha(ficha.slice(0, -1) + (ficha.endsWith('0') ? '1' : '0'), AMBITO, now), null)
}))

test('la API de medición rechaza otros orígenes, datos inválidos y fichas falsas', () => conClave(async () => {
  const req = (body: unknown, origin = 'https://luanna.test') => new Request('https://luanna.test/api/medicion', { method: 'POST', headers: { origin }, body: JSON.stringify(body) })
  const ficha = crearFicha(AMBITO)!
  assert.equal((await medir(req({ paso: 'inicio', reserva: 'vuelo', ficha }, 'https://evil.test'))).status, 403)
  assert.equal((await medir(req({ paso: 'nada', reserva: 'vuelo', ficha }))).status, 400)
  assert.equal((await medir(req({ paso: 'inicio', reserva: 'vuelo', ficha: '1'.repeat(10) + '.' + 'a'.repeat(24) + '.' + 'b'.repeat(64) }))).status, 403)
  // Con ficha válida y sin base de datos, no rompe al visitante.
  assert.equal((await medir(req({ paso: 'inicio', reserva: 'vuelo', ficha }))).status, 204)
}))

test('sesiones firmadas expiran y rechazan firmas alteradas y claves rotadas', () => {
  const now = Date.UTC(2026, 9, 20)
  const token = crearSesion(secret, now)
  assert.equal(sujetoDeSesion(token, secret, now), 'admin')
  assert.equal(sesionValida(token, secret, now + DURACION_SESION * 1000), false)
  assert.equal(sesionValida(token + '0', secret, now), false)
  assert.equal(sesionValida(token, secret + 'rotated', now), false)
  assert.equal(sesionValida(token, null, now), false)
  assert.throws(() => crearSesion(secret, now, "x' OR 1=1"))
})

test('el acceso de administración exige origen y clave, y crea cookies seguras', () => conClave(async () => {
  const req = (body: unknown, origin = 'https://luanna.test') => new Request('https://luanna.test/api/sesion', { method: 'POST', headers: { origin }, body: JSON.stringify(body) })
  assert.equal(mismoOrigen(new Request('https://luanna.test/api')), false)
  assert.equal((await login(req({ clave: secret }, 'https://evil.test'))).status, 403)
  assert.equal((await login(req({ clave: 'wrong' }))).status, 401)
  const ok = await login(req({ clave: secret }))
  assert.equal(ok.status, 200)
  const cookie = ok.headers.get('set-cookie')!
  for (const marca of [/HttpOnly/, /SameSite=Strict/, /Secure/]) assert.match(cookie, marca)
  assert.equal((await logout(req({}))).headers.get('set-cookie')?.includes('Max-Age=0'), true)
  delete process.env.ANCLA_ADMIN_SECRET
  assert.equal((await login(req({ clave: secret }))).status, 503)
}))
