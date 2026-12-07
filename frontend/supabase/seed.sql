-- ============================================================
-- SEED DATA — Datos de demostración para Cineplanet
-- ============================================================
-- Este script carga los datos iniciales equivalentes a mockData.ts

-- ══════════════════════════════════════════════════════════════
-- 1. SEDES (8 sedes reales)
-- ══════════════════════════════════════════════════════════════

INSERT INTO sedes (id, nombre, departamento, ciudad, direccion_referencial, correo_responsable, activo) VALUES
  ('11111111-1111-1111-1111-111111111001', 'Cineplanet San Miguel', 'Lima', 'Lima', 'Centro Comercial Plaza San Miguel, San Miguel', 'sede@demo.com', true),
  ('11111111-1111-1111-1111-111111111002', 'Cineplanet Primavera', 'Lima', 'Lima', 'Av. Angamos Este, Surquillo', 'primavera@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111003', 'Cineplanet Callao', 'Callao', 'Callao', 'Centro Comercial Real Plaza Callao', 'callao@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111004', 'Cineplanet Real Plaza Arequipa', 'Arequipa', 'Arequipa', 'Real Plaza Arequipa, Cayma', 'arequipa@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111005', 'Cineplanet Cusco', 'Cusco', 'Cusco', 'Real Plaza Cusco, Wanchaq', 'cusco@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111006', 'Cineplanet Real Plaza Trujillo', 'La Libertad', 'Trujillo', 'Real Plaza Trujillo', 'trujillo@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111007', 'Cineplanet Real Plaza Piura', 'Piura', 'Piura', 'Real Plaza Piura', 'piura@cineplanet.com.pe', true),
  ('11111111-1111-1111-1111-111111111008', 'Cineplanet Chiclayo', 'Lambayeque', 'Chiclayo', 'Real Plaza Chiclayo', 'chiclayo@cineplanet.com.pe', true)
ON CONFLICT (id) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 2. USUARIOS DEMO
-- ══════════════════════════════════════════════════════════════
-- IMPORTANTE: En producción, estos usuarios se crearán con Supabase Auth
-- Por ahora, los insertamos directamente en la tabla usuarios
-- La columna auth_user_id quedará NULL hasta que se autentiquen por primera vez

INSERT INTO usuarios (id, nombre, correo, rol, activo, sede_id, fecha_creacion) VALUES
  ('22222222-2222-2222-2222-222222222001', 'Cliente Demo', 'cliente@demo.com', 'cliente', true, NULL, NOW()),
  ('22222222-2222-2222-2222-222222222002', 'Responsable San Miguel', 'sede@demo.com', 'responsable_sede', true, '11111111-1111-1111-1111-111111111001', NOW()),
  ('22222222-2222-2222-2222-222222222003', 'Administrador Demo', 'admin@demo.com', 'administrador', true, NULL, NOW()),
  ('22222222-2222-2222-2222-222222222004', 'Empleado Demo', 'empleado@demo.com', 'empleado', true, '11111111-1111-1111-1111-111111111001', NOW())
ON CONFLICT (id) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 3. TRABAJADORES (12 en San Miguel como ejemplo)
-- ══════════════════════════════════════════════════════════════

INSERT INTO trabajadores (sede_id, nombre_completo, dni, funcion, turno, activo) VALUES
  ('11111111-1111-1111-1111-111111111001', 'Carlos García López', '71234567', 'Cajero/a', 'Mañana', true),
  ('11111111-1111-1111-1111-111111111001', 'María Fernanda Pérez', '44512398', 'Cajero/a', 'Tarde', true),
  ('11111111-1111-1111-1111-111111111001', 'Luis Miguel Torres', '09876543', 'Portero/a', 'Noche', true),
  ('11111111-1111-1111-1111-111111111001', 'Ana Lucía Flores', '71200334', 'Dependiente de confitería', 'Mañana', true),
  ('11111111-1111-1111-1111-111111111001', 'Jorge Ramírez Salas', '40123456', 'Colaborador multifuncional', 'Rotativo', true),
  ('11111111-1111-1111-1111-111111111001', 'Rosa Elena Quispe', '09345678', 'Limpieza', 'Mañana', true),
  ('11111111-1111-1111-1111-111111111001', 'Pedro Antonio Cruz', '71234568', 'Cajero/a', 'Tarde', true),
  ('11111111-1111-1111-1111-111111111001', 'Carmen Patricia Ramos', '44512399', 'Portero/a', 'Noche', true),
  ('11111111-1111-1111-1111-111111111001', 'Diego Alberto Mendoza', '09876544', 'Dependiente de confitería', 'Tarde', true),
  ('11111111-1111-1111-1111-111111111001', 'Lucía Isabel Vega', '71200335', 'Colaborador multifuncional', 'Rotativo', true),
  ('11111111-1111-1111-1111-111111111001', 'Manuel Francisco Díaz', '40123457', 'Limpieza', 'Noche', true),
  ('11111111-1111-1111-1111-111111111001', 'Silvia Andrea Chávez', '09345679', 'Cajero/a', 'Mañana', true)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 4. ARTÍCULOS FAQ (15 artículos)
-- ══════════════════════════════════════════════════════════════

INSERT INTO articulos_faq (titulo, contenido, categoria, tags, vistas, util, activo) VALUES
  ('Me cobraron pero no llegó la entrada ni el QR. ¿Qué hago?', 
   'Es un caso de cobro no reflejado. Entra a "Reportar cobro no reflejado", completa los datos de tu compra y el sistema conciliará automáticamente.',
   'Pagos', ARRAY['cobro', 'entrada', 'qr', 'conciliación'], 4820, 389, true),
  
  ('¿Cuánto demora la conciliación automática?',
   'La consulta a la pasarela demora entre 3 y 8 segundos. Nuestro objetivo de resolución (MTTR) es menor a 15 minutos.',
   'Pagos', ARRAY['tiempo', 'conciliación', 'mttr'], 3105, 274, true),
  
  ('¿Es seguro ingresar los últimos 4 dígitos de mi tarjeta?',
   'Sí. Nunca te pedimos el número completo de la tarjeta, el CVV ni la fecha de vencimiento.',
   'Pagos', ARRAY['seguridad', 'tarjeta', 'tokenización'], 2560, 201, true),
  
  ('¿Qué hago si el código QR no aparece en la app?',
   'Revisa la sección "Mis entradas" o tu correo (incluida la carpeta de spam). Si ya pasaron 10 minutos, reporta el caso en el portal.',
   'Entradas/QR', ARRAY['qr', 'entrada', 'app'], 3980, 312, true),
  
  ('¿Puedo usar el QR que me reenviaron por el reclamo?',
   'Sí, el QR reemitido tiene la misma validez que el original.',
   'Entradas/QR', ARRAY['qr', 'validez', 'taquilla'], 1890, 148, true),
  
  ('¿En cuánto tiempo reciben mi reembolso?',
   'El dinero vuelve a la misma tarjeta entre 2 y 7 días hábiles, según el banco emisor.',
   'Reembolsos', ARRAY['reembolso', 'tarjeta', 'bancos'], 5210, 402, true),
  
  ('Mi banco dice que el reembolso ya salió pero no lo veo. ¿Y ahora?',
   'Algunos bancos tardan hasta 7 días hábiles. Si ya pasaron, agrega un comentario en tu reclamo.',
   'Reembolsos', ARRAY['reembolso', 'banco', 'rar', 'demora'], 3120, 243, true),
  
  ('¿Puedo pedir reembolso de un combo si la entrada sí llegó?',
   'Sí. Reporta el caso con tipo de producto "Combos".',
   'Combos', ARRAY['combo', 'reembolso', 'entrada'], 1420, 96, true),
  
  ('El combo que pedí no estaba completo. ¿Qué hago?',
   'Reporta el caso indicando qué productos faltaban. El sistema validará y emitirá un cupón de reposición.',
   'Combos', ARRAY['combo', 'productos', 'cupón'], 1180, 84, true),
  
  ('¿Qué es el "número de operación" y dónde lo encuentro?',
   'Es el identificador de la transacción de la pasarela. Lo encuentras en el SMS o correo del banco.',
   'Pagos', ARRAY['número operación', 'pasarela', 'banco'], 4400, 356, true),
  
  ('¿Puedo registrar un reclamo por otra persona?',
   'El reclamo debe registrarlo el titular de la tarjeta.',
   'Pagos', ARRAY['titular', 'dni', 'terceros'], 950, 61, true),
  
  ('¿Cómo sé si mi ticket ya fue resuelto?',
   'En "Mis reclamos" verás una línea de tiempo con el estado en tiempo real.',
   'Entradas/QR', ARRAY['estado', 'seguimiento', 'notificación'], 2750, 219, true),
  
  ('¿Qué pasa si el sistema no puede resolver mi caso automáticamente?',
   'Un operador revisará tu caso y lo escalará si es necesario. El 90% se resuelven en menos de 15 minutos.',
   'Reembolsos', ARRAY['manual', 'operador', 'escalado'], 1980, 155, true),
  
  ('¿La conciliación automática funciona con cualquier banco?',
   'Sí, siempre que la compra se haya procesado con Niubiz o Izipay.',
   'Pagos', ARRAY['banco', 'niubiz', 'izipay'], 860, 52, true),
  
  ('¿Cómo califico la atención recibida?',
   'Al cerrarse tu ticket recibirás una encuesta de satisfacción (CSAT) con 5 estrellas.',
   'Entradas/QR', ARRAY['csat', 'encuesta', 'calificación'], 1340, 98, true)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 5. PELÍCULAS DE BOLETERÍA (6 películas)
-- Campos alineados con clase Pelicula:
--   codigo, titulo, descripcion, genero, clasificacion,
--   duracion, director, actores, idioma, subtitulos, estado
-- ══════════════════════════════════════════════════════════════

INSERT INTO peliculas_boleteria
  (id, codigo, titulo, descripcion, genero, clasificacion, duracion, director, actores, formatos, idioma, subtitulos, estado)
VALUES
  ('33333333-3333-3333-3333-333333333001',
   'CP-001', 'Horizonte Oscuro',
   'Un piloto de combate descubre una conspiración global al borde del colapso.',
   'Acción / Suspenso', '+14', 128,
   'Alejandro Torres',
   ARRAY['Diego Valverde', 'Camila Reyes', 'Marco Fuentes'],
   ARRAY['2D','3D']::formato_funcion[], 'Español', false, 'En cartelera'),

  ('33333333-3333-3333-3333-333333333002',
   'CP-002', 'El Último Portal',
   'Un grupo de exploradores halla un portal interdimensional en los Andes peruanos.',
   'Aventura / Ciencia ficción', 'PG', 115,
   'Sofía Mendoza',
   ARRAY['Andrés Castillo', 'Lucía Vargas', 'Roberto Inca'],
   ARRAY['2D','3D','IMAX']::formato_funcion[], 'Subtitulada', true, 'En cartelera'),

  ('33333333-3333-3333-3333-333333333003',
   'CP-003', 'Dragones del Sur',
   'Una niña descubre que su abuelo cuida a los últimos dragones de Sudamérica.',
   'Animación / Familia', 'ATP', 102,
   'Carlos Pizarro',
   ARRAY['Valentina Cruz', 'Miguel Ángel Torres'],
   ARRAY['2D','3D']::formato_funcion[], 'Español', false, 'En cartelera'),

  ('33333333-3333-3333-3333-333333333004',
   'CP-004', 'Tormenta Digital',
   'Un hacker se convierte en el único capaz de detener un ciberataque mundial.',
   'Thriller / Tecnología', '+14', 118,
   'James Whitfield',
   ARRAY['Kevin Park', 'Elena Russo', 'Omar Hassan'],
   ARRAY['2D']::formato_funcion[], 'Subtitulada', true, 'En cartelera'),

  ('33333333-3333-3333-3333-333333333005',
   'CP-005', 'Amor en Pausa',
   'Dos personas se conocen en una app de citas y descubren que ya se cruzaron antes.',
   'Comedia romántica', 'PG', 95,
   'María José Flores',
   ARRAY['Sebastián Ramos', 'Ana Paula Díaz'],
   ARRAY['2D']::formato_funcion[], 'Español', false, 'En cartelera'),

  ('33333333-3333-3333-3333-333333333006',
   'CP-006', 'Proyecto Génesis',
   'Un científico crea vida artificial y pierde el control sobre su propia creación.',
   'Ciencia ficción / Drama', '+18', 142,
   'David Chen',
   ARRAY['Nathan Cole', 'Yuki Tanaka', 'Dr. Victor Steele'],
   ARRAY['2D','IMAX']::formato_funcion[], 'Subtitulada', true, 'Próximamente')

ON CONFLICT (id) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 6. SALAS (3 salas en sede San Miguel como ejemplo)
-- ══════════════════════════════════════════════════════════════

INSERT INTO salas (id, sede_id, nombre, formatos, filas, columnas, pasillos, butacas_accesibilidad, capacidad, activa) VALUES
  ('44444444-4444-4444-4444-444444444001', '11111111-1111-1111-1111-111111111001', 'Sala 1',
   ARRAY['2D']::formato_funcion[], ARRAY['A','B','C','D','E','F','G','H'], 12, ARRAY[4,9], ARRAY['A1','A2'], 96, true),
  
  ('44444444-4444-4444-4444-444444444002', '11111111-1111-1111-1111-111111111001', 'Sala 2',
   ARRAY['2D','3D']::formato_funcion[], ARRAY['A','B','C','D','E','F','G','H','I'], 14, ARRAY[5,10], ARRAY['A1','A2'], 126, true),
  
  ('44444444-4444-4444-4444-444444444003', '11111111-1111-1111-1111-111111111001', 'IMAX',
   ARRAY['IMAX','2D','3D']::formato_funcion[], ARRAY['A','B','C','D','E','F','G','H','I','J'], 14, ARRAY[5,10], ARRAY['A1','A2','A3'], 140, true)
ON CONFLICT (id) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 7. TARIFAS (9 tarifas = 3 tipos × 3 formatos)
-- ══════════════════════════════════════════════════════════════

INSERT INTO tarifas (sede_id, tipo_entrada, formato, precio, activa) VALUES
  ('11111111-1111-1111-1111-111111111001', 'General', '2D', 25.00, true),
  ('11111111-1111-1111-1111-111111111001', 'General', '3D', 32.00, true),
  ('11111111-1111-1111-1111-111111111001', 'General', 'IMAX', 42.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Niño', '2D', 18.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Niño', '3D', 24.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Niño', 'IMAX', 32.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Adulto mayor', '2D', 20.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Adulto mayor', '3D', 26.00, true),
  ('11111111-1111-1111-1111-111111111001', 'Adulto mayor', 'IMAX', 36.00, true)
ON CONFLICT (sede_id, tipo_entrada, formato) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- 8. PROMOCIONES (4 promociones demo)
-- ══════════════════════════════════════════════════════════════

INSERT INTO promociones (codigo, descripcion, tipo, valor, vigencia_hasta, usos_max, usos_actuales, activa, condiciones) VALUES
  ('PROMO2X1', 'Martes 2×1 en películas 2D', 'porcentaje', 50, '2027-12-31', 999999, 0, true, 'Válido solo los martes'),
  ('DESC20', 'Descuento 20% en IMAX', 'porcentaje', 20, '2027-06-30', 999999, 0, true, NULL),
  ('FIJO10', 'S/ 10 de descuento en combos', 'monto_fijo', 10, '2027-03-31', 999999, 0, true, 'Aplica a combos grandes'),
  ('CORP500', 'Cupón corporativo único', 'monto_fijo', 15, '2027-01-31', 1, 0, true, 'Uso único por código')
ON CONFLICT (codigo) DO NOTHING;

-- ══════════════════════════════════════════════════════════════
-- FIN DEL SEED
-- ══════════════════════════════════════════════════════════════

-- Nota: Los tickets, reclamos, funciones y ventas se generarán dinámicamente
-- desde la aplicación o mediante scripts adicionales si se requiere data histórica.
