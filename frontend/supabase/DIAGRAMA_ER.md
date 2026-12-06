# Diagrama Entidad-Relación — Supabase Schema

## Vista general del schema

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           USUARIOS Y SEDES                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌────────────┐         ┌──────────┐         ┌──────────────┐          │
│  │  usuarios  │────────→│  sedes   │←────────│ trabajadores │          │
│  │            │  sede_id│          │ sede_id │              │          │
│  │  - rol     │         │  - nombre│         │  - funcion   │          │
│  │  - activo  │         │  - activo│         │  - turno     │          │
│  └────────────┘         └──────────┘         └──────────────┘          │
│        │                      │                                         │
│        │ auth_user_id         │                                         │
│        ↓                      ↓                                         │
│  auth.users            ┌─────────────┐                                 │
│  (Supabase Auth)       │   TICKETS   │                                 │
│                        │   RECLAMOS  │                                 │
│                        │   VENTAS    │                                 │
│                        └─────────────┘                                 │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                    TICKETS (COBROS NO REFLEJADOS)                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────┐    1    ┌─────────────────┐                              │
│  │ usuarios │←────────│    tickets      │                              │
│  │          │cliente_id│                 │                              │
│  │          │         │  - correlativo  │                              │
│  │          │         │  - estado       │                              │
│  └──────────┘         │  - prioridad    │                              │
│                       │  - monto        │                              │
│                       └─────────────────┘                              │
│                              │                                          │
│                       ┌──────┴──────┬──────────┬──────────┐            │
│                       │             │          │          │            │
│                       ↓             ↓          ↓          ↓            │
│              ┌──────────────┐ ┌─────────┐ ┌─────┐ ┌──────────┐        │
│              │conciliaciones│ │historial│ │ logs│ │encuestas │        │
│              │              │ │_estados │ │audit│ │_satisfac.│        │
│              │  - resultado │ │_ticket  │ │_tick│ │          │        │
│              │  - codigo_qr │ │         │ │et   │ │  - CSAT  │        │
│              └──────────────┘ └─────────┘ └─────┘ └──────────┘        │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                 LIBRO DE RECLAMACIONES (LEY 29571)                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────┐         ┌─────────────────┐    1    ┌──────────────┐    │
│  │  sedes   │←────────│    reclamos     │←────────│motivos_recl. │    │
│  │          │ sede_id │                 │motivo_id│              │    │
│  │          │         │  - correlativo  │         │  - descripci.│    │
│  │          │         │  - tipo         │         └──────────────┘    │
│  │          │         │  - estado       │                              │
│  └──────────┘         │  - fecha_limite │                              │
│                       └─────────────────┘                              │
│                              │                                          │
│                       ┌──────┴──────┐                                  │
│                       │             │                                  │
│                       ↓             ↓                                  │
│              ┌──────────────┐ ┌─────────────┐                          │
│              │  respuestas  │ │  historial  │                          │
│              │  _reclamo    │ │  _estados   │                          │
│              │              │ │  _reclamo   │                          │
│              │  - texto     │ │             │                          │
│              │  - acciones  │ │  - es_nota_ │                          │
│              │  - resultado │ │    interna  │                          │
│              └──────────────┘ └─────────────┘                          │
│                                                                         │
│  Storage bucket:  evidencias-reclamos                                  │
│                   ↑                                                    │
│                   └── evidencia_url (reclamos)                         │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                      BOLETERÍA / TAQUILLA (POS)                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌────────────────┐    1    ┌──────────┐    1    ┌──────────┐         │
│  │peliculas_bolet.│←────────│funciones │←────────│  salas   │         │
│  │                │pelicu_id│          │sala_id  │          │         │
│  │  - formatos    │         │  - formato│        │  - filas │         │
│  │  - duracion    │         │  - idioma │        │  - col.  │         │
│  │  - clasificac. │         │  - butacas│        │  - capac.│         │
│  └────────────────┘         │    _ocup. │        └──────────┘         │
│                             └──────────┘               │               │
│                                   │                    │ sede_id       │
│                                   │                    ↓               │
│                                   │              ┌──────────┐          │
│                                   │              │  sedes   │          │
│                                   │              └──────────┘          │
│                                   ↓                                    │
│                        ┌─────────────────┐                             │
│                        │bloqueos_butacas │                             │
│                        │                 │                             │
│                        │  - sesion_id    │                             │
│                        │  - expira       │                             │
│                        └─────────────────┘                             │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                        VENTAS Y CAJA                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────┐    1    ┌──────────┐    1    ┌──────────┐            │
│  │turnos_caja  │←────────│  ventas  │←────────│funciones │            │
│  │             │turno_id │          │func_id  │          │            │
│  │  - empleado │         │  - estado│         └──────────┘            │
│  │  - fondo_   │         │  - total │                                  │
│  │    inicial  │         │  - desc. │                                  │
│  │  - estado   │         └──────────┘                                  │
│  └─────────────┘               │                                       │
│        │                ┌──────┴─────┬─────────┬────────┐              │
│        │                │            │         │        │              │
│        ↓                ↓            ↓         ↓        ↓              │
│  ┌─────────────┐  ┌─────────┐ ┌──────┐ ┌───────────┐ ┌──────────┐    │
│  │movimientos_ │  │detalles_│ │ pagos│ │comprob.   │ │anulac.   │    │
│  │   caja      │  │  venta  │ │      │ │           │ │          │    │
│  │             │  │         │ │      │ │  - serie  │ │  - motivo│    │
│  │  - tipo     │  │  - QR   │ │  - 💳│ │  - correl.│ │  - PIN   │    │
│  │  - metodo   │  │  - buta-│ │  - 💵│ └───────────┘ │  superv. │    │
│  │  - monto    │  │    ca_id│ │  - 📱│               └──────────┘    │
│  └─────────────┘  └─────────┘ └──────┘                                │
│                                                                         │
│  Tablas auxiliares:                                                    │
│  ┌─────────┐  ┌────────────┐  ┌──────────────┐  ┌─────────────┐      │
│  │tarifas  │  │promociones │  │socios_lealtad│  │compras_web  │      │
│  │         │  │            │  │              │  │             │      │
│  │  - tipo │  │  - codigo  │  │  - puntos    │  │  - codigo   │      │
│  │  - forma│  │  - valor   │  │  - dni       │  │  - estado   │      │
│  │    to   │  │  - vigencia│  │              │  │  - butacas  │      │
│  └─────────┘  └────────────┘  └──────────────┘  └─────────────┘      │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                      FAQ Y CONFIGURACIÓN                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌────────────────────┐       │
│  │articulos_faq │    │config_plazos │    │verificaciones_     │       │
│  │              │    │              │    │  formulario        │       │
│  │  - categoria │    │  - dias_hab. │    │                    │       │
│  │  - tags[]    │    │    _respuesta│    │  - estado          │       │
│  │  - vistas    │    │  - dias_hab. │    │  - mensaje         │       │
│  │  - util      │    │    _alerta   │    │  - duracion_ms     │       │
│  └──────────────┘    └──────────────┘    └────────────────────┘       │
│                                                                         │
│  ┌──────────────┐                                                      │
│  │  contadores  │  ← Para generar correlativos automáticos            │
│  │              │                                                      │
│  │  - reclamos  │    function: generar_correlativo_reclamo()          │
│  │  - comproban.│    function: generar_correlativo_ticket()           │
│  └──────────────┘                                                      │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Relaciones principales

### 1️⃣ Usuario → Sesión
```
usuarios.auth_user_id → auth.users.id (Supabase Auth)
```

### 2️⃣ Usuario → Sede
```
usuarios.sede_id → sedes.id
trabajadores.sede_id → sedes.id
```

### 3️⃣ Ticket → Cliente
```
tickets.cliente_id → usuarios.id
```

### 4️⃣ Reclamo → Sede
```
reclamos.sede_id → sedes.id
reclamos.motivo_id → motivos_reclamo.id
```

### 5️⃣ Función → Película + Sala
```
funciones.pelicula_id → peliculas_boleteria.id
funciones.sala_id → salas.id
salas.sede_id → sedes.id
```

### 6️⃣ Venta → Turno + Función
```
ventas.turno_id → turnos_caja.id
ventas.funcion_id → funciones.id
detalles_venta.venta_id → ventas.id
pagos.venta_id → ventas.id
comprobantes.venta_id → ventas.id
```

## Tipos Enum principales

```typescript
// Roles del sistema
rol_usuario: 'cliente' | 'responsable_sede' | 'administrador' | 'empleado'

// Estados de tickets
estado_incidencia: 'Registrado' | 'En Validación' | 'Conciliado' | 
                   'Reembolsado' | 'Cerrado' | 'Escalado'

// Estados de reclamos
estado_reclamo: 'Registrado' | 'En atención' | 'Respondido' | 'Cerrado'

// Formatos de función
formato_funcion: '2D' | '3D' | 'IMAX'

// Tipos de entrada
tipo_entrada: 'General' | 'Niño' | 'Adulto mayor'

// Métodos de pago
metodo_pago: 'efectivo' | 'tarjeta' | 'billetera'
```

## Functions SQL disponibles

| Function | Retorna | Uso |
|----------|---------|-----|
| `generar_correlativo_reclamo()` | TEXT | `LR-YYYY-000001` |
| `generar_correlativo_ticket()` | TEXT | `TKT-YYYYMMDD-0001` |
| `calcular_fecha_limite(fecha_base)` | TIMESTAMPTZ | +15 días hábiles |
| `enmascarar_dni(dni)` | TEXT | `12****67` |
| `actualizar_fecha_actualizacion()` | TRIGGER | Auto-update timestamp |

## Índices creados

Todos los campos clave tienen índices para optimizar consultas:

- **usuarios**: correo, rol, sede_id
- **tickets**: cliente_id, estado, prioridad, fecha_creacion
- **reclamos**: sede_id, estado, fecha_registro
- **funciones**: sede_id, fecha_hora, pelicula_id
- **ventas**: turno_id, fecha
- **movimientos_caja**: turno_id

## Triggers activos

- **usuarios.fecha_actualizacion** → auto-update en UPDATE
- **tickets.fecha_actualizacion** → auto-update en UPDATE

## Total del schema

- **28 tablas**
- **9 tipos enum**
- **4 functions SQL**
- **2 triggers**
- **~40 índices**
- **~35 políticas RLS**
