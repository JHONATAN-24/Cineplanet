-- ============================================================
-- SCHEMA v2 — Cineplanet ServiceDesk + Boletería
-- OPTIMIZADO: 31 tablas → 20 tablas
-- PostgreSQL 15 + Supabase
-- ============================================================
--
-- TABLAS FUSIONADAS / ELIMINADAS:
--
--  ANTES (31)                  AHORA (20)        RAZÓN
--  ─────────────────────────────────────────────────────────
--  historial_estados_ticket  ─┐
--  logs_auditoria_ticket     ─┴→ historial_ticket   mismos datos, unificados
--
--  historial_estados_reclamo ─┐
--  respuestas_reclamo        ─┴→ dentro de reclamos  col. respuesta_* inline
--
--  conciliaciones            ──→ columnas en tickets  solo 1 fila por ticket
--
--  pagos                     ──→ columnas en ventas   simplificado
--
--  comprobantes              ──→ columna en ventas    solo número de boleta
--
--  verificaciones_formulario ──→ ELIMINADA            solo para debug
--
--  contadores                ──→ REEMPLAZADA          usar SEQUENCE nativo
--
--  socios_lealtad            ──→ ELIMINADA (*)        no hay módulo activo aún
--
-- (*) socios_lealtad se puede reactivar cuando se implemente el módulo
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ══════════════════════════════════════════════════════════════
-- ENUMS
-- ══════════════════════════════════════════════════════════════

CREATE TYPE rol_usuario         AS ENUM ('cliente','responsable_sede','administrador','empleado');
CREATE TYPE funcion_trabajador  AS ENUM ('Limpieza','Cajero/a','Portero/a','Dependiente de confitería','Colaborador multifuncional');
CREATE TYPE turno_trabajador    AS ENUM ('Mañana','Tarde','Noche','Rotativo');

-- Tickets
CREATE TYPE estado_ticket       AS ENUM ('Registrado','En Validación','Conciliado','Reembolsado','Cerrado','Escalado');
CREATE TYPE prioridad_ticket    AS ENUM ('Baja','Media','Alta','Crítica');
CREATE TYPE pasarela_pago       AS ENUM ('Niubiz','Izipay');
CREATE TYPE tipo_producto       AS ENUM ('Entradas','Combos','Ambos');
CREATE TYPE resultado_conciliacion AS ENUM ('Conciliado','Reembolso','Revisión Manual','Pendiente');

-- Reclamos
CREATE TYPE tipo_reclamo        AS ENUM ('Reclamo','Queja');
CREATE TYPE bien_contratado     AS ENUM ('Producto','Servicio');
CREATE TYPE estado_reclamo      AS ENUM ('Registrado','En atención','Respondido','Cerrado');
CREATE TYPE resultado_reclamo   AS ENUM ('Resuelto','No resuelto','Pendiente');
CREATE TYPE tipo_documento      AS ENUM ('DNI','CE');

-- FAQ
CREATE TYPE categoria_faq       AS ENUM ('Pagos','Entradas/QR','Reembolsos','Combos');

-- Boletería
CREATE TYPE clasificacion_pelicula AS ENUM ('ATP','PG','+14','+18');
CREATE TYPE formato_funcion     AS ENUM ('2D','3D','IMAX');
CREATE TYPE idioma_funcion      AS ENUM ('Español','Subtitulada');
CREATE TYPE tipo_entrada        AS ENUM ('General','Niño','Adulto mayor');
CREATE TYPE tipo_promocion      AS ENUM ('porcentaje','monto_fijo','puntos');
CREATE TYPE estado_compra_web   AS ENUM ('Pendiente','Canjeada','Anulada');
CREATE TYPE estado_turno        AS ENUM ('abierto','cerrado');
CREATE TYPE tipo_movimiento     AS ENUM ('venta','devolucion','ingreso','retiro','apertura','cierre');
CREATE TYPE metodo_pago         AS ENUM ('efectivo','tarjeta','billetera');
CREATE TYPE estado_venta        AS ENUM ('activa','anulada','canje_web');
CREATE TYPE tipo_tarjeta        AS ENUM ('debito','credito');
CREATE TYPE tipo_wallet         AS ENUM ('Yape','Plin');
CREATE TYPE motivo_anulacion    AS ENUM ('inconveniente_tecnico','error_de_venta','funcion_cancelada','solicitud_cliente','otro');

-- ══════════════════════════════════════════════════════════════
-- SEQUENCES para correlativos (reemplaza tabla "contadores")
-- ══════════════════════════════════════════════════════════════

CREATE SEQUENCE IF NOT EXISTS seq_reclamos     START 1;
CREATE SEQUENCE IF NOT EXISTS seq_comprobantes START 1;

-- ══════════════════════════════════════════════════════════════
-- TABLA 1: sedes
-- ══════════════════════════════════════════════════════════════

CREATE TABLE sedes (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre               TEXT NOT NULL,
  departamento         TEXT NOT NULL,
  ciudad               TEXT NOT NULL,
  direccion_referencial TEXT,
  correo_responsable   TEXT,
  activo               BOOLEAN DEFAULT true,
  fecha_creacion       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sedes_activo ON sedes(activo);

-- ══════════════════════════════════════════════════════════════
-- TABLA 2: usuarios
-- ══════════════════════════════════════════════════════════════

CREATE TABLE usuarios (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre            TEXT NOT NULL,
  correo            TEXT UNIQUE NOT NULL,
  rol               rol_usuario NOT NULL DEFAULT 'cliente',
  activo            BOOLEAN DEFAULT true,
  sede_id           UUID REFERENCES sedes(id) ON DELETE SET NULL,
  telefono          TEXT,
  avatar            TEXT,
  fecha_creacion    TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_usuarios_correo ON usuarios(correo);
CREATE INDEX idx_usuarios_rol    ON usuarios(rol);
CREATE INDEX idx_usuarios_sede   ON usuarios(sede_id);

-- ══════════════════════════════════════════════════════════════
-- TABLA 3: trabajadores
-- ══════════════════════════════════════════════════════════════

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

-- ══════════════════════════════════════════════════════════════
-- TABLA 4: motivos_reclamo
-- ══════════════════════════════════════════════════════════════

CREATE TABLE motivos_reclamo (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  descripcion TEXT NOT NULL UNIQUE
);

-- ══════════════════════════════════════════════════════════════
-- TABLA 5: articulos_faq
-- ══════════════════════════════════════════════════════════════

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

-- ══════════════════════════════════════════════════════════════
-- TABLA 6: peliculas_boleteria
-- Estructura alineada con clase Pelicula (amigo):
--   codigo, titulo, descripcion, genero, clasificacion,
--   duracion, director, actores, idioma, subtitulos, estado
-- ══════════════════════════════════════════════════════════════

CREATE TABLE peliculas_boleteria (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo         TEXT UNIQUE NOT NULL,
  titulo         TEXT NOT NULL,
  descripcion    TEXT,
  genero         TEXT,
  clasificacion  clasificacion_pelicula NOT NULL,
  duracion       INT NOT NULL,               -- minutos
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

-- ══════════════════════════════════════════════════════════════
-- TABLA 7: salas
-- ══════════════════════════════════════════════════════════════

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

-- ══════════════════════════════════════════════════════════════
-- TABLA 8: funciones
-- ══════════════════════════════════════════════════════════════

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

-- ══════════════════════════════════════════════════════════════
-- TABLA 9: bloqueos_butacas
-- ══════════════════════════════════════════════════════════════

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

-- ══════════════════════════════════════════════════════════════
-- TABLA 10: tarifas
-- ══════════════════════════════════════════════════════════════

CREATE TABLE tarifas (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id      UUID NOT NULL REFERENCES sedes(id),
  tipo_entrada tipo_entrada NOT NULL,
  formato      formato_funcion NOT NULL,
  precio       NUMERIC(10,2) NOT NULL,
  activa       BOOLEAN DEFAULT true,
  UNIQUE(sede_id, tipo_entrada, formato)
);

-- ══════════════════════════════════════════════════════════════
-- TABLA 11: promociones
-- ══════════════════════════════════════════════════════════════

CREATE TABLE promociones (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo        TEXT UNIQUE NOT NULL,
  descripcion   TEXT NOT NULL,
  tipo          tipo_promocion NOT NULL,
  valor         NUMERIC(10,2) NOT NULL,
  vigencia_hasta TIMESTAMPTZ NOT NULL,
  usos_max      INT DEFAULT 999999,
  usos_actuales INT DEFAULT 0,
  activa        BOOLEAN DEFAULT true,
  condiciones   TEXT
);

-- ══════════════════════════════════════════════════════════════
-- TABLA 12: compras_web
-- ══════════════════════════════════════════════════════════════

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
CREATE INDEX idx_compras_web_codigo ON compras_web(codigo);
CREATE INDEX idx_compras_web_estado ON compras_web(estado);

-- ══════════════════════════════════════════════════════════════
-- TABLA 13: tickets
-- FUSIONA: tickets + conciliaciones
-- La conciliación siempre es 1:1 con el ticket → columnas inline
-- ══════════════════════════════════════════════════════════════

CREATE TABLE tickets (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  correlativo          TEXT UNIQUE NOT NULL,

  -- Cliente
  cliente_id           UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  cliente_nombre       TEXT NOT NULL,
  cliente_dni          CHAR(8) NOT NULL,
  cliente_correo       TEXT NOT NULL,
  cliente_telefono     TEXT,

  -- Transacción
  num_operacion        TEXT NOT NULL,
  pasarela             pasarela_pago NOT NULL,
  monto                NUMERIC(10,2) NOT NULL,
  ultimos_4_digitos    CHAR(4) NOT NULL,
  fecha_transaccion    TIMESTAMPTZ NOT NULL,
  cine                 TEXT NOT NULL,
  pelicula             TEXT NOT NULL,
  fecha_funcion        TIMESTAMPTZ NOT NULL,
  tipo_producto        tipo_producto NOT NULL,
  descripcion          TEXT NOT NULL,

  -- Estado del ticket
  estado               estado_ticket DEFAULT 'Registrado',
  prioridad            prioridad_ticket DEFAULT 'Media',
  asignado_a           UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  asignado_nombre      TEXT,
  notas_internas       TEXT,
  escalado_a           TEXT,
  nivel_escalado       INT CHECK (nivel_escalado IN (1,2)),

  -- Tiempos
  fecha_creacion       TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion  TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre         TIMESTAMPTZ,
  sla_objetivo         INT DEFAULT 15,
  tiempo_resolucion    INT,
  sla_vencido          BOOLEAN DEFAULT false,

  -- Conciliación (antes tabla separada, ahora inline)
  conciliacion_resultado  resultado_conciliacion DEFAULT 'Pendiente',
  conciliacion_codigo_qr  TEXT,
  conciliacion_mensaje    TEXT,
  conciliacion_intentos   INT DEFAULT 0,
  conciliacion_duracion_ms INT,
  conciliacion_fecha      TIMESTAMPTZ
);
CREATE INDEX idx_tickets_cliente       ON tickets(cliente_id);
CREATE INDEX idx_tickets_estado        ON tickets(estado);
CREATE INDEX idx_tickets_fecha_creacion ON tickets(fecha_creacion DESC);

-- ══════════════════════════════════════════════════════════════
-- TABLA 14: historial_ticket
-- FUSIONA: historial_estados_ticket + logs_auditoria_ticket
-- Ambas tablas registran cambios en el ticket → una sola
-- ══════════════════════════════════════════════════════════════

CREATE TABLE historial_ticket (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  usuario_id      UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_nombre  TEXT NOT NULL,
  accion          TEXT NOT NULL,              -- 'cambio_estado', 'comentario', 'asignacion', etc.
  estado_anterior estado_ticket,
  estado_nuevo    estado_ticket,
  comentario      TEXT,
  fecha           TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_historial_ticket ON historial_ticket(ticket_id, fecha DESC);

-- ══════════════════════════════════════════════════════════════
-- TABLA 15: encuestas_satisfaccion
-- ══════════════════════════════════════════════════════════════

CREATE TABLE encuestas_satisfaccion (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id  UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE UNIQUE,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  calificacion INT CHECK (calificacion BETWEEN 1 AND 5),
  comentario TEXT,
  fecha      TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
-- TABLA 16: reclamos
-- FUSIONA: reclamos + respuestas_reclamo + historial_estados_reclamo
-- La respuesta es 1:1 → columnas inline
-- El historial va en JSONB para no crear otra tabla
-- ══════════════════════════════════════════════════════════════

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

  -- Respuesta formal (antes tabla separada respuestas_reclamo)
  respuesta_texto         TEXT,
  respuesta_resultado     resultado_reclamo,
  respuesta_acciones      TEXT,
  respuesta_fecha         TIMESTAMPTZ,
  respuesta_usuario_id    UUID REFERENCES usuarios(id),
  respuesta_usuario_nombre TEXT,
  respondido_dentro_plazo BOOLEAN,

  -- Historial de estados como JSONB
  -- Formato: [{"estado_anterior":"X","estado_nuevo":"Y","fecha":"...","usuario":"...","comentario":"..."}]
  historial               JSONB DEFAULT '[]'
);
CREATE INDEX idx_reclamos_sede          ON reclamos(sede_id);
CREATE INDEX idx_reclamos_estado        ON reclamos(estado);
CREATE INDEX idx_reclamos_fecha_registro ON reclamos(fecha_registro DESC);
CREATE INDEX idx_reclamos_historial     ON reclamos USING GIN(historial);

-- ══════════════════════════════════════════════════════════════
-- TABLA 17: turnos_caja
-- ══════════════════════════════════════════════════════════════

CREATE TABLE turnos_caja (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id               UUID NOT NULL REFERENCES sedes(id),
  empleado_id           UUID NOT NULL REFERENCES usuarios(id),
  empleado_nombre       TEXT NOT NULL,
  fondo_inicial         NUMERIC(10,2) NOT NULL,
  fecha_apertura        TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre          TIMESTAMPTZ,
  efectivo_contado      NUMERIC(10,2),
  efectivo_esperado     NUMERIC(10,2),
  diferencia            NUMERIC(10,2),
  observacion_apertura  TEXT,
  observacion_cierre    TEXT,
  estado                estado_turno DEFAULT 'abierto'
);
CREATE INDEX idx_turnos_empleado ON turnos_caja(empleado_id);
CREATE INDEX idx_turnos_estado   ON turnos_caja(estado);

-- ══════════════════════════════════════════════════════════════
-- TABLA 18: ventas
-- FUSIONA: ventas + pagos + comprobantes
-- Los pagos son pocos (1-2 por venta) → JSONB
-- El comprobante es solo número correlativo → columna inline
-- ══════════════════════════════════════════════════════════════

CREATE TABLE ventas (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id            UUID NOT NULL REFERENCES turnos_caja(id),
  sede_id             UUID NOT NULL REFERENCES sedes(id),
  empleado_id         UUID NOT NULL REFERENCES usuarios(id),
  funcion_id          UUID NOT NULL REFERENCES funciones(id),
  subtotal            NUMERIC(10,2) NOT NULL,
  descuento           NUMERIC(10,2) DEFAULT 0,
  total               NUMERIC(10,2) NOT NULL,
  promocion_aplicada  TEXT,
  dni_cliente         CHAR(8),
  nombre_cliente      TEXT,
  correo_cliente      TEXT,
  estado              estado_venta DEFAULT 'activa',
  fecha               TIMESTAMPTZ DEFAULT NOW(),
  compra_web_id       UUID REFERENCES compras_web(id),

  -- Pagos inline (antes tabla "pagos" separada)
  -- Formato: [{"metodo":"efectivo","monto":25,"monto_recibido":30,"vuelto":5},...]
  pagos               JSONB NOT NULL DEFAULT '[]',

  -- Comprobante inline (antes tabla "comprobantes" separada)
  numero_comprobante  TEXT UNIQUE       -- ej: B001-00000234
);
CREATE INDEX idx_ventas_turno ON ventas(turno_id);
CREATE INDEX idx_ventas_fecha ON ventas(fecha DESC);
CREATE INDEX idx_ventas_pagos ON ventas USING GIN(pagos);

-- ══════════════════════════════════════════════════════════════
-- TABLA 19: detalles_venta
-- Se mantiene separada (relación 1:N real, múltiples butacas por venta)
-- ══════════════════════════════════════════════════════════════

CREATE TABLE detalles_venta (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id       UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  butaca_id      TEXT NOT NULL,
  tipo_entrada   tipo_entrada NOT NULL,
  precio         NUMERIC(10,2) NOT NULL,
  numero_boleto  TEXT NOT NULL UNIQUE,
  codigo_qr      TEXT NOT NULL,
  canjeado       BOOLEAN DEFAULT false,
  fecha_canje    TIMESTAMPTZ
);
CREATE INDEX idx_detalles_venta ON detalles_venta(venta_id);

-- ══════════════════════════════════════════════════════════════
-- TABLA 20: movimientos_caja
-- Se mantiene separada (muchos por turno, necesario para auditoría)
-- anulaciones se absorbe como movimiento tipo 'devolucion'
-- ══════════════════════════════════════════════════════════════

CREATE TABLE movimientos_caja (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id    UUID NOT NULL REFERENCES turnos_caja(id) ON DELETE CASCADE,
  tipo        tipo_movimiento NOT NULL,
  monto       NUMERIC(10,2) NOT NULL,
  metodo_pago metodo_pago,
  venta_id    UUID REFERENCES ventas(id),
  motivo      TEXT,
  -- Info de anulación (antes tabla separada "anulaciones")
  motivo_anulacion motivo_anulacion,
  empleado_id UUID NOT NULL REFERENCES usuarios(id),
  fecha       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_movimientos_turno ON movimientos_caja(turno_id);

-- ══════════════════════════════════════════════════════════════
-- CONFIG (simplificada a 1 tabla)
-- ══════════════════════════════════════════════════════════════

CREATE TABLE config_plazos (
  id                         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dias_habiles_respuesta     INT DEFAULT 15,
  dias_habiles_alerta_previa INT DEFAULT 3,
  fecha_actualizacion        TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
-- TRIGGERS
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

-- ══════════════════════════════════════════════════════════════
-- FUNCTIONS
-- ══════════════════════════════════════════════════════════════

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
  SELECT COUNT(*) + 1 INTO seq FROM tickets
  WHERE correlativo LIKE 'TKT-' || fecha_str || '%';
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
-- ROW LEVEL SECURITY
-- ══════════════════════════════════════════════════════════════

ALTER TABLE usuarios              ENABLE ROW LEVEL SECURITY;
ALTER TABLE sedes                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE trabajadores          ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_ticket      ENABLE ROW LEVEL SECURITY;
ALTER TABLE encuestas_satisfaccion ENABLE ROW LEVEL SECURITY;
ALTER TABLE reclamos              ENABLE ROW LEVEL SECURITY;
ALTER TABLE motivos_reclamo       ENABLE ROW LEVEL SECURITY;
ALTER TABLE articulos_faq         ENABLE ROW LEVEL SECURITY;
ALTER TABLE peliculas_boleteria   ENABLE ROW LEVEL SECURITY;
ALTER TABLE salas                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE funciones             ENABLE ROW LEVEL SECURITY;
ALTER TABLE bloqueos_butacas      ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarifas               ENABLE ROW LEVEL SECURITY;
ALTER TABLE promociones           ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras_web           ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnos_caja           ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas                ENABLE ROW LEVEL SECURITY;
ALTER TABLE detalles_venta        ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos_caja      ENABLE ROW LEVEL SECURITY;

-- Políticas ────────────────────────────────────────────────────

CREATE POLICY "Todos leen sedes"          ON sedes FOR SELECT USING (true);
CREATE POLICY "Admin modifica sedes"      ON sedes FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

CREATE POLICY "Usuarios ven su perfil"    ON usuarios FOR SELECT USING (auth.uid() = auth_user_id);
CREATE POLICY "Admin gestiona usuarios"   ON usuarios FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios u2 WHERE u2.auth_user_id = auth.uid() AND u2.rol = 'administrador')
);

CREATE POLICY "Responsable ve trabajadores de su sede" ON trabajadores FOR SELECT USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'responsable_sede' AND sede_id = trabajadores.sede_id)
);
CREATE POLICY "Admin ve todos los trabajadores" ON trabajadores FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

CREATE POLICY "Cliente ve sus tickets"    ON tickets FOR SELECT USING (
  cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "Cliente crea tickets"      ON tickets FOR INSERT WITH CHECK (
  cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "Staff gestiona tickets"    ON tickets FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','responsable_sede','administrador'))
);

CREATE POLICY "Cliente ve sus reclamos"   ON reclamos FOR SELECT USING (
  consumidor_correo = (SELECT correo FROM usuarios WHERE auth_user_id = auth.uid())
);
CREATE POLICY "Cliente crea reclamos"     ON reclamos FOR INSERT WITH CHECK (true);
CREATE POLICY "Responsable ve reclamos de su sede" ON reclamos FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'responsable_sede' AND sede_id = reclamos.sede_id)
);
CREATE POLICY "Admin ve todos los reclamos" ON reclamos FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

CREATE POLICY "Todos leen FAQ"            ON articulos_faq FOR SELECT USING (activo = true);
CREATE POLICY "Todos leen motivos"        ON motivos_reclamo FOR SELECT USING (true);
CREATE POLICY "Todos leen peliculas"      ON peliculas_boleteria FOR SELECT USING (estado != 'Retirada');
CREATE POLICY "Todos leen funciones"      ON funciones FOR SELECT USING (activa = true);
CREATE POLICY "Todos leen tarifas"        ON tarifas FOR SELECT USING (activa = true);
CREATE POLICY "Todos leen promociones"    ON promociones FOR SELECT USING (activa = true);

CREATE POLICY "Empleados gestionan ventas"      ON ventas FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "Empleados gestionan caja"        ON turnos_caja FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "Empleados gestionan movimientos" ON movimientos_caja FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);
CREATE POLICY "Empleados gestionan compras web" ON compras_web FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol IN ('empleado','administrador'))
);

-- ══════════════════════════════════════════════════════════════
-- DATOS INICIALES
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
-- FIN DEL SCHEMA v2
-- 20 tablas (antes 31) — reducción de 35%
-- ══════════════════════════════════════════════════════════════
