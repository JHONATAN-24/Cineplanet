-- ============================================================
-- MIGRACIÓN: Actualizar tabla peliculas_boleteria
-- FIX: window functions no permitidas en UPDATE directo
-- Ejecutar en: Supabase → SQL Editor
-- ============================================================

-- 1. Agregar columna "codigo" (identificador legible, ej: CP-001)
ALTER TABLE peliculas_boleteria
  ADD COLUMN IF NOT EXISTS codigo TEXT;

-- 2. Renombrar sinopsis → descripcion
ALTER TABLE peliculas_boleteria
  RENAME COLUMN sinopsis TO descripcion;

-- 3. Renombrar duracion_min → duracion
ALTER TABLE peliculas_boleteria
  RENAME COLUMN duracion_min TO duracion;

-- 4. Agregar director
ALTER TABLE peliculas_boleteria
  ADD COLUMN IF NOT EXISTS director TEXT;

-- 5. Agregar actores
ALTER TABLE peliculas_boleteria
  ADD COLUMN IF NOT EXISTS actores TEXT[] DEFAULT '{}';

-- 6. Agregar subtitulos
ALTER TABLE peliculas_boleteria
  ADD COLUMN IF NOT EXISTS subtitulos BOOLEAN DEFAULT false;

-- 7. Agregar estado
ALTER TABLE peliculas_boleteria
  ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'En cartelera';

-- 8. Generar códigos usando subquery (FIX: sin window function en UPDATE)
UPDATE peliculas_boleteria p
SET codigo = sub.nuevo_codigo
FROM (
  SELECT id, 'CP-' || LPAD(ROW_NUMBER() OVER (ORDER BY fecha_creacion)::TEXT, 3, '0') AS nuevo_codigo
  FROM peliculas_boleteria
) sub
WHERE p.id = sub.id;

-- 9. Poblar estado desde activo (si activo=true → 'En cartelera', si no → 'Retirada')
UPDATE peliculas_boleteria
SET estado = CASE WHEN activo = true THEN 'En cartelera' ELSE 'Retirada' END
WHERE estado IS NULL OR estado = '';

-- 10. Agregar constraint de estado
ALTER TABLE peliculas_boleteria
  ADD CONSTRAINT chk_estado_pelicula
  CHECK (estado IN ('En cartelera', 'Próximamente', 'Retirada'));

-- 11. Hacer codigo NOT NULL y UNIQUE ahora que todos tienen valor
ALTER TABLE peliculas_boleteria
  ALTER COLUMN codigo SET NOT NULL;

ALTER TABLE peliculas_boleteria
  ADD CONSTRAINT peliculas_codigo_unique UNIQUE (codigo);

-- 12. Índices
CREATE INDEX IF NOT EXISTS idx_peliculas_estado ON peliculas_boleteria(estado);
CREATE INDEX IF NOT EXISTS idx_peliculas_codigo ON peliculas_boleteria(codigo);

-- ============================================================
-- VERIFICAR RESULTADO — Ejecuta esto por separado:
-- ============================================================
-- SELECT codigo, titulo, descripcion, genero, clasificacion,
--        duracion, director, actores, idioma, subtitulos, estado
-- FROM peliculas_boleteria
-- ORDER BY codigo;
