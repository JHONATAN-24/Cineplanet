# Cineplanet ServiceDesk

> Mesa de Servicios ITIL 4 + Libro de Reclamaciones Virtual — Cineplex S.A. / Cineplanet (Perú)

---

## Descripción del problema

El cliente paga con tarjeta, el dinero se debita, pero no se emite la entrada digital ni el código QR. El reclamo se atendía manualmente con altos tiempos de resolución. Esta plataforma incluye además el Libro de Reclamaciones Virtual con cumplimiento legal (Ley N° 29571).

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

> **Si los roles no cargan correctamente:** el sistema detecta automáticamente el seed desactualizado y lo recarga al arrancar. Si persiste, abre el Administrador → Configuración → "Restablecer datos demo".

---

## Roles y permisos

| Rol | Rutas | Acciones |
|---|---|---|
| `cliente` | `/cliente/*` | Portal de autoservicio, tickets, reclamos, FAQ |
| `responsable_sede` | `/sede/*` | Ve solo su sede: personal y reclamos/quejas |
| `administrador` | `/admin/*` | Dashboard global, sedes, reclamos, usuarios, configuración |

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

### Conciliación automática (interna, sin UI de configuración)
- Al crear un ticket pasa a "En Validación" y el motor consulta la pasarela simulada
- ~90% conciliado (QR emitido) · ~5% reembolso · ~5% revisión manual
- Motor interno mantenido en `conciliationService.ts`, sin pantalla de configuración

---

## Datos de demostración (seed v3)

| Dato | Cantidad |
|---|---|
| Tickets de cobros no reflejados | 40 |
| Sedes reales de Cineplanet | 8 (Lima, Callao, Arequipa, Cusco, Trujillo, Piura, Chiclayo) |
| Trabajadores por sede | 8–15 (88 en total) |
| Reclamos/quejas | 30 distribuidos en las 8 sedes |
| Usuarios demo | 3 (cliente, sede, admin) |
| Artículos FAQ | 15 |
| Películas ficticias | 20 |

Para restablecer: **Admin → Configuración → Restablecer datos demo**.

---

## Estructura de carpetas

```
src/
├── assets/            logo.jpg
├── components/
│   ├── layout/        Navbar, Sidebar, Topbar, UserMenu, LogoCineplanet, DecorativeBanner
│   ├── tickets/       ConciliacionAnimacion, EncuestaCsat, TicketStepper
│   └── ui/            Button, Badge, Modal, Toast, Spinner, Skeleton, Input, KpiCard, EmptyState
├── context/           AuthContext, TicketsContext, ToastContext, LayoutContext
├── data/              mockData, peliculas, sedes, sedesCatalogo, reclamosMock
├── pages/
│   ├── admin/         AdminLayout, DashboardPage, SedesPage, ReclamosGlobalPage,
│   │                  UsuariosPage, SaludFormularioPage, ConfiguracionPage
│   ├── auth/          LoginPage
│   ├── cliente/       ClienteLayout, ClienteDashboard, NuevoTicketPage, MisTicketsPage,
│   │                  DetalleTicketClientePage, FaqPage, MiPerfilPage,
│   │                  LibroReclamacionesPage, MisReclamacionesPage, DetalleReclamoClientePage
│   └── sede/          SedeLayout, MiSedePage, PersonalPage, ReclamosPage,
│                      DetalleReclamoSedePage
├── routes/            AppRouter, RutaProtegida
├── services/          authService, ticketService, conciliationService, kpiService,
│                      faqService, reclamoService, sedeService, saludService,
│                      usuarioService, storageService, seedService
├── types/             index.ts (todas las interfaces)
└── utils/             delay, format, sla, plazo, exportCsv, validators
```

---

## Preparación para backend real

Cada función en `src/services/` es `async` con delay artificial. Para conectar a una API real:
1. Reemplazar el cuerpo de las funciones por llamadas `fetch`/`axios`
2. Eliminar la dependencia de `storageService.ts` en escrituras
3. Las firmas de función no cambian — el resto del frontend no requiere modificaciones

---

## Notas legales

- **Libro de Reclamaciones**: implementado según Ley N° 29571 (Código de Protección y Defensa del Consumidor del Perú). El plazo de respuesta de 15 días hábiles está marcado como **POR VERIFICAR** en la norma vigente.
- **Protección de datos**: consentimiento obligatorio, DNI y correo enmascarados en vistas de gestión (RNF-07, Ley N° 29733).
- **Datos del proveedor (RUC, domicilio)**: marcados como **POR CONFIRMAR** — deben completarse con los datos reales de Cineplex S.A. antes de producción.

---

Proyecto de demostración — solo uso educativo e interno.
