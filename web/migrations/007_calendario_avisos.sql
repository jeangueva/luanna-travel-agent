-- Avisos por correo de una competencia. El id es secreto: va en los enlaces
-- para confirmar y darse de baja. Se borra al terminar la competencia.
CREATE TABLE IF NOT EXISTS calendario_avisos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL,
  slug text NOT NULL,
  -- Lo último que la persona sabe; se avisa cuando el calendario diga otra cosa.
  inicio text NOT NULL,                     -- YYYY-MM-DD
  abierta boolean NOT NULL DEFAULT false,
  recordado integer NOT NULL DEFAULT 999,   -- último recordatorio para reservar, en días antes
  enviado timestamptz NOT NULL DEFAULT now(), -- último correo de confirmación
  confirmado timestamptz,
  creado timestamptz NOT NULL DEFAULT now(),
  UNIQUE (correo, slug)
);
CREATE INDEX IF NOT EXISTS calendario_avisos_enviado ON calendario_avisos (enviado);
