-- El tope por persona se cuenta por buzón real: ana+1@gmail.com y a.na@gmail.com son el mismo.
ALTER TABLE calendario_propuestas ADD COLUMN IF NOT EXISTS buzon text NOT NULL DEFAULT '';
UPDATE calendario_propuestas SET buzon = correo WHERE buzon = '';
CREATE INDEX IF NOT EXISTS calendario_propuestas_buzon ON calendario_propuestas (buzon, creado);
