-- Visitas y clics del calendario. Cuenta visitas, no personas: sin IP, sin
-- cookies y sin la ciudad de salida. Cada acción cuenta una vez por visita y competencia.
CREATE TABLE IF NOT EXISTS calendario_clics (
  visita text NOT NULL,
  accion text NOT NULL,           -- 'portada' | 'ver' | 'mapa' | 'hoteles' | 'vuelos' | 'web'
  slug text NOT NULL DEFAULT '',  -- competencia; vacío en la portada
  creado timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visita, accion, slug)
);
CREATE INDEX IF NOT EXISTS calendario_clics_creado ON calendario_clics (creado);
