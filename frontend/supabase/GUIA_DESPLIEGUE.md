# Guía de Despliegue — Supabase + Cineplanet

## Paso 1: Ejecutar el schema en Supabase

1. Ve a [supabase.com](https://supabase.com) → tu proyecto
2. En el menú izquierdo: **SQL Editor**
3. Haz clic en **New query**
4. Copia y pega el contenido de `supabase/schema.sql`
5. Haz clic en **Run** (▶)
6. Deberías ver: `Success. No rows returned`

## Paso 2: Cargar los datos demo (seed)

1. Abre una nueva query en el SQL Editor
2. Pega el contenido de `supabase/seed.sql`
3. Haz clic en **Run**

## Paso 3: Crear usuarios demo en Supabase Auth

Los 4 usuarios demo deben crearse en Supabase Auth para poder hacer login:

1. Ve a **Authentication → Users**
2. Haz clic en **Add user → Create new user**
3. Crea los siguientes usuarios (email + password):

| Email | Password | Rol |
|-------|----------|-----|
| cliente@demo.com | 123456 | cliente |
| sede@demo.com | 123456 | responsable_sede |
| admin@demo.com | 123456 | administrador |
| empleado@demo.com | 123456 | empleado |

4. Después de crearlos, ejecuta esta query para vincular los auth_user_id:

```sql
-- Ejecutar después de crear los usuarios en Auth
-- Reemplaza los UUIDs con los IDs reales que genera Supabase Auth
-- Los encuentras en Authentication → Users → columna "UID"

UPDATE usuarios SET auth_user_id = 'UUID-DEL-CLIENTE-AUTH' WHERE correo = 'cliente@demo.com';
UPDATE usuarios SET auth_user_id = 'UUID-DE-SEDE-AUTH' WHERE correo = 'sede@demo.com';
UPDATE usuarios SET auth_user_id = 'UUID-DE-ADMIN-AUTH' WHERE correo = 'admin@demo.com';
UPDATE usuarios SET auth_user_id = 'UUID-DE-EMPLEADO-AUTH' WHERE correo = 'empleado@demo.com';
```

## Paso 4: Configurar el storage para evidencias

1. Ve a **Storage** en el menú izquierdo
2. Haz clic en **New bucket**
3. Nombre: `evidencias-reclamos`
4. Marcar: **Public bucket** → NO (privado)
5. Clic en **Create bucket**
6. En la pestaña **Policies**, añade:

```sql
-- Permitir a usuarios autenticados subir evidencias
CREATE POLICY "Usuarios autenticados pueden subir evidencias"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'evidencias-reclamos');

-- Permitir leer sus propias evidencias
CREATE POLICY "Usuarios leen sus evidencias"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'evidencias-reclamos');
```

## Paso 5: Verificar la conexión

Arranca el proyecto y verifica que se conecte:

```bash
npm run dev
```

Abre la consola del navegador y busca errores de conexión a Supabase.

## Paso 6: Migrar los servicios

Los servicios están listos para ser migrados. El archivo de ejemplo es:
`src/services/authService.supabase.ts`

Para activar la migración completa:

1. Renombra `src/services/authService.ts` → `src/services/authService.localStorage.ts`
2. Renombra `src/services/authService.supabase.ts` → `src/services/authService.ts`
3. Repite el proceso para los demás servicios cuando estés listo

## Estructura de archivos generados

```
supabase/
├── schema.sql          ← Tablas, tipos, RLS, functions, triggers
├── seed.sql            ← Datos demo
└── GUIA_DESPLIEGUE.md  ← Esta guía

src/
├── lib/
│   ├── supabaseClient.ts    ← Cliente de Supabase configurado
│   └── database.types.ts    ← Tipos TypeScript del schema
├── services/
│   └── authService.supabase.ts  ← Auth migrado a Supabase
└── ...

.env.local         ← Credenciales (no subir a git) ✅
.env.example       ← Plantilla de variables de entorno
```

## Generar tipos automáticamente (recomendado en producción)

Una vez que el schema esté en producción, puedes generar los tipos exactos:

```bash
# Instalar CLI de Supabase
npm install -g supabase

# Generar tipos
npx supabase gen types typescript \
  --project-id fnhmrfchpbfiwzahvjog \
  > src/lib/database.types.ts
```

Esto reemplaza el archivo `database.types.ts` con tipos 100% sincronizados con tu base de datos real.

## Funcionalidades de Supabase que aprovecha este proyecto

| Funcionalidad | Uso en el proyecto |
|---|---|
| **Auth** | Login/logout, sesiones JWT, roles |
| **Database (PostgreSQL)** | Todas las entidades (tickets, reclamos, ventas, etc.) |
| **Row Level Security** | Acceso por rol (cliente solo sus tickets, etc.) |
| **Realtime** | Disponibilidad de butacas en tiempo real |
| **Storage** | Evidencias de reclamos (imágenes adjuntas) |
| **Functions (SQL)** | Generación de correlativos, fechas límite |
| **Edge Functions** | Motor de conciliación, envío de emails (futuro) |
