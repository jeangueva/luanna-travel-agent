-- Medición del recorrido de revisión. Cuenta pasos, no personas: sin IP, sin
-- cookies y sin datos de la reserva. Cada paso cuenta una vez por visita.
CREATE TABLE IF NOT EXISTS care_pasos (
  visita text NOT NULL,
  paso text NOT NULL,
  reserva text NOT NULL,          -- 'vuelo' | 'hotel'
  demo boolean NOT NULL DEFAULT false,
  creado timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visita, paso)
);
CREATE INDEX IF NOT EXISTS care_pasos_creado ON care_pasos (creado);
