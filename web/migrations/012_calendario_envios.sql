-- Un registro por cada correo que sale porque alguien llenó un formulario. El tope diario cuenta
-- envíos y no altas: así ni reenviar un enlace ni borrar el alta lo esquivan.
-- `buzon` es una huella (sha256), no el correo. Se borra a los 2 días.
CREATE TABLE IF NOT EXISTS calendario_envios (
  buzon text NOT NULL,
  enviado timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS calendario_envios_enviado ON calendario_envios (enviado);
