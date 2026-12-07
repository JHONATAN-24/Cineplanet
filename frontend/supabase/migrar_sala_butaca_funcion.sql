-- ============================================================
-- MIGRACIÓN: Sala, Butaca, Funcion, Entrada, Espectador
-- Basado en las clases Java del proyecto CineSpacio
--
-- Clases Java → Tablas SQL:
--   Sala       → salas         (numero, aforo, tipo, List<Funcion>)
--   Funcion    → funciones      (pelicula, sala, formato, estado,
--                                asientosDisponibles, fechaInicio/Fin, horaInicio/Fin)
--   Butaca     → butacas        (funcion, fila, numero, estado)
--   Entrada    → entradas       (butaca, venta, tipo, precio, codigoQR)
--   Espectador → espectadores   (extends Persona: nombre, dni, correo, telefono)
--
-- Ejecutar en: Supabase → SQL Editor
-- ============================================================

-- ══════════════════════════════════════════════════════════════
-- PASO 1: Eliminar tablas viejas que serán reemplazadas
-- ══════════════════════════════════════════════════════════════

DROP TABLE IF EXISTS bloqueos_butacas  CASCADE;
DROP TABLE IF EXISTS detalles_venta    CASCADE;
DROP TABLE IF EXISTS entradas          CASCADE;
DROP TABLE IF EXISTS butacas           CASCADE;
DROP TABLE IF EXISTS funciones         CASCADE;
DROP TABLE IF EXISTS salas             CASCADE;
DROP TABLE IF EXISTS espectadores      CASCADE;

-- ══════════════════════════════════════════════════════════════
-- PASO 2: Nuevos ENUMs necesarios
-- ══════════════════════════════════════════════════════════════

-- Tipo de sala (clase Sala.tipo)
DO $$ BEGIN
  CREATE TYPE tipo_sala AS ENUM ('2D', '3D', 'IMAX', 'VIP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Estado de butaca (clase Butaca.estado)
DO $$ BEGIN
  CREATE TYPE estado_butaca AS ENUM ('disponible', 'ocupada', 'bloqueada', 'mantenimiento');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Estado de función (clase Funcion.estado)
DO $$ BEGIN
  CREATE TYPE estado_funcion AS ENUM ('programada', 'en_curso', 'finalizada', 'cancelada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ══════════════════════════════════════════════════════════════
-- TABLA: salas
-- Clase Java: Sala { numero, aforo, tipo, List<Funcion> }
-- ══════════════════════════════════════════════════════════════

CREATE TABLE salas (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id   UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,

  -- De la clase Sala:
  numero    INT NOT NULL,            -- Sala.numero
  aforo     INT NOT NULL,            -- Sala.aforo
  tipo      tipo_sala NOT NULL,      -- Sala.tipo ('2D','3D','IMAX','VIP')

  -- Configuración del layout (para el mapa de butacas)
  filas     TEXT[] NOT NULL,         -- ej: ['A','B','C','D','E','F','G','H']
  columnas  INT NOT NULL,            -- cantidad de butacas por fila

  activa    BOOLEAN DEFAULT true,

  UNIQUE(sede_id, numero)            -- no puede haber dos "Sala 1" en la misma sede
);

CREATE INDEX idx_salas_sede  ON salas(sede_id);
CREATE INDEX idx_salas_tipo  ON salas(tipo);

-- ══════════════════════════════════════════════════════════════
-- TABLA: funciones
-- Clase Java: Funcion { codigoFuncion, pelicula, sala, formato,
--                       estado, asientosDisponibles,
--                       fechaInicio, horaInicio, fechaFin, horaFin }
-- ══════════════════════════════════════════════════════════════

CREATE TABLE funciones (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id             UUID NOT NULL REFERENCES sedes(id),
  sala_id             UUID NOT NULL REFERENCES salas(id),
  pelicula_id         UUID NOT NULL REFERENCES peliculas_boleteria(id),

  -- De la clase Funcion:
  codigo_funcion      SERIAL,                     -- Funcion.codigoFuncion (auto)
  formato             formato_funcion NOT NULL,   -- Funcion.formato
  idioma              idioma_funcion NOT NULL,
  estado              estado_funcion NOT NULL DEFAULT 'programada',  -- Funcion.estado
  asientos_disponibles INT NOT NULL,              -- Funcion.asientosDisponibles

  -- Fecha y hora separadas como en la clase Java
  fecha_inicio        DATE NOT NULL,              -- Funcion.fechaInicio
  hora_inicio         TIME NOT NULL,              -- Funcion.horaInicio
  fecha_fin           DATE NOT NULL,              -- Funcion.fechaFin
  hora_fin            TIME NOT NULL,              -- Funcion.horaFin

  -- Campo combinado para facilitar queries de rango
  fecha_hora_inicio   TIMESTAMPTZ GENERATED ALWAYS AS
                        (fecha_inicio + hora_inicio) STORED,

  fecha_creacion      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_funciones_sede      ON funciones(sede_id);
CREATE INDEX idx_funciones_pelicula  ON funciones(pelicula_id);
CREATE INDEX idx_funciones_sala      ON funciones(sala_id);
CREATE INDEX idx_funciones_fecha     ON funciones(fecha_hora_inicio);
CREATE INDEX idx_funciones_estado    ON funciones(estado);

-- ══════════════════════════════════════════════════════════════
-- TABLA: butacas
-- Clase Java: Butaca { codigoButaca, funcion, fila, numero, estado }
-- Una butaca pertenece a una función específica (no a la sala en abstracto)
-- ══════════════════════════════════════════════════════════════

CREATE TABLE butacas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  funcion_id      UUID NOT NULL REFERENCES funciones(id) ON DELETE CASCADE,

  -- De la clase Butaca:
  fila            CHAR(1) NOT NULL,              -- Butaca.fila  (ej: 'A', 'B', 'C')
  numero          INT NOT NULL,                  -- Butaca.numero (ej: 1, 2, 3)
  estado          estado_butaca NOT NULL DEFAULT 'disponible', -- Butaca.estado

  -- Código legible compuesto (ej: "A5")
  codigo          TEXT GENERATED ALWAYS AS (fila || numero::TEXT) STORED,

  UNIQUE(funcion_id, fila, numero)               -- no hay dos butacas A5 en la misma función
);

CREATE INDEX idx_butacas_funcion ON butacas(funcion_id);
CREATE INDEX idx_butacas_estado  ON butacas(estado);
CREATE INDEX idx_butacas_codigo  ON butacas(codigo);

-- ══════════════════════════════════════════════════════════════
-- TABLA: espectadores
-- Clase Java: Espectador extends Persona { nombre, dni, correo, telefono }
-- Se guarda aunque no tenga cuenta en el sistema
-- ══════════════════════════════════════════════════════════════

CREATE TABLE espectadores (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- De la clase Persona (padre):
  nombre      TEXT NOT NULL,
  dni         CHAR(8),

  -- De la clase Espectador:
  correo      TEXT,
  telefono    TEXT,

  -- Vínculo opcional con usuario registrado
  usuario_id  UUID REFERENCES usuarios(id) ON DELETE SET NULL,

  fecha_creacion TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(dni)   -- un DNI = un espectador
);

CREATE INDEX idx_espectadores_dni    ON espectadores(dni);
CREATE INDEX idx_espectadores_correo ON espectadores(correo);

-- ══════════════════════════════════════════════════════════════
-- TABLA: entradas
-- Clase Java: Entrada { butaca, venta, tipoEntrada, precio, codigoQR }
-- Reemplaza a "detalles_venta" — más fiel al modelo del amigo
-- ══════════════════════════════════════════════════════════════

CREATE TABLE entradas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id        UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  butaca_id       UUID NOT NULL REFERENCES butacas(id),
  espectador_id   UUID REFERENCES espectadores(id) ON DELETE SET NULL,

  -- De la clase Entrada:
  tipo_entrada    tipo_entrada NOT NULL,          -- 'General','Niño','Adulto mayor'
  precio          NUMERIC(10,2) NOT NULL,
  numero_boleto   TEXT NOT NULL UNIQUE,           -- correlativo imprimible
  codigo_qr       TEXT NOT NULL,                  -- para validación en puerta

  -- Estado
  canjeada        BOOLEAN DEFAULT false,
  fecha_canje     TIMESTAMPTZ,

  UNIQUE(butaca_id)   -- una butaca = una entrada (no se puede vender dos veces)
);

CREATE INDEX idx_entradas_venta     ON entradas(venta_id);
CREATE INDEX idx_entradas_butaca    ON entradas(butaca_id);
CREATE INDEX idx_entradas_boleto    ON entradas(numero_boleto);

-- ══════════════════════════════════════════════════════════════
-- PASO 3: Habilitar RLS en las nuevas tablas
-- ══════════════════════════════════════════════════════════════

ALTER TABLE salas        ENABLE ROW LEVEL SECURITY;
ALTER TABLE funciones    ENABLE ROW LEVEL SECURITY;
ALTER TABLE butacas      ENABLE ROW LEVEL SECURITY;
ALTER TABLE espectadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE entradas     ENABLE ROW LEVEL SECURITY;

-- Salas: lectura pública, escritura solo admin
CREATE POLICY "salas_lectura"   ON salas     FOR SELECT USING (activa = true);
CREATE POLICY "salas_admin"     ON salas     FOR ALL    USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

-- Funciones: lectura pública de las programadas
CREATE POLICY "funciones_lectura" ON funciones FOR SELECT USING (estado != 'cancelada');
CREATE POLICY "funciones_staff"   ON funciones FOR ALL    USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','responsable_sede','administrador'))
);

-- Butacas: lectura pública, escritura solo empleados
CREATE POLICY "butacas_lectura" ON butacas FOR SELECT USING (true);
CREATE POLICY "butacas_staff"   ON butacas FOR ALL    USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);

-- Entradas: empleados gestionan, cliente ve las suyas
CREATE POLICY "entradas_staff"  ON entradas FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);

-- Espectadores: solo staff
CREATE POLICY "espectadores_staff" ON espectadores FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','responsable_sede','administrador'))
);

-- ══════════════════════════════════════════════════════════════
-- PASO 4: Seed de salas para San Miguel (3 salas)
-- ══════════════════════════════════════════════════════════════

INSERT INTO salas (id, sede_id, numero, aforo, tipo, filas, columnas, activa) VALUES
  ('44444444-4444-4444-4444-444444444001',
   '11111111-1111-1111-1111-111111111001',
   1, 96, '2D',
   ARRAY['A','B','C','D','E','F','G','H'], 12, true),

  ('44444444-4444-4444-4444-444444444002',
   '11111111-1111-1111-1111-111111111001',
   2, 126, '3D',
   ARRAY['A','B','C','D','E','F','G','H','I'], 14, true),

  ('44444444-4444-4444-4444-444444444003',
   '11111111-1111-1111-1111-111111111001',
   3, 140, 'IMAX',
   ARRAY['A','B','C','D','E','F','G','H','I','J'], 14, true)

ON CONFLICT (sede_id, numero) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- PASO 5: Función para generar butacas automáticamente
-- al crear una función, llama: SELECT generar_butacas('funcion-uuid');
-- ══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION generar_butacas(p_funcion_id UUID)
RETURNS INT AS $$
DECLARE
  v_sala        RECORD;
  v_funcion     RECORD;
  v_fila        TEXT;
  v_col         INT;
  v_total       INT := 0;
BEGIN
  -- Obtener la función y su sala
  SELECT f.*, s.filas, s.columnas, s.aforo
  INTO v_funcion
  FROM funciones f
  JOIN salas s ON s.id = f.sala_id
  WHERE f.id = p_funcion_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Función no encontrada: %', p_funcion_id;
  END IF;

  -- Generar una butaca por cada fila × columna
  FOREACH v_fila IN ARRAY v_funcion.filas LOOP
    FOR v_col IN 1..v_funcion.columnas LOOP
      INSERT INTO butacas (funcion_id, fila, numero, estado)
      VALUES (p_funcion_id, v_fila, v_col, 'disponible')
      ON CONFLICT (funcion_id, fila, numero) DO NOTHING;
      v_total := v_total + 1;
    END LOOP;
  END LOOP;

  -- Actualizar asientos disponibles en la función
  UPDATE funciones SET asientos_disponibles = v_total WHERE id = p_funcion_id;

  RETURN v_total;
END;
$$ LANGUAGE plpgsql;

-- ══════════════════════════════════════════════════════════════
-- VERIFICAR — ejecuta esto por separado para confirmar:
-- ══════════════════════════════════════════════════════════════
-- SELECT s.numero, s.aforo, s.tipo, count(f.id) as funciones_programadas
-- FROM salas s
-- LEFT JOIN funciones f ON f.sala_id = s.id
-- GROUP BY s.id, s.numero, s.aforo, s.tipo
-- ORDER BY s.numero;
