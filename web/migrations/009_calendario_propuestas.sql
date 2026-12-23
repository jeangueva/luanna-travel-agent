-- Competencias que manda un organizador desde /agregar. Solo entran al
-- calendario cuando alguien del equipo las aprueba. El id es secreto: va solo
-- en el correo a team@luanna.app y es el permiso para aprobar o rechazar.
CREATE TABLE IF NOT EXISTS calendario_propuestas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  categoria text NOT NULL,
  inicio text NOT NULL,          -- YYYY-MM-DD
  fin text NOT NULL,
  ciudad text NOT NULL,
  iso text NOT NULL,
  url text NOT NULL,
  detalle text NOT NULL DEFAULT '',
  correo text NOT NULL,          -- de quien la manda, por si falta algo
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  creado timestamptz NOT NULL DEFAULT now(),
  revisado timestamptz
);
CREATE INDEX IF NOT EXISTS calendario_propuestas_estado ON calendario_propuestas (estado, inicio);
