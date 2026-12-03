# Cineplanet ServiceDesk + Taquilla

> Mesa de Servicios ITIL 4 + Libro de Reclamaciones Virtual + Sistema de Boletería (Taquilla/POS) — Cineplex S.A. / Cineplanet (Perú)

---

## Descripción del problema

El cliente paga con tarjeta, el dinero se debita, pero no se emite la entrada digital ni el código QR. El reclamo se atendía manualmente con altos tiempos de resolución. Esta plataforma incluye además el Libro de Reclamaciones Virtual con cumplimiento legal (Ley N° 29571) **y un sistema completo de boletería/taquilla (POS)** para empleados en puntos de venta físicos.

| Indicador | Antes | Meta |
|---|---|---|
| MTTR | 72 horas | < 15 minutos |
| CSAT | 45% | > 85% |
| Conciliación automática | 0% | > 90% |
| Deflexión por autoservicio | 10% | > 40% |

---

## Stack tecnológico

| Tecnología | Uso |
|---|---|
| **Vite + React 18 + TypeScript** | Framework y bundler |
| **React Router v6** | Enrutamiento con rutas protegidas por rol |
| **Tailwind CSS v3** | Estilos con paleta Cineplanet en `tailwind.config.js` |
| **Recharts** | Gráficos del dashboard ejecutivo |
| **Lucide React** | Iconografía |
| **react-hook-form + Zod** | Formularios con validación en español |
| **Context API + useReducer** | Estado global (Auth, Tickets, Toast) |
| **localStorage** | Persistencia de datos simulados (seed completo) |
| **BroadcastChannel API** | Sincronización en tiempo real entre pestañas (cartelera) |

---

## Instalación y arranque

```bash
npm install
npm run dev
# → http://localhost:5173
```

---

## Usuarios demo (contraseña: 123456)

| Correo | Rol | Acceso |
|---|---|---|
| `cliente@demo.com` | Cliente Final | `/cliente` |
| `sede@demo.com` | Responsable de sede (San Miguel) | `/sede` |
| `admin@demo.com` | Administrador | `/admin` |
| `empleado@demo.com` | Empleado (Taquilla/POS) | `/empleado` |

> **Si los roles no cargan correctamente:** el sistema detecta automáticamente el seed desactualizado y lo recarga al arrancar. Si persiste, abre el Administrador → Configuración → "Restablecer datos demo".

---

## Roles y permisos

| Rol | Rutas | Acciones |
|---|---|---|
| `cliente` | `/cliente/*` | Portal de autoservicio, tickets, reclamos, FAQ |
| `responsable_sede` | `/sede/*` | Ve solo su sede: personal y reclamos/quejas |
| `administrador` | `/admin/*` | Dashboard global, sedes, reclamos, usuarios, configuración |
| `empleado` | `/empleado/*` | **Taquilla/POS**: cartelera, venta de entradas, canje compras web, devoluciones, caja |

---

## Módulos

### Módulo 1 — Portal del Cliente
- Dashboard con resumen de tickets y acceso rápido
- **Reportar cobro no reflejado**: formulario con validaciones, conciliación automática (3–8 s), animación en vivo, QR emitido o reembolso
- Seguimiento de tickets con stepper visual
- Encuesta CSAT al cierre
- **Reportar cobro** (Libro de Reclamaciones Virtual): formulario con cascada departamento→ciudad→cine, adjunto de evidencia, consentimiento LOPD, constancia con número correlativo (LR-YYYY-000001), imprimible vía `@media print`
- Mis reclamaciones: lista con cuenta regresiva del plazo legal
- Base de Conocimiento / FAQ

### Módulo 2 — Panel del Responsable de Sede
- **Mi sede**: resumen con KPIs y gráficos Recharts
- **Personal**: tabla/cards del personal, solo lectura (funciones: Limpieza, Cajero/a, Portero/a, Dependiente de confitería, Colaborador multifuncional)
- **Reclamos y quejas**: bandeja con semáforo de plazo (RF-15), detalle, notas internas, respuesta formal RF-16 con modal, trazabilidad completa
- DNI y correo enmascarados (RNF-07)

### Módulo 3 — Panel del Administrador
- **Dashboard ejecutivo**: 10 KPIs (5 tickets + 5 reclamos), 6 gráficos Recharts, ranking de sedes, motivos frecuentes
- **Sedes**: búsqueda de sede, ficha con personal + reclamos + resumen colapsables
- **Reclamos**: vista global de todas las sedes, filtros, exportar CSV (RF-23)
- **Gestión de usuarios**: solo crea Responsables de sede con sedeId obligatorio; aviso si la sede ya tiene responsable activo
- **Salud del formulario**: verificación automática cada 30 s, historial, botón "Simular caída" (RNF-06, RF-20)
- **Configuración**: plazos de respuesta configurables (⚠ POR VERIFICAR en la norma vigente) + restablecer datos demo

### Módulo 4 — Taquilla / POS (Empleado) ✨ **NUEVO**
- **Inicio**: resumen del turno (ventas, boletos, efectivo, anulaciones), banner caja cerrada/abierta, accesos rápidos, próximas funciones con disponibilidad en vivo
- **Cartelera y horarios**: sincronización en vivo (BroadcastChannel + intervalo 30s), filtros película/formato/fecha/sala, chips de selección, disponibilidad en tiempo real, botón "Vender" directo al POS
- **Punto de venta (POS)**: stepper de 5 pasos
  1. **Función**: selección de película/horario con disponibilidad en vivo
  2. **Butacas**: mapa interactivo accesible por teclado (flechas, Enter/Espacio), butacas libres/ocupadas/bloqueadas/seleccionadas/accesibilidad, bloqueo temporal con countdown (3 min), máximo 10 butacas por venta
  3. **Tarifas y promociones**: asignación de tipo de entrada por butaca (General/Niño/Adulto mayor), validación de cupones/códigos, canje de puntos de lealtad, datos opcionales del cliente
  4. **Pago**: efectivo (con cálculo de vuelto), tarjeta (débito/crédito, últimos 4 dígitos, N° operación POS), billetera digital (Yape/Plin, código operación), pago mixto (efectivo + otro método)
  5. **Emisión**: comprobante con QR por boleto, impresión de entradas físicas (`@media print`), envío simulado por correo/SMS
- **Canje de compras web**: validación de código (escaneo simulado + manual), detalle de la compra con enmascaramiento de datos, cambio de estado Pendiente→Canjeada, QR de acceso, historial de canjes del turno
- **Cambios y devoluciones**: búsqueda por comprobante (serie-correlativo), detalle de venta, **autorización con PIN de supervisor** (demo: `1234`), motivos de anulación (técnico/error/función cancelada/cliente/otro), observación obligatoria, método de devolución, liberación automática de butacas, registro en movimientos de caja
- **Caja**: apertura con fondo inicial y desglose de denominaciones, resumen del turno (ventas/efectivo/tarjeta/billetera/boletos/anulaciones), movimientos en tabla (ventas/devoluciones/ingresos/retiros), cierre con conteo de efectivo + desglose, **semáforo de diferencia** (verde exacto, naranja <S/5, rojo >S/5), observación obligatoria si hay diferencia, historial de turnos anteriores, reporte imprimible (`@media print`), exportar CSV
- **Mis ventas del turno**: tabla responsive/cards, filtros (comprobante/DNI/película, estado, método de pago), paginación (10 por página), totales al pie (ventas/efectivo/tarjeta/billetera/boletos/anulaciones), exportar CSV

### Conciliación automática (interna, sin UI de configuración)
- Al crear un ticket pasa a "En Validación" y el motor consulta la pasarela simulada
- ~90% conciliado (QR emitido) · ~5% reembolso · ~5% revisión manual
- Motor interno mantenido en `conciliationService.ts`, sin pantalla de configuración

---

## Datos de demostración (seed v4)

| Dato | Cantidad |
|---|---|---|
| Tickets de cobros no reflejados | 40 |
| Sedes reales de Cineplanet | 8 (Lima, Callao, Arequipa, Cusco, Trujillo, Piura, Chiclayo) + 3 con boletería |
| Trabajadores por sede | 8–15 (88 en total) |
| Reclamos/quejas | 30 distribuidos en las 8 sedes |
| Usuarios demo | 4 (cliente, sede, admin, **empleado**) |
| Artículos FAQ | 15 |
| Películas ficticias | 20 + **6 en cartelera con funciones** |
| **Películas boletería** | **6** (con formatos 2D/3D/IMAX) |
| **Salas** | **10** (3 sedes × 2–4 salas c/u, configuración de filas/columnas/pasillos/butacas accesibilidad) |
| **Funciones activas** | **~60** (4 días de programación) |
| **Tarifas** | **9** (3 tipos × 3 formatos) |
| **Promociones** | **4** (% descuento, monto fijo, corporativa, cupón único) |
| **Socios lealtad** | **3** (con puntos disponibles) |
| **Compras web pendientes** | **8** (códigos WEB-010001..008) |
| **Turno histórico demo** | **1** (cerrado con movimientos) |

Para restablecer: **Admin → Configuración → Restablecer datos demo** o **Empleado → Inicio → Restablecer datos de taquilla**.

PIN de supervisor demo (para anulaciones): **1234**

---

## Estructura de carpetas (actualizada)

```
src/
├── assets/            logo.jpg
├── components/
│   ├── boleteria/     MapaSala (mapa interactivo accesible), QRCodeSVG (QR local sin servicios externos)
│   ├── layout/        Navbar, Sidebar, Topbar, UserMenu, LogoCineplanet, DecorativeBanner
│   ├── tickets/       ConciliacionAnimacion, EncuestaCsat, TicketStepper
│   └── ui/            Button, Badge, Modal, Toast, Spinner, Skeleton, Input, KpiCard, EmptyState
├── context/           AuthContext, TicketsContext, ToastContext, LayoutContext
├── data/              mockData, peliculas, sedes, sedesCatalogo, reclamosMock,
│                      boleteriaSeed (películas, salas, funciones, tarifas, promos, socios, compras web, turno demo, PIN supervisor)
├── pages/
│   ├── admin/         AdminLayout, DashboardPage, SedesPage, ReclamosGlobalPage,
│   │                  UsuariosPage, SaludFormularioPage, ConfiguracionPage
│   ├── auth/          LoginPage
│   ├── cliente/       ClienteLayout, ClienteDashboard, NuevoTicketPage, MisTicketsPage,
│   │                  DetalleTicketClientePage, FaqPage, MiPerfilPage,
│   │                  LibroReclamacionesPage, MisReclamacionesPage, DetalleReclamoClientePage
│   ├── empleado/      **EmpleadoLayout, InicioPage, CartelerapPage, PosPage, CanjePage,**
│   │                  **DevolucionesPage, CajaPage, MisVentasPage**
│   └── sede/          SedeLayout, MiSedePage, PersonalPage, ReclamosPage,
│                      DetalleReclamoSedePage
├── routes/            AppRouter, RutaProtegida
├── services/
│   ├── boleteria/     **seedBoleteriaService, peliculaService, butacaService, cajaService,**
│   │                  **ventaService, promoService, canjeService, anulacionService**
│   ├── authService, ticketService, conciliationService, kpiService,
│   │  faqService, reclamoService, sedeService, saludService,
│   │  usuarioService, storageService, storageBoleteria, seedService (v4)
├── types/             index.ts (todas las interfaces), boleteria.ts (15 interfaces de taquilla)
└── utils/             delay, format, sla, plazo, exportCsv, validators
```

---

## Características destacadas del módulo de boletería

### Accesibilidad (WCAG 2.1 AA)
- Mapa de butacas navegable por teclado (flechas, Enter/Espacio)
- `aria-label` descriptivo en cada butaca (fila, número, estado)
- `aria-pressed` para butacas seleccionadas
- `role="group"` en el mapa
- Colores con contraste suficiente + símbolos (✓×⊘♿) para distinguir estados

### Sincronización en tiempo real
- BroadcastChannel API: actualización automática entre pestañas/ventanas del mismo navegador
- Intervalo de 30 s para refrescar disponibilidad
- Indicador "En vivo · Última actualización: HH:MM:SS"

### Bloqueo temporal de butacas
- Al seleccionar butacas se bloquean durante 3 minutos (configurable)
- Countdown visual en segundos
- Si expira, las butacas se liberan automáticamente
- Evita venta duplicada entre empleados

### Seguridad y auditoría
- PIN de supervisor obligatorio para anulaciones (guardado como `****` en logs)
- Validación del PIN antes de enviar al servidor (doble capa)
- Enmascaramiento de DNI del cliente en canjes (RNF-07)
- Trazabilidad completa: empleadoId, turnoId, sedeId en cada operación

### UX optimizada
- Sin scroll horizontal de página (el mapa de sala tiene scroll interno solo si es muy ancho)
- Vista responsive: tabla en escritorio, cards en móvil
- Paginación (10 items por página)
- Filtros avanzados con chips de estado
- Exportar reportes a CSV con encoding UTF-8 BOM
- Reporte imprimible con `@media print`

---

## Preparación para backend real

Cada función en `src/services/` es `async` con delay artificial. Para conectar a una API real:
1. Reemplazar el cuerpo de las funciones por llamadas `fetch`/`axios`
2. Eliminar la dependencia de `storageService.ts` y `storageBoleteria.ts` en escrituras
3. Las firmas de función no cambian — el resto del frontend no requiere modificaciones
4. Para el QR, sustituir `QRCodeSVG.tsx` por una librería offline como `qrcode` o `qrcode.react`
5. Para el escaneo de QR en producción, integrar API de cámara (`getUserMedia`) o SDK de escáner físico

---

## Notas legales

- **Libro de Reclamaciones**: implementado según Ley N° 29571 (Código de Protección y Defensa del Consumidor del Perú). El plazo de respuesta de 15 días hábiles está marcado como **POR VERIFICAR** en la norma vigente.
- **Protección de datos**: consentimiento obligatorio, DNI y correo enmascarados en vistas de gestión (RNF-07, Ley N° 29733).
- **Datos del proveedor (RUC, domicilio)**: marcados como **POR CONFIRMAR** — deben completarse con los datos reales de Cineplex S.A. antes de producción.
- **Billeteras digitales (Yape, Plin)**: logos genéricos, sin uso de marcas registradas. En producción, seguir las guías de marca oficiales.

---

Proyecto de demostración — solo uso educativo e interno.

