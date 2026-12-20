-- Avisos de competencias nuevas (por deporte, país y mes) y de vuelos que bajan.
-- Como en 007, el id es secreto: es el permiso para cambiar o borrar.

-- Cuándo apareció cada competencia. Así se sabe cuáles son nuevas para cada persona.
CREATE TABLE IF NOT EXISTS calendario_vistos (
  slug text PRIMARY KEY,
  visto timestamptz NOT NULL DEFAULT now()
);

-- Una fila por correo: por muchas búsquedas que guarde, recibe un solo correo.
CREATE TABLE IF NOT EXISTS calendario_busquedas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL UNIQUE,
  buzon text NOT NULL,                       -- el buzón real, para contar el tope
  filtros jsonb NOT NULL,                    -- [{"deportes":[],"paises":[],"meses":[]}], máximo 5
  origen text NOT NULL DEFAULT '',           -- aeropuerto de salida, opcional
  pausada boolean NOT NULL DEFAULT false,
  desde timestamptz NOT NULL DEFAULT now(),  -- ya sabe de lo visto antes de este momento
  proximo timestamptz NOT NULL DEFAULT now(),-- no se le escribe antes
  creado timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS calendario_vuelos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL,
  buzon text NOT NULL,
  slug text NOT NULL,
  origen text NOT NULL,
  usd integer NOT NULL,                      -- el precio que la persona ya conoce
  revisado timestamptz NOT NULL DEFAULT now(),
  proximo timestamptz NOT NULL DEFAULT now(),
  creado timestamptz NOT NULL DEFAULT now(),
  UNIQUE (correo, slug, origen)
);
CREATE INDEX IF NOT EXISTS calendario_vuelos_revisado ON calendario_vuelos (revisado);
