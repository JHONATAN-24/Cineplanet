-- ============================================================
-- RESET COMPLETO + SCHEMA v2 (20 tablas)
-- ⚠️  BORRA TODO LO ACTUAL Y RECREA DESDE CERO
-- Ejecutar en: Supabase → SQL Editor
-- ============================================================

-- ══════════════════════════════════════════════════════════════
-- PASO 1: BORRAR TODO LO EXISTENTE (orden inverso de dependencias)
-- ══════════════════════════════════════════════════════════════

DROP TABLE IF EXISTS verificaciones_formulario   CASCADE;
DROP TABLE IF EXISTS logs_auditoria_ticket        CASCADE;
DROP TABLE IF EXISTS historial_estados_ticket     CASCADE;
DROP TABLE IF EXISTS historial_estados_reclamo    CASCADE;
DROP TABLE IF EXISTS respuestas_reclamo           CASCADE;
DROP TABLE IF EXISTS conciliaciones               CASCADE;
DROP TABLE IF EXISTS encuestas_satisfaccion       CASCADE;
DROP TABLE IF EXISTS anulaciones                  CASCADE;
DROP TABLE IF EXISTS comprobantes                 CASCADE;
DROP TABLE IF EXISTS pagos                        CASCADE;
DROP TABLE IF EXISTS detalles_venta               CASCADE;
DROP TABLE IF EXISTS movimientos_caja             CASCADE;
DROP TABLE IF EXISTS ventas                       CASCADE;
DROP TABLE IF EXISTS turnos_caja                  CASCADE;
DROP TABLE IF EXISTS bloqueos_butacas             CASCADE;
DROP TABLE IF EXISTS compras_web                  CASCADE;
DROP TABLE IF EXISTS socios_lealtad               CASCADE;
DROP TABLE IF EXISTS promociones                  CASCADE;
DROP TABLE IF EXISTS tarifas                      CASCADE;
DROP TABLE IF EXISTS funciones                    CASCADE;
DROP TABLE IF EXISTS salas                        CASCADE;
DROP TABLE IF EXISTS peliculas_boleteria          CASCADE;
DROP TABLE IF EXISTS articulos_faq                CASCADE;
DROP TABLE IF EXISTS historial_ticket             CASCADE;
DROP TABLE IF EXISTS tickets                      CASCADE;
DROP TABLE IF EXISTS reclamos                     CASCADE;
DROP TABLE IF EXISTS motivos_reclamo              CASCADE;
DROP TABLE IF EXISTS trabajadores                 CASCADE;
DROP TABLE IF EXISTS usuarios                     CASCADE;
DROP TABLE IF EXISTS sedes                        CASCADE;
DROP TABLE IF EXISTS config_plazos                CASCADE;
DROP TABLE IF EXISTS contadores                   CASCADE;

-- Borrar tipos (si existen)
DROP TYPE IF EXISTS rol_usuario            CASCADE;
DROP TYPE IF EXISTS funcion_trabajador     CASCADE;
DROP TYPE IF EXISTS turno_trabajador       CASCADE;
DROP TYPE IF EXISTS estado_ticket          CASCADE;
DROP TYPE IF EXISTS estado_incidencia      CASCADE;
DROP TYPE IF EXISTS prioridad_ticket       CASCADE;
DROP TYPE IF EXISTS pasarela_pago          CASCADE;
DROP TYPE IF EXISTS tipo_producto          CASCADE;
DROP TYPE IF EXISTS resultado_conciliacion CASCADE;
DROP TYPE IF EXISTS tipo_reclamo           CASCADE;
DROP TYPE IF EXISTS bien_contratado        CASCADE;
DROP TYPE IF EXISTS estado_reclamo         CASCADE;
DROP TYPE IF EXISTS resultado_reclamo      CASCADE;
DROP TYPE IF EXISTS tipo_documento         CASCADE;
DROP TYPE IF EXISTS categoria_faq          CASCADE;
DROP TYPE IF EXISTS clasificacion_pelicula CASCADE;
DROP TYPE IF EXISTS formato_funcion        CASCADE;
DROP TYPE IF EXISTS idioma_funcion         CASCADE;
DROP TYPE IF EXISTS tipo_entrada           CASCADE;
DROP TYPE IF EXISTS tipo_promocion         CASCADE;
DROP TYPE IF EXISTS estado_compra_web      CASCADE;
DROP TYPE IF EXISTS estado_turno           CASCADE;
DROP TYPE IF EXISTS tipo_movimiento        CASCADE;
DROP TYPE IF EXISTS metodo_pago            CASCADE;
DROP TYPE IF EXISTS estado_venta           CASCADE;
DROP TYPE IF EXISTS tipo_tarjeta           CASCADE;
DROP TYPE IF EXISTS tipo_wallet            CASCADE;
DROP TYPE IF EXISTS tipo_comprobante       CASCADE;
DROP TYPE IF EXISTS motivo_anulacion       CASCADE;
DROP TYPE IF EXISTS tipo_anulacion         CASCADE;
DROP TYPE IF EXISTS estado_verificacion    CASCADE;

-- Borrar sequences
DROP SEQUENCE IF EXISTS seq_reclamos     CASCADE;
DROP SEQUENCE IF EXISTS seq_comprobantes CASCADE;

-- ══════════════════════════════════════════════════════════════
-- PASO 2: EXTENSIONES Y SEQUENCES
-- ══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SEQUENCE seq_reclamos     START 1;
CREATE SEQUENCE seq_comprobantes START 1;

-- ══════════════════════════════════════════════════════════════
-- PASO 3: ENUMS
-- ══════════════════════════════════════════════════════════════

CREATE TYPE rol_usuario            AS ENUM ('cliente','responsable_sede','administrador','empleado');
CREATE TYPE funcion_trabajador     AS ENUM ('Limpieza','Cajero/a','Portero/a','Dependiente de confitería','Colaborador multifuncional');
CREATE TYPE turno_trabajador       AS ENUM ('Mañana','Tarde','Noche','Rotativo');
CREATE TYPE estado_ticket          AS ENUM ('Registrado','En Validación','Conciliado','Reembolsado','Cerrado','Escalado');
CREATE TYPE prioridad_ticket       AS ENUM ('Baja','Media','Alta','Crítica');
CREATE TYPE pasarela_pago          AS ENUM ('Niubiz','Izipay');
CREATE TYPE tipo_producto          AS ENUM ('Entradas','Combos','Ambos');
CREATE TYPE resultado_conciliacion AS ENUM ('Conciliado','Reembolso','Revisión Manual','Pendiente');
CREATE TYPE tipo_reclamo           AS ENUM ('Reclamo','Queja');
CREATE TYPE bien_contratado        AS ENUM ('Producto','Servicio');
CREATE TYPE estado_reclamo         AS ENUM ('Registrado','En atención','Respondido','Cerrado');
CREATE TYPE resultado_reclamo      AS ENUM ('Resuelto','No resuelto','Pendiente');
CREATE TYPE tipo_documento         AS ENUM ('DNI','CE');
CREATE TYPE categoria_faq          AS ENUM ('Pagos','Entradas/QR','Reembolsos','Combos');
CREATE TYPE clasificacion_pelicula AS ENUM ('ATP','PG','+14','+18');
CREATE TYPE formato_funcion        AS ENUM ('2D','3D','IMAX');
CREATE TYPE idioma_funcion         AS ENUM ('Español','Subtitulada');
CREATE TYPE tipo_entrada           AS ENUM ('General','Niño','Adulto mayor');
CREATE TYPE tipo_promocion         AS ENUM ('porcentaje','monto_fijo','puntos');
CREATE TYPE estado_compra_web      AS ENUM ('Pendiente','Canjeada','Anulada');
CREATE TYPE estado_turno           AS ENUM ('abierto','cerrado');
CREATE TYPE tipo_movimiento        AS ENUM ('venta','devolucion','ingreso','retiro','apertura','cierre');
CREATE TYPE metodo_pago            AS ENUM ('efectivo','tarjeta','billetera');
CREATE TYPE estado_venta           AS ENUM ('activa','anulada','canje_web');
CREATE TYPE tipo_tarjeta           AS ENUM ('debito','credito');
CREATE TYPE tipo_wallet            AS ENUM ('Yape','Plin');
CREATE TYPE motivo_anulacion       AS ENUM ('inconveniente_tecnico','error_de_venta','funcion_cancelada','solicitud_cliente','otro');

-- ══════════════════════════════════════════════════════════════
-- PASO 4: LAS 20 TABLAS
-- ══════════════════════════════════════════════════════════════

-- ── 1. sedes ──────────────────────────────────────────────────
CREATE TABLE sedes (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre                TEXT NOT NULL,
  departamento          TEXT NOT NULL,
  ciudad                TEXT NOT NULL,
  direccion_referencial TEXT,
  correo_responsable    TEXT,
  activo                BOOLEAN DEFAULT true,
  fecha_creacion        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sedes_activo ON sedes(activo);

-- ── 2. usuarios ───────────────────────────────────────────────
CREATE TABLE usuarios (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre              TEXT NOT NULL,
  correo              TEXT UNIQUE NOT NULL,
  rol                 rol_usuario NOT NULL DEFAULT 'cliente',
  activo              BOOLEAN DEFAULT true,
  sede_id             UUID REFERENCES sedes(id) ON DELETE SET NULL,
  telefono            TEXT,
  avatar              TEXT,
  fecha_creacion      TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_usuarios_correo ON usuarios(correo);
CREATE INDEX idx_usuarios_rol    ON usuarios(rol);
CREATE INDEX idx_usuarios_sede   ON usuarios(sede_id);

-- ── 3. trabajadores ───────────────────────────────────────────
CREATE TABLE trabajadores (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id         UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  dni             CHAR(8) NOT NULL,
  funcion         funcion_trabajador NOT NULL,
  turno           turno_trabajador NOT NULL,
  activo          BOOLEAN DEFAULT true,
  fecha_creacion  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_trabajadores_sede ON trabajadores(sede_id);
CREATE INDEX idx_trabajadores_dni  ON trabajadores(dni);

-- ── 4. motivos_reclamo ────────────────────────────────────────
CREATE TABLE motivos_reclamo (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  descripcion TEXT NOT NULL UNIQUE
);

-- ── 5. articulos_faq ──────────────────────────────────────────
CREATE TABLE articulos_faq (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titulo         TEXT NOT NULL,
  contenido      TEXT NOT NULL,
  categoria      categoria_faq NOT NULL,
  tags           TEXT[] DEFAULT '{}',
  vistas         INT DEFAULT 0,
  util           INT DEFAULT 0,
  activo         BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_faq_categoria ON articulos_faq(categoria);
CREATE INDEX idx_faq_tags      ON articulos_faq USING GIN(tags);

-- ── 6. peliculas_boleteria ────────────────────────────────────
-- Estructura alineada con clase Pelicula del amigo:
--   codigo, titulo, descripcion, genero, clasificacion,
--   duracion, director, actores, idioma, subtitulos, estado
CREATE TABLE peliculas_boleteria (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo         TEXT UNIQUE NOT NULL,
  titulo         TEXT NOT NULL,
  descripcion    TEXT,
  genero         TEXT,
  clasificacion  clasificacion_pelicula NOT NULL,
  duracion       INT NOT NULL,
  director       TEXT,
  actores        TEXT[] DEFAULT '{}',
  formatos       formato_funcion[] NOT NULL,
  idioma         idioma_funcion NOT NULL,
  subtitulos     BOOLEAN DEFAULT false,
  estado         TEXT NOT NULL DEFAULT 'En cartelera'
                 CHECK (estado IN ('En cartelera','Próximamente','Retirada')),
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_peliculas_estado ON peliculas_boleteria(estado);
CREATE INDEX idx_peliculas_codigo ON peliculas_boleteria(codigo);

-- ── 7. salas ──────────────────────────────────────────────────
CREATE TABLE salas (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id               UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  nombre                TEXT NOT NULL,
  formatos              formato_funcion[] NOT NULL,
  filas                 TEXT[] NOT NULL,
  columnas              INT NOT NULL,
  pasillos              INT[] DEFAULT '{}',
  butacas_accesibilidad TEXT[] DEFAULT '{}',
  capacidad             INT NOT NULL,
  activa                BOOLEAN DEFAULT true
);
CREATE INDEX idx_salas_sede ON salas(sede_id);

-- ── 8. funciones ──────────────────────────────────────────────
CREATE TABLE funciones (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id          UUID NOT NULL REFERENCES sedes(id),
  sala_id          UUID NOT NULL REFERENCES salas(id),
  pelicula_id      UUID NOT NULL REFERENCES peliculas_boleteria(id),
  formato          formato_funcion NOT NULL,
  idioma           idioma_funcion NOT NULL,
  fecha_hora       TIMESTAMPTZ NOT NULL,
  butacas_ocupadas TEXT[] DEFAULT '{}',
  activa           BOOLEAN DEFAULT true,
  fecha_creacion   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_funciones_sede     ON funciones(sede_id);
CREATE INDEX idx_funciones_fecha    ON funciones(fecha_hora);
CREATE INDEX idx_funciones_pelicula ON funciones(pelicula_id);

-- ── 9. bloqueos_butacas ───────────────────────────────────────
CREATE TABLE bloqueos_butacas (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  funcion_id UUID NOT NULL REFERENCES funciones(id) ON DELETE CASCADE,
  butaca_id  TEXT NOT NULL,
  sesion_id  TEXT NOT NULL,
  expira     TIMESTAMPTZ NOT NULL,
  UNIQUE(funcion_id, butaca_id)
);
CREATE INDEX idx_bloqueos_funcion ON bloqueos_butacas(funcion_id);
CREATE INDEX idx_bloqueos_expira  ON bloqueos_butacas(expira);

-- ── 10. tarifas ───────────────────────────────────────────────
CREATE TABLE tarifas (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id      UUID NOT NULL REFERENCES sedes(id),
  tipo_entrada tipo_entrada NOT NULL,
  formato      formato_funcion NOT NULL,
  precio       NUMERIC(10,2) NOT NULL,
  activa       BOOLEAN DEFAULT true,
  UNIQUE(sede_id, tipo_entrada, formato)
);

-- ── 11. promociones ───────────────────────────────────────────
CREATE TABLE promociones (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo         TEXT UNIQUE NOT NULL,
  descripcion    TEXT NOT NULL,
  tipo           tipo_promocion NOT NULL,
  valor          NUMERIC(10,2) NOT NULL,
  vigencia_hasta TIMESTAMPTZ NOT NULL,
  usos_max       INT DEFAULT 999999,
  usos_actuales  INT DEFAULT 0,
  activa         BOOLEAN DEFAULT true,
  condiciones    TEXT
);

-- ── 12. compras_web ───────────────────────────────────────────
CREATE TABLE compras_web (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo           TEXT UNIQUE NOT NULL,
  sede_id          UUID NOT NULL REFERENCES sedes(id),
  funcion_id       UUID NOT NULL REFERENCES funciones(id),
  butacas          TEXT[] NOT NULL,
  nombre_comprador TEXT NOT NULL,
  dni_comprador    CHAR(8) NOT NULL,
  correo_comprador TEXT NOT NULL,
  monto_total      NUMERIC(10,2) NOT NULL,
  estado           estado_compra_web DEFAULT 'Pendiente',
  fecha_compra     TIMESTAMPTZ DEFAULT NOW(),
  fecha_canje      TIMESTAMPTZ,
  empleado_canje   UUID REFERENCES usuarios(id)
);
CREATE INDEX idx_compras_codigo ON compras_web(codigo);
CREATE INDEX idx_compras_estado ON compras_web(estado);

-- ── 13. tickets (incluye conciliación inline) ─────────────────
CREATE TABLE tickets (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  correlativo           TEXT UNIQUE NOT NULL,
  -- Cliente
  cliente_id            UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  cliente_nombre        TEXT NOT NULL,
  cliente_dni           CHAR(8) NOT NULL,
  cliente_correo        TEXT NOT NULL,
  cliente_telefono      TEXT,
  -- Transacción
  num_operacion         TEXT NOT NULL,
  pasarela              pasarela_pago NOT NULL,
  monto                 NUMERIC(10,2) NOT NULL,
  ultimos_4_digitos     CHAR(4) NOT NULL,
  fecha_transaccion     TIMESTAMPTZ NOT NULL,
  cine                  TEXT NOT NULL,
  pelicula              TEXT NOT NULL,
  fecha_funcion         TIMESTAMPTZ NOT NULL,
  tipo_producto         tipo_producto NOT NULL,
  descripcion           TEXT NOT NULL,
  -- Estado
  estado                estado_ticket DEFAULT 'Registrado',
  prioridad             prioridad_ticket DEFAULT 'Media',
  asignado_a            UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  asignado_nombre       TEXT,
  notas_internas        TEXT,
  escalado_a            TEXT,
  nivel_escalado        INT CHECK (nivel_escalado IN (1,2)),
  -- Tiempos y SLA
  fecha_creacion        TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion   TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre          TIMESTAMPTZ,
  sla_objetivo          INT DEFAULT 15,
  tiempo_resolucion     INT,
  sla_vencido           BOOLEAN DEFAULT false,
  -- Conciliación (antes tabla separada, ahora inline — relación 1:1)
  conciliacion_resultado   resultado_conciliacion DEFAULT 'Pendiente',
  conciliacion_codigo_qr   TEXT,
  conciliacion_mensaje     TEXT,
  conciliacion_intentos    INT DEFAULT 0,
  conciliacion_duracion_ms INT,
  conciliacion_fecha       TIMESTAMPTZ
);
CREATE INDEX idx_tickets_cliente        ON tickets(cliente_id);
CREATE INDEX idx_tickets_estado         ON tickets(estado);
CREATE INDEX idx_tickets_fecha_creacion ON tickets(fecha_creacion DESC);

-- ── 14. historial_ticket (fusiona historial + logs) ───────────
CREATE TABLE historial_ticket (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  usuario_id      UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_nombre  TEXT NOT NULL,
  -- accion: 'cambio_estado' | 'comentario' | 'asignacion' | 'conciliacion' | 'escalado'
  accion          TEXT NOT NULL,
  estado_anterior estado_ticket,
  estado_nuevo    estado_ticket,
  comentario      TEXT,
  fecha           TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_historial_ticket ON historial_ticket(ticket_id, fecha DESC);

-- ── 15. encuestas_satisfaccion ────────────────────────────────
CREATE TABLE encuestas_satisfaccion (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id    UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE UNIQUE,
  usuario_id   UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  calificacion INT CHECK (calificacion BETWEEN 1 AND 5),
  comentario   TEXT,
  fecha        TIMESTAMPTZ DEFAULT NOW()
);

-- ── 16. reclamos (incluye respuesta e historial) ──────────────
CREATE TABLE reclamos (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  correlativo             TEXT UNIQUE NOT NULL,
  tipo                    tipo_reclamo NOT NULL,
  bien_contratado         bien_contratado NOT NULL,
  monto_reclamado         NUMERIC(10,2),
  motivo_id               UUID NOT NULL REFERENCES motivos_reclamo(id),
  detalle                 TEXT NOT NULL,
  pedido_consumidor       TEXT NOT NULL,
  sede_id                 UUID NOT NULL REFERENCES sedes(id),
  es_compra_virtual       BOOLEAN DEFAULT false,
  -- Consumidor
  consumidor_nombre       TEXT NOT NULL,
  consumidor_tipo_doc     tipo_documento NOT NULL DEFAULT 'DNI',
  consumidor_num_doc      TEXT NOT NULL,
  consumidor_correo       TEXT NOT NULL,
  consumidor_telefono     TEXT NOT NULL,
  consumidor_direccion    TEXT,
  es_representante_menor  BOOLEAN DEFAULT false,
  consentimiento_datos    BOOLEAN DEFAULT true,
  -- Evidencia
  evidencia_url           TEXT,
  evidencia_nombre        TEXT,
  evidencia_tipo          TEXT,
  evidencia_tamano        INT,
  -- Estado
  estado                  estado_reclamo DEFAULT 'Registrado',
  resultado               resultado_reclamo DEFAULT 'Pendiente',
  fecha_registro          TIMESTAMPTZ DEFAULT NOW(),
  fecha_limite            TIMESTAMPTZ NOT NULL,
  ticket_id               UUID REFERENCES tickets(id) ON DELETE SET NULL,
  -- Respuesta formal inline (antes tabla respuestas_reclamo — relación 1:1)
  respuesta_texto         TEXT,
  respuesta_resultado     resultado_reclamo,
  respuesta_acciones      TEXT,
  respuesta_fecha         TIMESTAMPTZ,
  respuesta_usuario_id    UUID REFERENCES usuarios(id),
  respuesta_usuario_nombre TEXT,
  respondido_dentro_plazo BOOLEAN,
  -- Historial de estados como JSONB (antes tabla historial_estados_reclamo)
  -- [{"estado_anterior":"Registrado","estado_nuevo":"En atención","fecha":"...","usuario":"...","comentario":"..."}]
  historial               JSONB DEFAULT '[]'
);
CREATE INDEX idx_reclamos_sede           ON reclamos(sede_id);
CREATE INDEX idx_reclamos_estado         ON reclamos(estado);
CREATE INDEX idx_reclamos_fecha_registro ON reclamos(fecha_registro DESC);
CREATE INDEX idx_reclamos_historial      ON reclamos USING GIN(historial);

-- ── 17. turnos_caja ───────────────────────────────────────────
CREATE TABLE turnos_caja (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id              UUID NOT NULL REFERENCES sedes(id),
  empleado_id          UUID NOT NULL REFERENCES usuarios(id),
  empleado_nombre      TEXT NOT NULL,
  fondo_inicial        NUMERIC(10,2) NOT NULL,
  fecha_apertura       TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre         TIMESTAMPTZ,
  efectivo_contado     NUMERIC(10,2),
  efectivo_esperado    NUMERIC(10,2),
  diferencia           NUMERIC(10,2),
  observacion_apertura TEXT,
  observacion_cierre   TEXT,
  estado               estado_turno DEFAULT 'abierto'
);
CREATE INDEX idx_turnos_empleado ON turnos_caja(empleado_id);
CREATE INDEX idx_turnos_estado   ON turnos_caja(estado);

-- ── 18. ventas (incluye pagos y comprobante inline) ───────────
CREATE TABLE ventas (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id           UUID NOT NULL REFERENCES turnos_caja(id),
  sede_id            UUID NOT NULL REFERENCES sedes(id),
  empleado_id        UUID NOT NULL REFERENCES usuarios(id),
  funcion_id         UUID NOT NULL REFERENCES funciones(id),
  subtotal           NUMERIC(10,2) NOT NULL,
  descuento          NUMERIC(10,2) DEFAULT 0,
  total              NUMERIC(10,2) NOT NULL,
  promocion_aplicada TEXT,
  dni_cliente        CHAR(8),
  nombre_cliente     TEXT,
  correo_cliente     TEXT,
  estado             estado_venta DEFAULT 'activa',
  fecha              TIMESTAMPTZ DEFAULT NOW(),
  compra_web_id      UUID REFERENCES compras_web(id),
  -- Pagos inline (antes tabla "pagos" — máx 2-3 métodos por venta)
  -- [{"metodo":"efectivo","monto":25.00,"monto_recibido":30,"vuelto":5},...]
  pagos              JSONB NOT NULL DEFAULT '[]',
  -- Número de comprobante (antes tabla "comprobantes" — 1:1 con venta)
  numero_comprobante TEXT UNIQUE
);
CREATE INDEX idx_ventas_turno ON ventas(turno_id);
CREATE INDEX idx_ventas_fecha ON ventas(fecha DESC);
CREATE INDEX idx_ventas_pagos ON ventas USING GIN(pagos);

-- ── 19. detalles_venta ────────────────────────────────────────
-- Se mantiene separada: relación 1:N real (1 venta = N butacas)
CREATE TABLE detalles_venta (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id      UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  butaca_id     TEXT NOT NULL,
  tipo_entrada  tipo_entrada NOT NULL,
  precio        NUMERIC(10,2) NOT NULL,
  numero_boleto TEXT NOT NULL UNIQUE,
  codigo_qr     TEXT NOT NULL,
  canjeado      BOOLEAN DEFAULT false,
  fecha_canje   TIMESTAMPTZ
);
CREATE INDEX idx_detalles_venta ON detalles_venta(venta_id);

-- ── 20. movimientos_caja (absorbe anulaciones) ────────────────
-- Las anulaciones ya no tienen tabla propia: son movimientos tipo 'devolucion'
-- con columna motivo_anulacion para el detalle
CREATE TABLE movimientos_caja (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id         UUID NOT NULL REFERENCES turnos_caja(id) ON DELETE CASCADE,
  tipo             tipo_movimiento NOT NULL,
  monto            NUMERIC(10,2) NOT NULL,
  metodo_pago      metodo_pago,
  venta_id         UUID REFERENCES ventas(id),
  motivo           TEXT,
  motivo_anulacion motivo_anulacion,
  empleado_id      UUID NOT NULL REFERENCES usuarios(id),
  fecha            TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_movimientos_turno ON movimientos_caja(turno_id);

-- ── config (una sola fila de configuración) ───────────────────
CREATE TABLE config_plazos (
  id                         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dias_habiles_respuesta     INT DEFAULT 15,
  dias_habiles_alerta_previa INT DEFAULT 3,
  fecha_actualizacion        TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
-- PASO 5: TRIGGERS Y FUNCIONES
-- ══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION actualizar_fecha_actualizacion()
RETURNS TRIGGER AS $$
BEGIN
  NEW.fecha_actualizacion = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_usuarios_fecha
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION actualizar_fecha_actualizacion();

CREATE TRIGGER trigger_tickets_fecha
  BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION actualizar_fecha_actualizacion();

CREATE OR REPLACE FUNCTION generar_correlativo_reclamo()
RETURNS TEXT AS $$
DECLARE
  anio INT;
  seq  BIGINT;
BEGIN
  anio := EXTRACT(YEAR FROM NOW());
  seq  := NEXTVAL('seq_reclamos');
  RETURN 'LR-' || anio || '-' || LPAD(seq::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generar_correlativo_ticket()
RETURNS TEXT AS $$
DECLARE
  fecha_str TEXT;
  seq       INT;
BEGIN
  fecha_str := TO_CHAR(NOW(), 'YYYYMMDD');
  SELECT COUNT(*) + 1 INTO seq
  FROM tickets WHERE correlativo LIKE 'TKT-' || fecha_str || '%';
  RETURN 'TKT-' || fecha_str || '-' || LPAD(seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calcular_fecha_limite(fecha_base TIMESTAMPTZ)
RETURNS TIMESTAMPTZ AS $$
BEGIN
  RETURN fecha_base + INTERVAL '15 days' * 5 / 7;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enmascarar_dni(dni_param TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN LEFT(dni_param, 2) || '****' || RIGHT(dni_param, 2);
END;
$$ LANGUAGE plpgsql;

-- ══════════════════════════════════════════════════════════════
-- PASO 6: ROW LEVEL SECURITY
-- ══════════════════════════════════════════════════════════════

ALTER TABLE sedes                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios              ENABLE ROW LEVEL SECURITY;
ALTER TABLE trabajadores          ENABLE ROW LEVEL SECURITY;
ALTER TABLE motivos_reclamo       ENABLE ROW LEVEL SECURITY;
ALTER TABLE articulos_faq         ENABLE ROW LEVEL SECURITY;
ALTER TABLE peliculas_boleteria   ENABLE ROW LEVEL SECURITY;
ALTER TABLE salas                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE funciones             ENABLE ROW LEVEL SECURITY;
ALTER TABLE bloqueos_butacas      ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarifas               ENABLE ROW LEVEL SECURITY;
ALTER TABLE promociones           ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras_web           ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_ticket      ENABLE ROW LEVEL SECURITY;
ALTER TABLE encuestas_satisfaccion ENABLE ROW LEVEL SECURITY;
ALTER TABLE reclamos              ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnos_caja           ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas                ENABLE ROW LEVEL SECURITY;
ALTER TABLE detalles_venta        ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos_caja      ENABLE ROW LEVEL SECURITY;

-- Sedes: lectura pública, escritura solo admin
CREATE POLICY "sedes_lectura"     ON sedes FOR SELECT USING (true);
CREATE POLICY "sedes_admin"       ON sedes FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

-- Usuarios
CREATE POLICY "usuarios_propio"   ON usuarios FOR SELECT USING (auth.uid() = auth_user_id);
CREATE POLICY "usuarios_admin"    ON usuarios FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios u WHERE u.auth_user_id = auth.uid() AND u.rol = 'administrador')
);

-- Trabajadores
CREATE POLICY "trabajadores_responsable" ON trabajadores FOR SELECT USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'responsable_sede' AND sede_id = trabajadores.sede_id)
);
CREATE POLICY "trabajadores_admin" ON trabajadores FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

-- Tablas de solo lectura pública
CREATE POLICY "faq_publica"       ON articulos_faq         FOR SELECT USING (activo = true);
CREATE POLICY "motivos_publicos"  ON motivos_reclamo       FOR SELECT USING (true);
CREATE POLICY "peliculas_publicas" ON peliculas_boleteria  FOR SELECT USING (estado != 'Retirada');
CREATE POLICY "funciones_publicas" ON funciones            FOR SELECT USING (activa = true);
CREATE POLICY "tarifas_publicas"  ON tarifas               FOR SELECT USING (activa = true);
CREATE POLICY "promociones_publicas" ON promociones        FOR SELECT USING (activa = true);

-- Tickets
CREATE POLICY "tickets_cliente_lee"  ON tickets FOR SELECT USING (
  cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "tickets_cliente_crea" ON tickets FOR INSERT WITH CHECK (
  cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "tickets_staff"        ON tickets FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','responsable_sede','administrador'))
);

-- Reclamos
CREATE POLICY "reclamos_cliente_lee"  ON reclamos FOR SELECT USING (
  consumidor_correo = (SELECT correo FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "reclamos_cliente_crea" ON reclamos FOR INSERT WITH CHECK (true);
CREATE POLICY "reclamos_responsable"  ON reclamos FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'responsable_sede' AND sede_id = reclamos.sede_id)
);
CREATE POLICY "reclamos_admin"        ON reclamos FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

-- Boletería (solo empleados y admin)
CREATE POLICY "ventas_staff"       ON ventas           FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "caja_staff"         ON turnos_caja      FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "movimientos_staff"  ON movimientos_caja FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "compras_staff"      ON compras_web      FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);

-- ══════════════════════════════════════════════════════════════
-- PASO 7: DATOS BASE
-- ══════════════════════════════════════════════════════════════

INSERT INTO config_plazos (dias_habiles_respuesta, dias_habiles_alerta_previa)
VALUES (15, 3);

INSERT INTO motivos_reclamo (descripcion) VALUES
  ('Cobro sin entrega de entrada'),
  ('Cobro duplicado'),
  ('Demora en reembolso'),
  ('Mala atención al cliente'),
  ('Producto en mal estado'),
  ('Problema con la sala o proyección'),
  ('Publicidad engañosa'),
  ('Problema con la compra virtual'),
  ('Otros')
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- FIN — 20 tablas creadas (antes 31)
-- Siguiente paso: ejecutar seed_v2.sql para cargar los datos demo
-- ══════════════════════════════════════════════════════════════
