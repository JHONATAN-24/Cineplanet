# Supabase — Cineplanet ServiceDesk

## 📦 Contenido de esta carpeta

| Archivo | Descripción | Estado |
|---------|-------------|--------|
| `schema.sql` | Schema completo de PostgreSQL (28 tablas, RLS, functions) | ✅ Listo |
| `seed.sql` | Datos demo (sedes, usuarios, FAQ, películas, tarifas) | ✅ Listo |
| `GUIA_DESPLIEGUE.md` | Guía paso a paso para ejecutar el schema | ✅ Listo |

## 🚀 Inicio rápido

### 1. Ejecutar schema

```sql
-- Copia y pega en SQL Editor de Supabase
-- https://fnhmrfchpbfiwzahvjog.supabase.co/project/default/sql
```

Pega el contenido de `schema.sql` y haz clic en **Run**.

### 2. Cargar datos demo

Pega el contenido de `seed.sql` en una nueva query y haz clic en **Run**.

### 3. Crear usuarios en Auth

Ve a **Authentication → Users** y crea:

- cliente@demo.com / 123456
- sede@demo.com / 123456
- admin@demo.com / 123456
- empleado@demo.com / 123456

Luego vincula los `auth_user_id` con la query del paso 4 de `GUIA_DESPLIEGUE.md`.

## 📊 Schema generado

### Módulos implementados:

**1. Gestión de usuarios y sedes** (5 tablas)
- usuarios, sedes, trabajadores
- Roles: cliente, responsable_sede, administrador, empleado

**2. Tickets de cobros no reflejados** (5 tablas)
- tickets, conciliaciones, historial, logs, encuestas
- Estados: Registrado → En Validación → Conciliado/Reembolsado → Cerrado

**3. Libro de Reclamaciones** (4 tablas)
- reclamos, respuestas, historial, motivos
- Correlativo: LR-YYYY-000001
- Plazo legal: 15 días hábiles

**4. Boletería / Taquilla** (14 tablas)
- Películas, salas, funciones, butacas
- Ventas, pagos, comprobantes, anulaciones
- Caja: apertura, cierre, movimientos

**5. FAQ y configuración** (3 tablas)
- articulos_faq, config_plazos, verificaciones_formulario

**Total: 28 tablas + 9 tipos enum + 4 functions**

## 🔐 Seguridad (RLS)

Todas las tablas tienen Row Level Security habilitado:

- **Cliente:** solo ve sus tickets y reclamos
- **Responsable sede:** solo ve su sede
- **Empleado:** gestiona ventas de su turno
- **Admin:** acceso completo

## 🎯 Próximos pasos

1. Ejecutar `schema.sql` y `seed.sql`
2. Crear usuarios en Auth
3. Migrar servicios de `localStorage` a Supabase
4. Implementar Realtime para butacas
5. Configurar Storage para evidencias

Ver `GUIA_DESPLIEGUE.md` para instrucciones detalladas.
