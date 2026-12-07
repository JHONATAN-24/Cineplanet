-- ============================================================
-- SCHEMA COMPLETO — Cineplanet ServiceDesk + Boletería
-- PostgreSQL 15 + Supabase
-- ============================================================
-- ORDEN CORRECTO: las tablas se crean antes de ser referenciadas

-- ══════════════════════════════════════════════════════════════
-- PARTE 1: EXTENSIONES Y TIPOS ENUM
-- ══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Roles
CREATE TYPE rol_usuario AS ENUM ('cliente', 'responsable_sede', 'administrador', 'empleado');

-- Trabajadores
CREATE TYPE funcion_trabajador AS ENUM (
  'Limpieza',
  'Cajero/a',
  'Portero/a',
  'Dependiente de confitería',
  'Colaborador multifuncional'
);
CREATE TYPE turno_trabajador AS ENUM ('Mañana', 'Tarde', 'Noche', 'Rotativo');

-- Tickets
CREATE TYPE estado_incidencia AS ENUM (
  'Registrado', 'En Validación', 'Conciliado', 'Reembolsado', 'Cerrado', 'Escalado'
);
CREATE TYPE prioridad_ticket AS ENUM ('Baja', 'Media', 'Alta', 'Crítica');
CREATE TYPE pasarela_pago AS ENUM ('Niubiz', 'Izipay');
CREATE TYPE tipo_producto AS ENUM ('Entradas', 'Combos', 'Ambos');
CREATE TYPE resultado_conciliacion AS ENUM ('Conciliado', 'Reembolso', 'Revisión Manual', 'Pendiente');

-- Reclamos
CREATE TYPE tipo_reclamo AS ENUM ('Reclamo', 'Queja');
CREATE TYPE bien_contratado AS ENUM ('Producto', 'Servicio');
CREATE TYPE estado_reclamo AS ENUM ('Registrado', 'En atención', 'Respondido', 'Cerrado');
CREATE TYPE resultado_reclamo AS ENUM ('Resuelto', 'No resuelto', 'Pendiente');
CREATE TYPE tipo_documento AS ENUM ('DNI', 'CE');

-- FAQ
CREATE TYPE categoria_faq AS ENUM ('Pagos', 'Entradas/QR', 'Reembolsos', 'Combos');

-- Boletería
CREATE TYPE clasificacion_pelicula AS ENUM ('ATP', 'PG', '+14', '+18');
CREATE TYPE formato_funcion AS ENUM ('2D', '3D', 'IMAX');
CREATE TYPE idioma_funcion AS ENUM ('Español', 'Subtitulada');
CREATE TYPE tipo_entrada AS ENUM ('General', 'Niño', 'Adulto mayor');
CREATE TYPE tipo_promocion AS ENUM ('porcentaje', 'monto_fijo', 'puntos');
CREATE TYPE estado_compra_web AS ENUM ('Pendiente', 'Canjeada', 'Anulada');
CREATE TYPE estado_turno AS ENUM ('abierto', 'cerrado');
CREATE TYPE tipo_movimiento AS ENUM ('venta', 'devolucion', 'ingreso', 'retiro', 'apertura', 'cierre');
CREATE TYPE metodo_pago AS ENUM ('efectivo', 'tarjeta', 'billetera');
CREATE TYPE estado_venta AS ENUM ('activa', 'anulada', 'canje_web');
CREATE TYPE tipo_tarjeta AS ENUM ('debito', 'credito');
CREATE TYPE tipo_wallet AS ENUM ('Yape', 'Plin');
CREATE TYPE tipo_comprobante AS ENUM ('boleta', 'nota_anulacion');
CREATE TYPE motivo_anulacion AS ENUM (
  'inconveniente_tecnico', 'error_de_venta', 'funcion_cancelada', 'solicitud_cliente', 'otro'
);
CREATE TYPE tipo_anulacion AS ENUM ('anulacion', 'cambio');

-- Configuración
CREATE TYPE estado_verificacion AS ENUM ('ok', 'error', 'pendiente');

-- ══════════════════════════════════════════════════════════════
-- PARTE 2: TABLAS BASE (sin dependencias externas)
-- ══════════════════════════════════════════════════════════════

-- SEDES (va primero, usuarios la referencia)
CREATE TABLE sedes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL,
  departamento TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  direccion_referencial TEXT,
  correo_responsable TEXT,
  activo BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sedes_activo ON sedes(activo);

-- USUARIOS (referencia sedes)
CREATE TABLE usuarios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  rol rol_usuario NOT NULL DEFAULT 'cliente',
  activo BOOLEAN DEFAULT true,
  sede_id UUID REFERENCES sedes(id) ON DELETE SET NULL,
  telefono TEXT,
  avatar TEXT,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_usuarios_correo ON usuarios(correo);
CREATE INDEX idx_usuarios_rol ON usuarios(rol);
CREATE INDEX idx_usuarios_sede ON usuarios(sede_id);

-- TRABAJADORES (referencia sedes)
CREATE TABLE trabajadores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  dni CHAR(8) NOT NULL,
  funcion funcion_trabajador NOT NULL,
  turno turno_trabajador NOT NULL,
  activo BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_trabajadores_sede ON trabajadores(sede_id);
CREATE INDEX idx_trabajadores_dni ON trabajadores(dni);

-- MOTIVOS DE RECLAMO (tabla simple, sin dependencias)
CREATE TABLE motivos_reclamo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  descripcion TEXT NOT NULL UNIQUE
);

-- FAQ (sin dependencias)
CREATE TABLE articulos_faq (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titulo TEXT NOT NULL,
  contenido TEXT NOT NULL,
  categoria categoria_faq NOT NULL,
  tags TEXT[] DEFAULT '{}',
  vistas INT DEFAULT 0,
  util INT DEFAULT 0,
  activo BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_faq_categoria ON articulos_faq(categoria);
CREATE INDEX idx_faq_tags ON articulos_faq USING GIN(tags);

-- PELÍCULAS (sin dependencias)
-- Estructura alineada con clase Pelicula:
--   codigo, titulo, descripcion, genero, clasificacion,
--   duracion, director, actores, idioma, subtitulos, estado
CREATE TABLE peliculas_boleteria (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo        TEXT UNIQUE NOT NULL,          -- ej: CP-001
  titulo        TEXT NOT NULL,
  descripcion   TEXT,                          -- antes: sinopsis
  genero        TEXT,
  clasificacion clasificacion_pelicula NOT NULL,
  duracion      INT NOT NULL,                  -- en minutos (antes: duracion_min)
  director      TEXT,
  actores       TEXT[] DEFAULT '{}',           -- List<String> actores
  formatos      formato_funcion[] NOT NULL,
  idioma        idioma_funcion NOT NULL,
  subtitulos    BOOLEAN DEFAULT false,
  estado        TEXT NOT NULL DEFAULT 'En cartelera'
                CHECK (estado IN ('En cartelera', 'Próximamente', 'Retirada')),
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_peliculas_estado  ON peliculas_boleteria(estado);
CREATE INDEX idx_peliculas_codigo  ON peliculas_boleteria(codigo);

-- SALAS (referencia sedes)
CREATE TABLE salas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  formatos formato_funcion[] NOT NULL,
  filas TEXT[] NOT NULL,
  columnas INT NOT NULL,
  pasillos INT[] DEFAULT '{}',
  butacas_accesibilidad TEXT[] DEFAULT '{}',
  capacidad INT NOT NULL,
  activa BOOLEAN DEFAULT true
);
CREATE INDEX idx_salas_sede ON salas(sede_id);

-- FUNCIONES (referencia sedes, salas, peliculas)
CREATE TABLE funciones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id UUID NOT NULL REFERENCES sedes(id),
  sala_id UUID NOT NULL REFERENCES salas(id),
  pelicula_id UUID NOT NULL REFERENCES peliculas_boleteria(id),
  formato formato_funcion NOT NULL,
  idioma idioma_funcion NOT NULL,
  fecha_hora TIMESTAMPTZ NOT NULL,
  butacas_ocupadas TEXT[] DEFAULT '{}',
  activa BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_funciones_sede ON funciones(sede_id);
CREATE INDEX idx_funciones_fecha ON funciones(fecha_hora);
CREATE INDEX idx_funciones_pelicula ON funciones(pelicula_id);

-- BLOQUEOS TEMPORALES (referencia funciones)
CREATE TABLE bloqueos_butacas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  funcion_id UUID NOT NULL REFERENCES funciones(id) ON DELETE CASCADE,
  butaca_id TEXT NOT NULL,
  sesion_id TEXT NOT NULL,
  expira TIMESTAMPTZ NOT NULL,
  UNIQUE(funcion_id, butaca_id)
);
CREATE INDEX idx_bloqueos_funcion ON bloqueos_butacas(funcion_id);
CREATE INDEX idx_bloqueos_expira ON bloqueos_butacas(expira);

-- TARIFAS (referencia sedes)
CREATE TABLE tarifas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id UUID NOT NULL REFERENCES sedes(id),
  tipo_entrada tipo_entrada NOT NULL,
  formato formato_funcion NOT NULL,
  precio NUMERIC(10,2) NOT NULL,
  activa BOOLEAN DEFAULT true,
  UNIQUE(sede_id, tipo_entrada, formato)
);

-- PROMOCIONES (sin dependencias)
CREATE TABLE promociones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo TEXT UNIQUE NOT NULL,
  descripcion TEXT NOT NULL,
  tipo tipo_promocion NOT NULL,
  valor NUMERIC(10,2) NOT NULL,
  vigencia_hasta TIMESTAMPTZ NOT NULL,
  usos_max INT DEFAULT 999999,
  usos_actuales INT DEFAULT 0,
  activa BOOLEAN DEFAULT true,
  condiciones TEXT
);

-- SOCIOS LEALTAD (sin dependencias)
CREATE TABLE socios_lealtad (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dni CHAR(8) UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  puntos_disponibles INT DEFAULT 0,
  valor_punto NUMERIC(10,2) DEFAULT 0.10,
  activo BOOLEAN DEFAULT true
);

-- COMPRAS WEB (referencia sedes, funciones, usuarios)
CREATE TABLE compras_web (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo TEXT UNIQUE NOT NULL,
  sede_id UUID NOT NULL REFERENCES sedes(id),
  funcion_id UUID NOT NULL REFERENCES funciones(id),
  butacas TEXT[] NOT NULL,
  nombre_comprador TEXT NOT NULL,
  dni_comprador CHAR(8) NOT NULL,
  correo_comprador TEXT NOT NULL,
  monto_total NUMERIC(10,2) NOT NULL,
  estado estado_compra_web DEFAULT 'Pendiente',
  fecha_compra TIMESTAMPTZ DEFAULT NOW(),
  fecha_canje TIMESTAMPTZ,
  empleado_canje UUID REFERENCES usuarios(id)
);
CREATE INDEX idx_compras_web_codigo ON compras_web(codigo);
CREATE INDEX idx_compras_web_estado ON compras_web(estado);

-- ══════════════════════════════════════════════════════════════
-- PARTE 3: TICKETS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  correlativo TEXT UNIQUE NOT NULL,
  cliente_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  cliente_nombre TEXT NOT NULL,
  cliente_dni CHAR(8) NOT NULL,
  cliente_correo TEXT NOT NULL,
  cliente_telefono TEXT,
  transaccion_id TEXT NOT NULL,
  num_operacion TEXT NOT NULL,
  pasarela pasarela_pago NOT NULL,
  monto NUMERIC(10,2) NOT NULL,
  ultimos_4_digitos CHAR(4) NOT NULL,
  fecha_transaccion TIMESTAMPTZ NOT NULL,
  cine TEXT NOT NULL,
  pelicula TEXT NOT NULL,
  fecha_funcion TIMESTAMPTZ NOT NULL,
  tipo_producto tipo_producto NOT NULL,
  descripcion TEXT NOT NULL,
  estado estado_incidencia DEFAULT 'Registrado',
  prioridad prioridad_ticket DEFAULT 'Media',
  asignado_a UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  asignado_nombre TEXT,
  fecha_creacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_actualizacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre TIMESTAMPTZ,
  sla_objetivo INT DEFAULT 15,
  tiempo_resolucion INT,
  sla_vencido BOOLEAN DEFAULT false,
  notas_internas TEXT,
  escalado_a TEXT,
  nivel_escalado INT CHECK (nivel_escalado IN (1, 2))
);
CREATE INDEX idx_tickets_cliente ON tickets(cliente_id);
CREATE INDEX idx_tickets_estado ON tickets(estado);
CREATE INDEX idx_tickets_prioridad ON tickets(prioridad);
CREATE INDEX idx_tickets_fecha_creacion ON tickets(fecha_creacion DESC);

-- CONCILIACIONES (referencia tickets)
CREATE TABLE conciliaciones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  fecha_inicio TIMESTAMPTZ NOT NULL,
  fecha_fin TIMESTAMPTZ,
  resultado resultado_conciliacion DEFAULT 'Pendiente',
  codigo_qr TEXT,
  mensaje_resultado TEXT,
  intentos INT DEFAULT 1,
  duracion_ms INT,
  UNIQUE(ticket_id)
);

-- HISTORIAL DE TICKETS
CREATE TABLE historial_estados_ticket (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  estado_anterior estado_incidencia,
  estado_nuevo estado_incidencia NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_nombre TEXT NOT NULL,
  comentario TEXT
);
CREATE INDEX idx_historial_ticket ON historial_estados_ticket(ticket_id, fecha DESC);

-- LOGS AUDITORÍA TICKETS
CREATE TABLE logs_auditoria_ticket (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_nombre TEXT NOT NULL,
  accion TEXT NOT NULL,
  detalle TEXT,
  estado_anterior estado_incidencia,
  estado_nuevo estado_incidencia,
  fecha TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_logs_ticket ON logs_auditoria_ticket(ticket_id, fecha DESC);

-- ENCUESTAS CSAT
CREATE TABLE encuestas_satisfaccion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE UNIQUE,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  calificacion INT CHECK (calificacion BETWEEN 1 AND 5),
  comentario TEXT,
  fecha TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
-- PARTE 4: RECLAMOS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE reclamos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  correlativo TEXT UNIQUE NOT NULL,
  tipo tipo_reclamo NOT NULL,
  bien_contratado bien_contratado NOT NULL,
  monto_reclamado NUMERIC(10,2),
  motivo_id UUID NOT NULL REFERENCES motivos_reclamo(id),
  detalle TEXT NOT NULL,
  pedido_consumidor TEXT NOT NULL,
  sede_id UUID NOT NULL REFERENCES sedes(id),
  es_compra_virtual BOOLEAN DEFAULT false,
  consumidor_nombre TEXT NOT NULL,
  consumidor_tipo_doc tipo_documento NOT NULL DEFAULT 'DNI',
  consumidor_num_doc TEXT NOT NULL,
  consumidor_correo TEXT NOT NULL,
  consumidor_telefono TEXT NOT NULL,
  consumidor_direccion TEXT,
  es_representante_menor BOOLEAN DEFAULT false,
  consentimiento_datos BOOLEAN DEFAULT true,
  evidencia_url TEXT,
  evidencia_nombre TEXT,
  evidencia_tipo TEXT,
  evidencia_tamano INT,
  estado estado_reclamo DEFAULT 'Registrado',
  resultado resultado_reclamo DEFAULT 'Pendiente',
  fecha_registro TIMESTAMPTZ DEFAULT NOW(),
  fecha_limite TIMESTAMPTZ NOT NULL,
  fecha_respuesta TIMESTAMPTZ,
  respondido_dentro_plazo BOOLEAN,
  ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL
);
CREATE INDEX idx_reclamos_sede ON reclamos(sede_id);
CREATE INDEX idx_reclamos_estado ON reclamos(estado);
CREATE INDEX idx_reclamos_fecha_registro ON reclamos(fecha_registro DESC);

-- RESPUESTAS FORMALES
CREATE TABLE respuestas_reclamo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reclamo_id UUID NOT NULL REFERENCES reclamos(id) ON DELETE CASCADE UNIQUE,
  texto TEXT NOT NULL,
  resultado resultado_reclamo NOT NULL,
  acciones_tomadas TEXT NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id),
  usuario_nombre TEXT NOT NULL
);

-- HISTORIAL RECLAMOS
CREATE TABLE historial_estados_reclamo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reclamo_id UUID NOT NULL REFERENCES reclamos(id) ON DELETE CASCADE,
  estado_anterior estado_reclamo,
  estado_nuevo estado_reclamo NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  usuario_nombre TEXT NOT NULL,
  comentario TEXT,
  es_nota_interna BOOLEAN DEFAULT false
);
CREATE INDEX idx_historial_reclamo ON historial_estados_reclamo(reclamo_id, fecha DESC);

-- ══════════════════════════════════════════════════════════════
-- PARTE 5: CAJA Y VENTAS
-- ══════════════════════════════════════════════════════════════

-- TURNOS DE CAJA (referencia sedes, usuarios)
CREATE TABLE turnos_caja (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sede_id UUID NOT NULL REFERENCES sedes(id),
  empleado_id UUID NOT NULL REFERENCES usuarios(id),
  empleado_nombre TEXT NOT NULL,
  fondo_inicial NUMERIC(10,2) NOT NULL,
  desglose_fondo JSONB,
  fecha_apertura TIMESTAMPTZ DEFAULT NOW(),
  fecha_cierre TIMESTAMPTZ,
  efectivo_contado NUMERIC(10,2),
  efectivo_esperado NUMERIC(10,2),
  diferencia NUMERIC(10,2),
  observacion_cierre TEXT,
  estado estado_turno DEFAULT 'abierto',
  numero_boleto_inicial TEXT,
  numero_boleto_cierre TEXT
);
CREATE INDEX idx_turnos_empleado ON turnos_caja(empleado_id);
CREATE INDEX idx_turnos_estado ON turnos_caja(estado);

-- VENTAS (referencia turnos_caja, sedes, usuarios, funciones, compras_web)
CREATE TABLE ventas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id UUID NOT NULL REFERENCES turnos_caja(id),
  sede_id UUID NOT NULL REFERENCES sedes(id),
  empleado_id UUID NOT NULL REFERENCES usuarios(id),
  funcion_id UUID NOT NULL REFERENCES funciones(id),
  subtotal NUMERIC(10,2) NOT NULL,
  descuento NUMERIC(10,2) DEFAULT 0,
  total NUMERIC(10,2) NOT NULL,
  igv_referencial NUMERIC(10,2),
  promocion_aplicada TEXT,
  dni_cliente CHAR(8),
  nombre_cliente TEXT,
  correo_cliente TEXT,
  estado estado_venta DEFAULT 'activa',
  fecha TIMESTAMPTZ DEFAULT NOW(),
  compra_web_id UUID REFERENCES compras_web(id)
);
CREATE INDEX idx_ventas_turno ON ventas(turno_id);
CREATE INDEX idx_ventas_fecha ON ventas(fecha DESC);

-- DETALLES VENTA (referencia ventas)
CREATE TABLE detalles_venta (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  butaca_id TEXT NOT NULL,
  tipo_entrada tipo_entrada NOT NULL,
  precio NUMERIC(10,2) NOT NULL,
  numero_boleto TEXT NOT NULL UNIQUE,
  codigo_qr TEXT NOT NULL,
  canjeado BOOLEAN DEFAULT false,
  fecha_canje TIMESTAMPTZ
);
CREATE INDEX idx_detalles_venta ON detalles_venta(venta_id);

-- PAGOS (referencia ventas)
CREATE TABLE pagos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id UUID NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  metodo metodo_pago NOT NULL,
  monto NUMERIC(10,2) NOT NULL,
  monto_recibido NUMERIC(10,2),
  vuelto NUMERIC(10,2),
  tipo_tarjeta tipo_tarjeta,
  ultimos_4 CHAR(4),
  num_operacion TEXT,
  tipo_wallet tipo_wallet,
  codigo_operacion TEXT,
  aprobado BOOLEAN DEFAULT true,
  fecha TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_pagos_venta ON pagos(venta_id);

-- COMPROBANTES (referencia ventas)
CREATE TABLE comprobantes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  serie TEXT NOT NULL,
  correlativo INT NOT NULL,
  venta_id UUID NOT NULL REFERENCES ventas(id) UNIQUE,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  tipo tipo_comprobante DEFAULT 'boleta',
  UNIQUE(serie, correlativo)
);

-- MOVIMIENTOS DE CAJA (referencia turnos_caja, ventas, usuarios)
CREATE TABLE movimientos_caja (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turno_id UUID NOT NULL REFERENCES turnos_caja(id) ON DELETE CASCADE,
  tipo tipo_movimiento NOT NULL,
  monto NUMERIC(10,2) NOT NULL,
  metodo_pago metodo_pago,
  venta_id UUID REFERENCES ventas(id),
  motivo TEXT,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  empleado_id UUID NOT NULL REFERENCES usuarios(id)
);
CREATE INDEX idx_movimientos_turno ON movimientos_caja(turno_id);

-- ANULACIONES (referencia ventas, turnos_caja, usuarios)
CREATE TABLE anulaciones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venta_id UUID NOT NULL REFERENCES ventas(id),
  turno_id UUID NOT NULL REFERENCES turnos_caja(id),
  empleado_id UUID NOT NULL REFERENCES usuarios(id),
  empleado_nombre TEXT NOT NULL,
  supervisor_pin_hash TEXT NOT NULL,
  motivo motivo_anulacion NOT NULL,
  observacion TEXT NOT NULL,
  tipo tipo_anulacion NOT NULL,
  nueva_venta_id UUID REFERENCES ventas(id),
  monto_devuelto NUMERIC(10,2),
  monto_cobrado NUMERIC(10,2),
  metodo_pago metodo_pago NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_anulaciones_venta ON anulaciones(venta_id);

-- ══════════════════════════════════════════════════════════════
-- PARTE 6: CONFIGURACIÓN Y UTILIDADES
-- ══════════════════════════════════════════════════════════════

CREATE TABLE config_plazos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dias_habiles_respuesta INT DEFAULT 15,
  dias_habiles_alerta_previa INT DEFAULT 3,
  fecha_actualizacion TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE verificaciones_formulario (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fecha TIMESTAMPTZ DEFAULT NOW(),
  estado estado_verificacion NOT NULL,
  mensaje TEXT NOT NULL,
  duracion_ms INT
);

CREATE TABLE contadores (
  clave TEXT PRIMARY KEY,
  valor INT DEFAULT 0
);

-- ══════════════════════════════════════════════════════════════
-- PARTE 7: FUNCTIONS Y TRIGGERS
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
  contador INT;
  anio INT;
BEGIN
  anio := EXTRACT(YEAR FROM NOW());
  UPDATE contadores SET valor = valor + 1 WHERE clave = 'reclamos' RETURNING valor INTO contador;
  RETURN 'LR-' || anio || '-' || LPAD(contador::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generar_correlativo_ticket()
RETURNS TEXT AS $$
DECLARE
  fecha_str TEXT;
  seq INT;
BEGIN
  fecha_str := TO_CHAR(NOW(), 'YYYYMMDD');
  SELECT COUNT(*) + 1 INTO seq FROM tickets WHERE correlativo LIKE 'TKT-' || fecha_str || '%';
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
-- PARTE 8: ROW LEVEL SECURITY (RLS)
-- ══════════════════════════════════════════════════════════════

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE sedes ENABLE ROW LEVEL SECURITY;
ALTER TABLE trabajadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE conciliaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_estados_ticket ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs_auditoria_ticket ENABLE ROW LEVEL SECURITY;
ALTER TABLE encuestas_satisfaccion ENABLE ROW LEVEL SECURITY;
ALTER TABLE reclamos ENABLE ROW LEVEL SECURITY;
ALTER TABLE respuestas_reclamo ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_estados_reclamo ENABLE ROW LEVEL SECURITY;
ALTER TABLE motivos_reclamo ENABLE ROW LEVEL SECURITY;
ALTER TABLE articulos_faq ENABLE ROW LEVEL SECURITY;
ALTER TABLE peliculas_boleteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE salas ENABLE ROW LEVEL SECURITY;
ALTER TABLE funciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE bloqueos_butacas ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarifas ENABLE ROW LEVEL SECURITY;
ALTER TABLE promociones ENABLE ROW LEVEL SECURITY;
ALTER TABLE socios_lealtad ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras_web ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnos_caja ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos_caja ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE detalles_venta ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos ENABLE ROW LEVEL SECURITY;
ALTER TABLE comprobantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE anulaciones ENABLE ROW LEVEL SECURITY;

-- ── Políticas ─────────────────────────────────────────────────

-- Sedes: todos leen
CREATE POLICY "Todos leen sedes" ON sedes FOR SELECT USING (true);
CREATE POLICY "Solo admin modifica sedes" ON sedes FOR ALL USING (
  EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
);

-- Usuarios: cada uno ve el suyo, admin ve todos
CREATE POLICY "Usuarios ven su perfil" ON usuarios
  FOR SELECT USING (auth.uid() = auth_user_id);
CREATE POLICY "Administradores gestionan usuarios" ON usuarios
  FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios u2 WHERE u2.auth_user_id = auth.uid() AND u2.rol = 'administrador')
  );

-- Trabajadores: responsable ve su sede, admin ve todos
CREATE POLICY "Responsable ve trabajadores de su sede" ON trabajadores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol = 'responsable_sede'
      AND sede_id = trabajadores.sede_id
    )
  );
CREATE POLICY "Admin ve todos los trabajadores" ON trabajadores
  FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
  );

-- Tickets: cliente ve los suyos, staff ve todos
CREATE POLICY "Cliente ve sus tickets" ON tickets
  FOR SELECT USING (
    cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Cliente crea sus tickets" ON tickets
  FOR INSERT WITH CHECK (
    cliente_id = (SELECT id FROM usuarios WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Staff ve todos los tickets" ON tickets
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol IN ('empleado', 'responsable_sede', 'administrador')
    )
  );

-- Reclamos: cliente ve los suyos, responsable ve su sede, admin ve todos
CREATE POLICY "Cliente ve sus reclamos" ON reclamos
  FOR SELECT USING (
    consumidor_correo = (SELECT correo FROM usuarios WHERE auth_user_id = auth.uid())
  );
CREATE POLICY "Cliente crea reclamos" ON reclamos
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Responsable ve reclamos de su sede" ON reclamos
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol = 'responsable_sede'
      AND sede_id = reclamos.sede_id
    )
  );
CREATE POLICY "Admin ve todos los reclamos" ON reclamos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE auth_user_id = auth.uid() AND rol = 'administrador')
  );

-- Tablas de solo lectura pública
CREATE POLICY "Todos leen FAQ" ON articulos_faq FOR SELECT USING (activo = true);
CREATE POLICY "Todos leen motivos reclamo" ON motivos_reclamo FOR SELECT USING (true);
CREATE POLICY "Todos leen peliculas" ON peliculas_boleteria FOR SELECT USING (activo = true);
CREATE POLICY "Todos leen funciones" ON funciones FOR SELECT USING (activa = true);
CREATE POLICY "Todos leen tarifas" ON tarifas FOR SELECT USING (activa = true);
CREATE POLICY "Todos leen promociones" ON promociones FOR SELECT USING (activa = true);

-- Boletería: solo empleados y admin
CREATE POLICY "Empleados gestionan ventas" ON ventas
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol IN ('empleado', 'administrador')
    )
  );
CREATE POLICY "Empleados gestionan caja" ON turnos_caja
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol IN ('empleado', 'administrador')
    )
  );
CREATE POLICY "Empleados gestionan movimientos" ON movimientos_caja
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol IN ('empleado', 'administrador')
    )
  );
CREATE POLICY "Empleados gestionan compras web" ON compras_web
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE auth_user_id = auth.uid()
      AND rol IN ('empleado', 'administrador')
    )
  );

-- ══════════════════════════════════════════════════════════════
-- PARTE 9: DATOS INICIALES
-- ══════════════════════════════════════════════════════════════

INSERT INTO contadores (clave, valor) VALUES
  ('reclamos', 0),
  ('comprobantes', 0)
ON CONFLICT (clave) DO NOTHING;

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
-- FIN DEL SCHEMA
-- ══════════════════════════════════════════════════════════════
