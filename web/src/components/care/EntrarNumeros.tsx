'use client'
import { useState, type FormEvent } from 'react'
import { LogOut } from 'lucide-react'

export function EntrarNumeros({ configurado }: { configurado: boolean }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const r = await fetch('/api/sesion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave: new FormData(e.currentTarget).get('clave') }) })
      if (!r.ok) throw new Error((await r.json()).error)
      window.location.reload()
    } catch (err) { setError(err instanceof Error && err.message ? err.message : 'No pudimos conectar. Vuelve a intentar.'); setBusy(false) }
  }
  if (!configurado) return <p className="care-error" role="alert">Falta configurar ANCLA_ADMIN_SECRET en el servidor.</p>
  return (
    <form className="care-panel" onSubmit={entrar}>
      <label className="care-field" htmlFor="clave">Clave de administración
        <input id="clave" name="clave" type="password" required autoComplete="current-password" disabled={busy} aria-invalid={Boolean(error)} />
      </label>
      {error && <p className="care-error" role="alert">{error}</p>}
      <button className="care-button" disabled={busy}>{busy ? 'Entrando…' : 'Ver los números'}</button>
    </form>
  )
}

export function SalirNumeros() {
  async function salir() { await fetch('/api/sesion', { method: 'DELETE' }).catch(() => {}); window.location.reload() }
  return <nav className="care-nav" aria-label="Sesión"><button onClick={salir}><LogOut size={20} aria-hidden="true" /> Salir</button></nav>
}
