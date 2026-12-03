# 🐛 Bugs Corregidos en el Backend

## ✅ PROBLEMAS ENCONTRADOS Y RESUELTOS

### 1. **Validación de Entrada Inexistente**
**Problema:**
- No había límite de caracteres para DNI (debería ser 8 dígitos)
- No había límite para teléfono (debería ser 9 dígitos que empiezan con 9)
- No había validación de formato de email
- No había validación de montos negativos
- No había validación de longitud mínima en descripciones

**Solución:**
✅ Creado `src/validations/schemas.ts` con Zod
✅ Creado `src/middleware/validate.ts` para aplicar validaciones
✅ Integrado en TODAS las rutas que reciben datos del usuario

**Reglas de Validación Implementadas:**
- DNI: exactamente 8 dígitos numéricos (`^\d{8}$`)
- Teléfono: 9 dígitos que empiezan con 9 (`^9\d{8}$`)
- Correo: validación de email + lowercase automático
- Contraseña: 6-50 caracteres
- Montos: positivos, máximo 99,999
- DNI en reclamos: soporta DNI (8) y CE (9 alfanuméricos)
- Butacas: formato `^[A-Z]\d{1,2}$`, máximo 10 por venta
- PIN supervisor: exactamente 4 dígitos
- Detalles de reclamo: mínimo 50 caracteres
- Descripción de ticket: mínimo 20 caracteres

---

### 2. **Tabla y Columnas Incorrectas en `boleteria.controller.ts`**

**Problemas:**
❌ Referencia a `ventas_boleteria` → ✅ Tabla correcta: `ventas`
❌ Referencia a `anulaciones_boleteria` → ✅ Tabla correcta: `anulaciones`
❌ `salas.activo` → ✅ Columna correcta: `activa`
❌ `promociones.fecha_inicio`, `fecha_fin`, `usos_maximos`, `tipo_descuento`, `valor_descuento` → ✅ Columnas correctas: `vigencia_hasta`, `usos_max`, `tipo`, `valor`
❌ `compras_web.codigo_canje` → ✅ Columna correcta: `codigo`
❌ Guardando detalles en JSONB → ✅ Tabla separada: `detalles_venta`
❌ `movimientos_caja` con `tipo: 'ingreso'/'egreso'`, columnas `concepto`/`referencia` → ✅ Enum correcto: `'venta'|'devolucion'|'ingreso'|'retiro'|'apertura'|'cierre'`, columnas correctas: `tipo`, `monto`, `metodo_pago`, `venta_id`, `motivo`

**Funciones Corregidas:**
- `listarSalas()` — ahora usa `activa` en vez de `activo`
- `verificarPromocion()` — ahora usa `vigencia_hasta`, `usos_max`, `tipo`, `valor`
- `crearVenta()` — ahora inserta en tabla `ventas` y `detalles_venta` separadamente
- `listarVentasTurno()` — ahora consulta `ventas` en vez de `ventas_boleteria`
- `anularVenta()` — ahora registra movimiento con `tipo: 'devolucion'` en vez de `tipo: 'egreso'`
- `abrirCaja()` — ahora registra movimiento con `tipo: 'apertura'`
- `cerrarCaja()` — ahora registra movimiento con `tipo: 'cierre'`
- `canjearCompraWeb()` — ahora busca por columna `codigo` en vez de `codigo_canje`

---

### 3. **Tabla y Columnas Incorrectas en `sedes.controller.ts`**

**Problemas:**
❌ `obtenerSede()` consultaba `usuarios!usuarios_sede_id_fkey` → ✅ Ahora consulta tabla `trabajadores`
❌ Referencias a columna `email` → ✅ Columna correcta: `correo`
❌ `listarTrabajadores()` consultaba tabla `usuarios` → ✅ Tabla correcta: `trabajadores`

**Funciones Corregidas:**
- `obtenerSede()` — ahora consulta `trabajadores` en vez de `usuarios` con FK incorrecto
- `obtenerMiSede()` — mismo fix
- `listarTrabajadores()` — ahora consulta directamente tabla `trabajadores` con columnas: `id, nombre_completo, dni, funcion, turno, activo`
- `listarUsuarios()` — ahora usa columna `correo` en vez de `email`
- `crearUsuarioSede()` — ahora usa `correo` consistentemente

---

### 4. **Controller de Reclamos — Parámetros Incorrectos**

**Problema:**
❌ `responderReclamo()` aceptaba `{ respuesta: string }` pero la tabla `respuestas_reclamo` requiere `texto`, `resultado`, `acciones_tomadas`

**Solución:**
✅ Actualizado para recibir `{ texto, resultado, acciones_tomadas }` conforme al schema Zod
✅ Integrado con `responderReclamoSchema` que valida:
- `texto`: mínimo 50 caracteres
- `resultado`: enum 'Resuelto' | 'No resuelto'
- `acciones_tomadas`: mínimo 20 caracteres

---

### 5. **Validación Integrada en Todas las Rutas**

**Rutas Actualizadas:**

#### `auth.routes.ts`
- POST `/login` → ✅ `validate(loginSchema)`
- POST `/registro` → ✅ `validate(registroSchema)`

#### `tickets.routes.ts`
- POST `/` → ✅ `validate(crearTicketSchema)`
- PATCH `/:id/estado` → ✅ `validate(cambiarEstadoTicketSchema)`
- POST `/:id/encuesta` → ✅ `validate(encuestaCsatSchema)`

#### `reclamos.routes.ts`
- POST `/` → ✅ `validate(crearReclamoSchema)`
- POST `/:id/respuesta` → ✅ `validate(responderReclamoSchema)`

#### `sedes.routes.ts`
- POST `/admin/usuarios` → ✅ `validate(crearUsuarioSedeSchema)`

#### `boleteria.routes.ts`
- POST `/ventas` → ✅ `validate(crearVentaSchema)`
- POST `/ventas/:id/anular` → ✅ `validate(anularVentaSchema)`
- POST `/caja/abrir` → ✅ `validate(abrirCajaSchema)`
- POST `/caja/cerrar` → ✅ `validate(cerrarCajaSchema)`

---

## 📊 RESUMEN

| Categoría | Cantidad |
|-----------|----------|
| Bugs de tabla/columna incorrecta | 11 |
| Validaciones agregadas | 12 endpoints |
| Reglas de validación implementadas | 15+ |
| Archivos creados | 2 (`schemas.ts`, `validate.ts`) |
| Archivos modificados | 7 controllers + 5 routes |

---

## 🚀 PRÓXIMOS PASOS

### ⚠️ BLOQUEADOR CRÍTICO
El backend **NO puede arrancar** hasta que configures la variable de entorno:

```env
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_real
```

**Cómo obtenerla:**
1. Ve a tu proyecto Supabase: https://supabase.com/dashboard/project/fnhmrfchpbfiwzahvjog
2. Settings → API → `service_role` key (secret)
3. Copia y pega en `backend/.env`

### ✅ Una vez configurado el SERVICE_ROLE_KEY:

```bash
cd backend
npm run dev
```

El servidor debería arrancar en `http://localhost:3000` ✨

---

## 🧪 TESTING RECOMENDADO

Una vez que arranque el backend:

### 1. Auth
```bash
POST /api/auth/login
{
  "correo": "cliente@demo.com",
  "password": "123456"
}
```

### 2. Validación de DNI
```bash
POST /api/auth/registro
{
  "nombre": "Juan Pérez",
  "correo": "test@example.com",
  "password": "123456",
  "telefono": "987654321"  # ✅ Acepta
}

POST /api/auth/registro
{
  "telefono": "12345678"  # ❌ Rechaza (no empieza con 9)
}

POST /api/auth/registro
{
  "telefono": "98765432"  # ❌ Rechaza (solo 8 dígitos)
}
```

### 3. Validación de Reclamo
```bash
POST /api/reclamos
{
  "detalle": "Texto corto"  # ❌ Rechaza (mínimo 50 caracteres)
}

POST /api/reclamos
{
  "consumidor_num_doc": "123"  # ❌ Rechaza (DNI debe tener 8 dígitos)
}
```

---

## ✨ MEJORAS IMPLEMENTADAS

1. **Mensajes de error claros en español**
2. **Validación de lado del servidor (nunca confíes en el frontend)**
3. **Formato de respuesta consistente:**
```json
{
  "ok": false,
  "error": "Errores de validación",
  "detalles": [
    {
      "campo": "telefono",
      "mensaje": "El teléfono debe empezar con 9"
    }
  ]
}
```

4. **Transformaciones automáticas:**
   - Emails convertidos a minúsculas
   - Montos parseados automáticamente
   - Trimming de strings

5. **Validaciones complejas:**
   - Total de pagos >= total de butacas en ventas
   - Sede obligatoria para roles específicos
   - Consentimiento de datos obligatorio en reclamos

---

Creado por: Kiro AI 🤖
Fecha: 2025-01-18
