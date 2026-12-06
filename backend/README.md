# Backend API — Cineplanet ServiceDesk + Boletería

Backend completo en **Node.js + TypeScript + Express + Supabase** para el sistema de gestión de Cineplanet.

---

## 🚀 Inicio Rápido

### 1. Instalar dependencias
```bash
cd backend
npm install
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env` y completa las credenciales:

```env
PORT=3000
NODE_ENV=development

SUPABASE_URL=https://fnhmrfchpbfiwzahvjog.supabase.co
SUPABASE_ANON_KEY=tu_anon_key
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key  # ⚠️ Obtener del dashboard

JWT_SECRET=tu_secret_seguro_aqui

CORS_ORIGIN=http://localhost:5173
```

**⚠️ Para obtener tu `SERVICE_ROLE_KEY`:**
1. Ve al dashboard de Supabase → tu proyecto
2. **Settings → API**
3. Copia la clave **service_role** (comienza con `eyJ...`)

### 3. Ejecutar en desarrollo
```bash
npm run dev
```

El servidor arranca en `http://localhost:3000`

### 4. Compilar para producción
```bash
npm run build
npm start
```

---

## 📁 Estructura del Proyecto

```
backend/
├── src/
│   ├── config/
│   │   └── supabase.ts           # Cliente de Supabase (admin + anon)
│   ├── types/
│   │   └── database.types.ts     # Tipos de Supabase generados
│   ├── middleware/
│   │   ├── auth.ts               # Autenticación JWT
│   │   └── errorHandler.ts       # Manejo global de errores
│   ├── controllers/
│   │   ├── auth.controller.ts    # Login, registro, sesión
│   │   ├── tickets.controller.ts # Tickets de cobros no reflejados
│   │   ├── reclamos.controller.ts# Libro de Reclamaciones
│   │   ├── sedes.controller.ts   # Gestión de sedes y usuarios
│   │   ├── faq.controller.ts     # Artículos FAQ
│   │   ├── kpi.controller.ts     # Indicadores y métricas
│   │   └── boleteria.controller.ts# Sistema completo de boletería
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── tickets.routes.ts
│   │   ├── reclamos.routes.ts
│   │   ├── sedes.routes.ts
│   │   ├── faq.routes.ts
│   │   ├── kpi.routes.ts
│   │   └── boleteria.routes.ts
│   └── server.ts                  # Punto de entrada
├── dist/                          # Código compilado (build)
├── .env                           # Variables de entorno (NO subir a git)
├── .env.example                   # Plantilla de variables
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🔐 Autenticación y Autorización

### Sistema de Roles

| Rol | Permisos |
|-----|----------|
| **cliente** | Ve y crea sus propios tickets y reclamos |
| **empleado** | Gestiona boletería (ventas, caja, canjes) |
| **responsable_sede** | Gestiona su sede (trabajadores, reclamos) |
| **administrador** | Acceso completo a todo el sistema |

### Endpoints de Autenticación

#### `POST /api/auth/login`
Login con correo y contraseña.

**Body:**
```json
{
  "correo": "cliente@demo.com",
  "password": "123456"
}
```

**Respuesta:**
```json
{
  "ok": true,
  "data": {
    "usuario": {
      "id": "uuid",
      "nombre": "Cliente Demo",
      "correo": "cliente@demo.com",
      "rol": "cliente",
      "activo": true,
      "sedeId": null,
      "fechaCreacion": "2026-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiracion": "2026-01-01T08:00:00.000Z"
  }
}
```

#### `POST /api/auth/registro`
Registro de nuevos clientes.

**Body:**
```json
{
  "nombre": "Juan Pérez",
  "correo": "juan@example.com",
  "password": "mipassword123",
  "telefono": "987654321"
}
```

#### `GET /api/auth/sesion`
Obtener sesión actual del usuario autenticado.

**Headers:**
```
Authorization: Bearer {token}
```

---

## 📊 Endpoints Principales

### 🎫 Tickets (Cobros no reflejados)

#### `GET /api/tickets`
Listar tickets (con filtros y paginación).

**Headers:** `Authorization: Bearer {token}`

**Query params:**
- `estado`: Registrado | En Validación | Conciliado | Reembolsado | Cerrado | Escalado
- `prioridad`: Baja | Media | Alta | Crítica
- `pasarela`: Niubiz | Izipay
- `busqueda`: texto libre (busca en correlativo, nombre, correo)
- `pagina`: número de página (default: 1)
- `porPagina`: items por página (default: 10)

**Respuesta:**
```json
{
  "ok": true,
  "data": {
    "items": [...],
    "total": 42
  }
}
```

**Filtros por rol:**
- **Cliente**: solo ve sus propios tickets
- **Staff**: ve todos los tickets

#### `GET /api/tickets/:id`
Obtener un ticket con historial, logs y encuesta.

#### `POST /api/tickets`
Crear nuevo ticket (solo clientes).

**Body:**
```json
{
  "transaccion": {
    "numerOperacion": "123456789",
    "pasarela": "Niubiz",
    "monto": 85.50,
    "ultimosCuatroDigitos": "1234",
    "fechaTransaccion": "2026-01-15T14:30:00.000Z",
    "cine": "Cineplanet San Miguel",
    "pelicula": "El Último Portal",
    "fechaFuncion": "2026-01-16T20:00:00.000Z",
    "tipoProducto": "Entradas"
  },
  "descripcion": "Pagué con mi tarjeta y el dinero se descontó...",
  "prioridad": "Media"
}
```

#### `PATCH /api/tickets/:id/estado`
Cambiar estado del ticket (staff).

**Body:**
```json
{
  "estado": "Conciliado",
  "comentario": "Cobro confirmado. Entrada emitida."
}
```

#### `POST /api/tickets/:id/encuesta`
Guardar encuesta CSAT (clientes).

**Body:**
```json
{
  "calificacion": 5,
  "comentario": "Excelente atención"
}
```

---

### 📋 Reclamos (Libro de Reclamaciones)

#### `GET /api/reclamos/motivos`
Obtener catálogo de motivos (público).

#### `GET /api/reclamos`
Listar reclamos con filtros.

**Query params:**
- `estado`: Registrado | En atención | Respondido | Cerrado
- `tipo`: Reclamo | Queja
- `motivoId`: UUID del motivo
- `sedeId`: UUID de la sede
- `busqueda`: texto libre
- `pagina`, `porPagina`

**Filtros por rol:**
- **Cliente**: solo sus reclamos (por correo)
- **Responsable sede**: solo reclamos de su sede
- **Admin**: todos

#### `GET /api/reclamos/mis-reclamos`
Listar reclamos del cliente autenticado.

#### `POST /api/reclamos`
Crear nuevo reclamo (clientes).

**Body:**
```json
{
  "tipo": "Reclamo",
  "bienContratado": "Servicio",
  "montoReclamado": 50.00,
  "motivoId": "uuid-del-motivo",
  "detalle": "Descripción detallada del reclamo...",
  "pedidoConsumidor": "Solicito la devolución del importe...",
  "sedeId": "uuid-sede",
  "esCompraVirtual": false,
  "consumidor": {
    "nombreCompleto": "María García López",
    "tipoDocumento": "DNI",
    "numeroDocumento": "12345678",
    "correo": "maria@example.com",
    "telefono": "987654321",
    "direccion": "Av. Ejemplo 123",
    "esRepresentanteMenor": false
  },
  "consentimientoDatos": true
}
```

#### `PATCH /api/reclamos/:id/estado`
Cambiar estado del reclamo (responsable sede / admin).

#### `POST /api/reclamos/:id/respuesta`
Dar respuesta formal (RF-16).

**Body:**
```json
{
  "texto": "Estimado consumidor, hemos revisado su caso...",
  "resultado": "Resuelto",
  "accionesTomadas": "Se procesó el reembolso correspondiente."
}
```

---

### 🏢 Sedes y Usuarios

#### `GET /api/sedes`
Listar sedes activas.

#### `GET /api/sedes/mi-sede`
Obtener sede del usuario autenticado (responsable/empleado).

#### `GET /api/sedes/:id`
Obtener sede con trabajadores y reclamos.

#### `GET /api/sedes/:id/trabajadores`
Listar trabajadores de una sede.

#### `GET /api/sedes/admin/usuarios`
Listar todos los usuarios (solo admin).

#### `POST /api/sedes/admin/usuarios`
Crear usuario responsable de sede (solo admin).

**Body:**
```json
{
  "nombre": "Juan Responsable",
  "correo": "juan.responsable@example.com",
  "password": "password123",
  "sedeId": "uuid-de-la-sede",
  "telefono": "987654321"
}
```

#### `PATCH /api/sedes/admin/usuarios/:id/toggle`
Activar/desactivar usuario.

---

### ❓ FAQ

#### `GET /api/faq`
Listar artículos FAQ activos.

**Query params:**
- `categoria`: Pagos | Entradas/QR | Reembolsos | Combos

#### `GET /api/faq/buscar?q={texto}`
Buscar en título, contenido y tags.

#### `GET /api/faq/:id`
Obtener artículo (incrementa contador de vistas).

#### `POST /api/faq/:id/util`
Marcar artículo como útil (incrementa contador).

---

### 📈 KPIs (Dashboard Ejecutivo)

Requiere rol: `administrador` o `responsable_sede`

#### `GET /api/kpi`
Obtener todos los KPIs principales.

**Respuesta:**
```json
{
  "ok": true,
  "data": {
    "mttrPromedio": 12.5,
    "csat": 73.5,
    "conciliacionAutomatica": 90.2,
    "deflexionAutoservicio": 38.5,
    "totalReclamos": 30,
    "reclamosPorVencer": 5,
    "pctRespondidosEnPlazo": 85.0,
    "pctSolucionados": 72.0,
    "tiempoPromedioRespuestaHoras": 48.3
  }
}
```

#### `GET /api/kpi/mttr`
Serie temporal de MTTR (últimas 8 semanas).

#### `GET /api/kpi/estados`
Distribución de tickets por estado.

#### `GET /api/kpi/pasarelas`
Distribución por pasarela de pago.

#### `GET /api/kpi/csat`
Serie de CSAT mensual (últimos 6 meses).

#### `GET /api/kpi/volumen`
Volumen de tickets por día (últimos 14 días).

#### `GET /api/kpi/comparativo`
Comparativo antes/después para todos los KPIs.

---

### 🎬 Boletería / Taquilla

Requiere rol: `empleado` o `administrador`

#### `GET /api/boleteria/peliculas`
Listar películas activas.

#### `GET /api/boleteria/funciones`
Listar funciones con filtros.

**Query params:**
- `sedeId`: UUID de la sede
- `peliculaId`: UUID de la película
- `fecha`: YYYY-MM-DD

#### `GET /api/boleteria/funciones/:id`
Obtener función con sala y película.

#### `GET /api/boleteria/salas`
Listar salas de la sede del empleado.

#### `GET /api/boleteria/tarifas`
Obtener tarifas de la sede.

#### `POST /api/boleteria/promociones/verificar`
Verificar promoción por código.

**Body:**
```json
{
  "codigo": "PROMO2X1"
}
```

#### `POST /api/boleteria/ventas`
Crear nueva venta.

**Body:**
```json
{
  "turnoId": "uuid",
  "funcionId": "uuid",
  "butacas": [
    {
      "butacaId": "A1",
      "tipoEntrada": "General",
      "precio": 25.00
    }
  ],
  "pagos": [
    {
      "metodo": "efectivo",
      "monto": 25.00,
      "montoRecibido": 50.00,
      "vuelto": 25.00,
      "aprobado": true
    }
  ],
  "descuento": 0,
  "promocionAplicada": null,
  "dniCliente": "12345678",
  "nombreCliente": "Juan Pérez",
  "correoCliente": "juan@example.com"
}
```

#### `GET /api/boleteria/ventas/turno`
Listar ventas del turno activo.

#### `POST /api/boleteria/ventas/:id/anular`
Anular venta (requiere PIN de supervisor).

**Body:**
```json
{
  "supervisorPin": "1234",
  "motivo": "error_de_venta",
  "observacion": "Cliente canceló la compra",
  "metodoPago": "efectivo"
}
```

#### `GET /api/boleteria/caja/turno-activo`
Obtener turno de caja activo del empleado.

#### `POST /api/boleteria/caja/abrir`
Abrir turno de caja.

**Body:**
```json
{
  "fondoInicial": 500.00,
  "desgloseFondo": [
    { "denominacion": 10, "cantidad": 10 },
    { "denominacion": 20, "cantidad": 10 },
    { "denominacion": 50, "cantidad": 4 },
    { "denominacion": 100, "cantidad": 2 }
  ]
}
```

#### `POST /api/boleteria/caja/cerrar`
Cerrar turno de caja.

**Body:**
```json
{
  "efectivoContado": 1250.50,
  "efectivoEsperado": 1245.00,
  "diferencia": 5.50,
  "observacionCierre": "Diferencia menor por redondeo",
  "desgloseEfectivo": [...]
}
```

#### `GET /api/boleteria/caja/movimientos`
Listar movimientos del turno activo.

#### `GET /api/boleteria/compras-web`
Listar compras web pendientes de canje.

#### `POST /api/boleteria/compras-web/:codigo/canjear`
Canjear compra web por código.

---

## 🛡️ Seguridad

### Rate Limiting
- **15 minutos**: 100 requests máximo por IP
- Configurable en `.env`: `RATE_LIMIT_WINDOW_MS` y `RATE_LIMIT_MAX_REQUESTS`

### CORS
- Por defecto: `http://localhost:5173`
- Configurable en `.env`: `CORS_ORIGIN`

### Headers de Seguridad (Helmet)
- XSS Protection
- HSTS
- Content Security Policy
- NoSniff
- Frame Protection

### Autenticación
- JWT tokens de Supabase Auth
- Validación automática de expiración
- Verificación de usuario activo

### Autorización
- Middleware `requireRole()` para proteger rutas
- RLS (Row Level Security) de Supabase en la base de datos
- Validación de permisos por entidad

---

## 📦 Dependencias Principales

| Paquete | Versión | Uso |
|---------|---------|-----|
| `express` | ^4.18.2 | Framework web |
| `@supabase/supabase-js` | ^2.39.0 | Cliente de Supabase |
| `typescript` | ^5.3.3 | Tipado estático |
| `zod` | ^3.23.8 | Validación de esquemas |
| `helmet` | ^7.1.0 | Seguridad HTTP |
| `cors` | ^2.8.5 | CORS |
| `morgan` | ^1.10.0 | Logger HTTP |
| `express-rate-limit` | ^7.1.5 | Rate limiting |
| `dotenv` | ^16.3.1 | Variables de entorno |
| `bcrypt` | ^5.1.1 | Hash de passwords |
| `jsonwebtoken` | ^9.0.2 | JWT tokens |
| `multer` | ^1.4.5-lts.1 | Upload de archivos |

---

## 🧪 Testing

```bash
npm test
```

(Configuración de Jest pendiente)

---

## 🚀 Despliegue

### Variables de Entorno en Producción

```env
NODE_ENV=production
PORT=3000

SUPABASE_URL=https://fnhmrfchpbfiwzahvjog.supabase.co
SUPABASE_ANON_KEY=tu_anon_key_produccion
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_produccion

JWT_SECRET=secret_muy_seguro_de_produccion_cambiar_aqui

CORS_ORIGIN=https://tu-dominio-frontend.com

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Compilar

```bash
npm run build
```

### Ejecutar

```bash
npm start
```

### Recomendaciones

1. **Usar PM2** para process management
2. **Nginx** como reverse proxy
3. **SSL/TLS** con Let's Encrypt
4. **Logs centralizados** (Winston + CloudWatch/LogRocket)
5. **Monitoring** (New Relic, Datadog, Sentry)
6. **CI/CD** con GitHub Actions o GitLab CI

---

## 📝 Notas de Desarrollo

### Regenerar tipos de Supabase

```bash
npx supabase gen types typescript \
  --project-id fnhmrfchpbfiwzahvjog \
  > src/types/database.types.ts
```

### Hot reload

El modo `npm run dev` usa `tsx watch` para hot reload automático.

### Logs

- **Desarrollo**: formato `dev` (colorido)
- **Producción**: formato `combined` (compatible con logs centralizados)

---

## 🐛 Troubleshooting

### Error: "No se proporcionó token de autenticación"
**Solución:** Incluye el header `Authorization: Bearer {token}` en todas las rutas protegidas.

### Error: "No tienes permisos para esta acción"
**Solución:** Verifica que tu usuario tenga el rol correcto en la tabla `usuarios`.

### Error: "Token inválido o expirado"
**Solución:** Vuelve a hacer login para obtener un nuevo token.

### Error: "Faltan variables de entorno SUPABASE..."
**Solución:** Copia `.env.example` a `.env` y completa todas las variables.

### Error al conectar con Supabase
**Solución:** Verifica que el schema SQL esté ejecutado en tu proyecto de Supabase.

---

## 📄 Licencia

MIT

---

## 👥 Equipo

Backend desarrollado para el proyecto académico **Cineplanet ServiceDesk + Boletería**.
