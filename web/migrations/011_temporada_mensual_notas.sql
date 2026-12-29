-- Mi temporada en varios equipos, correo del mes por país y calificaciones.
-- Como en 007 y 008, cada id es secreto: es el permiso para ver, cambiar o borrar.

CREATE TABLE IF NOT EXISTS calendario_temporadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL UNIQUE,
  buzon text NOT NULL,
  slugs jsonb NOT NULL DEFAULT '[]',
  enviado timestamptz NOT NULL DEFAULT now(), -- último correo con el enlace
  abierta timestamptz,                        -- primera vez que se usó el enlace; sin esto se borra en 7 días
  creado timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS calendario_mensual (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL,
  buzon text NOT NULL,
  iso text NOT NULL,
  mes text NOT NULL,                          -- YYYY-MM del último resumen; al apuntarse, el mes actual
  creado timestamptz NOT NULL DEFAULT now(),
  UNIQUE (correo, iso)
);

-- Cuándo se vio por primera vez la inscripción abierta.
ALTER TABLE calendario_vistos ADD COLUMN IF NOT EXISTS abierta timestamptz;

-- Una calificación cuenta solo si se confirma desde el correo. `serie` es la carrera sin el año.
CREATE TABLE IF NOT EXISTS calendario_notas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  serie text NOT NULL,
  slug text NOT NULL,
  correo text NOT NULL,
  buzon text NOT NULL,
  organizacion smallint NOT NULL CHECK (organizacion BETWEEN 1 AND 5),
  recorrido smallint NOT NULL CHECK (recorrido BETWEEN 1 AND 5),
  hidratacion smallint NOT NULL CHECK (hidratacion BETWEEN 1 AND 5),
  confirmada timestamptz,
  creado timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS calendario_notas_una ON calendario_notas (buzon, serie) WHERE confirmada IS NOT NULL;
CREATE INDEX IF NOT EXISTS calendario_notas_serie ON calendario_notas (serie) WHERE confirmada IS NOT NULL;

-- Correos que salieron en 24 h porque alguien llenó un formulario. Todos comparten el mismo tope.
CREATE OR REPLACE VIEW calendario_correos_hoy AS
SELECT (SELECT count(*) FROM calendario_avisos WHERE enviado > now() - interval '1 day')
  + (SELECT count(*) FROM calendario_busquedas WHERE creado > now() - interval '1 day')
  + (SELECT count(*) FROM calendario_vuelos WHERE creado > now() - interval '1 day')
  + (SELECT count(*) FROM calendario_temporadas WHERE enviado > now() - interval '1 day')
  + (SELECT count(*) FROM calendario_mensual WHERE creado > now() - interval '1 day')
  + (SELECT count(*) FROM calendario_notas WHERE creado > now() - interval '1 day') AS n;
