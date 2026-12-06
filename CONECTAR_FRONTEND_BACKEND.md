# 🔌 Conectar Frontend con Backend

Guía para reemplazar los servicios de `localStorage` del frontend con llamadas HTTP al backend.

---

## 📋 Resumen

Actualmente el frontend usa `localStorage` para almacenar datos. Vamos a:

1. ✅ Crear un cliente HTTP (axios)
2. ✅ Reescribir los servicios para usar el backend
3. ✅ Actualizar el contexto de autenticación
4. ✅ Configurar interceptores para JWT

---

## Paso 1: Instalar axios en el frontend

```bash
cd c:\Users\Piero\Documents\Gestion de TI\Cineplanet
npm install axios
```

---

## Paso 2: Crear cliente HTTP

Crea `src/lib/apiClient.ts`:

```typescript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para añadir JWT automáticamente
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores 401 (token expirado)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado, limpiar localStorage y redirigir a login
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

---

## Paso 3: Actualizar `.env.local` del frontend

Añade la URL del backend:

```env
VITE_API_URL=http://localhost:3000/api
VITE_SUPABASE_URL=https://fnhmrfchpbfiwzahvjog.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Paso 4: Reescribir `authService.ts`

Reemplaza `src/services/authService.ts` con:

```typescript
import type { LoginCredenciales, SesionActiva, Usuario } from '../types';
import { apiClient } from '../lib/apiClient';

export async function loginService(credenciales: LoginCredenciales): Promise<SesionActiva> {
  const { data } = await apiClient.post('/auth/login', credenciales);
  
  if (!data.ok) {
    throw new Error(data.message || 'Error al iniciar sesión');
  }

  // Guardar token en localStorage
  localStorage.setItem('token', data.data.token);
  localStorage.setItem('usuario', JSON.stringify(data.data.usuario));

  return {
    usuario: data.data.usuario,
    token: data.data.token,
    expiracion: data.data.expiracion,
  };
}

export async function logoutService(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }
}

export async function obtenerSesionActiva(): Promise<SesionActiva | null> {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const { data } = await apiClient.get('/auth/sesion');
    if (data.ok) {
      return {
        usuario: data.data.usuario,
        token: data.data.token,
        expiracion: data.data.expiracion,
      };
    }
  } catch (error) {
    console.error('Error al obtener sesión:', error);
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }

  return null;
}

export async function registrarCliente(datos: {
  nombre: string;
  correo: string;
  password: string;
  telefono?: string;
}): Promise<Usuario> {
  const { data } = await apiClient.post('/auth/registro', datos);
  
  if (!data.ok) {
    throw new Error(data.message || 'Error al registrar usuario');
  }

  return data.data;
}
```

---

## Paso 5: Reescribir `ticketService.ts`

Reemplaza `src/services/ticketService.ts` con:

```typescript
import type { Incidencia, EstadoIncidencia, FiltrosBandeja, EncuestaSatisfaccion } from '../types';
import { apiClient } from '../lib/apiClient';

export async function listarTickets(): Promise<Incidencia[]> {
  const { data } = await apiClient.get('/tickets');
  return data.ok ? data.data.items : [];
}

export async function obtenerTicket(id: string): Promise<Incidencia | null> {
  try {
    const { data } = await apiClient.get(`/tickets/${id}`);
    return data.ok ? data.data : null;
  } catch (error) {
    return null;
  }
}

export async function listarTicketsPorCliente(clienteId: string): Promise<Incidencia[]> {
  const { data } = await apiClient.get('/tickets', {
    params: { clienteId }
  });
  return data.ok ? data.data.items : [];
}

export async function listarTicketsFiltrados(
  filtros: FiltrosBandeja
): Promise<{ items: Incidencia[]; total: number }> {
  const { data } = await apiClient.get('/tickets', { params: filtros });
  return data.ok ? data.data : { items: [], total: 0 };
}

export async function crearTicket(ticketParcial: Omit<
  Incidencia,
  'id' | 'fechaCreacion' | 'fechaActualizacion' | 'historial' | 'logsAuditoria' | 'slaVencido'
>): Promise<Incidencia> {
  const { data } = await apiClient.post('/tickets', ticketParcial);
  
  if (!data.ok) {
    throw new Error(data.message || 'Error al crear el ticket');
  }

  return data.data;
}

export async function cambiarEstadoTicket(
  ticketId: string,
  nuevoEstado: EstadoIncidencia,
  operadorId: string,
  operadorNombre: string,
  comentario?: string
): Promise<Incidencia> {
  const { data } = await apiClient.patch(`/tickets/${ticketId}/estado`, {
    estado: nuevoEstado,
    comentario,
  });

  if (!data.ok) {
    throw new Error(data.message || 'Error al cambiar el estado');
  }

  return data.data;
}

export async function guardarEncuesta(
  ticketId: string,
  encuesta: Omit<EncuestaSatisfaccion, 'id' | 'ticketId' | 'usuarioId' | 'fecha'>
): Promise<Incidencia> {
  const { data } = await apiClient.post(`/tickets/${ticketId}/encuesta`, encuesta);

  if (!data.ok) {
    throw new Error(data.message || 'Error al guardar la encuesta');
  }

  return data.data;
}

// Las demás funciones se mantienen igual pero usando apiClient
```

---

## Paso 6: Reescribir `reclamoService.ts`

Similar al anterior, pero con endpoints `/api/reclamos`:

```typescript
import type { Reclamo, FiltrosReclamo } from '../types';
import { apiClient } from '../lib/apiClient';

export async function listarReclamos(): Promise<Reclamo[]> {
  const { data } = await apiClient.get('/reclamos');
  return data.ok ? data.data.items : [];
}

export async function obtenerReclamo(id: string): Promise<Reclamo | null> {
  try {
    const { data } = await apiClient.get(`/reclamos/${id}`);
    return data.ok ? data.data : null;
  } catch (error) {
    return null;
  }
}

export async function listarReclamosFiltrados(
  filtros: FiltrosReclamo
): Promise<{ items: Reclamo[]; total: number }> {
  const { data } = await apiClient.get('/reclamos', { params: filtros });
  return data.ok ? data.data : { items: [], total: 0 };
}

export async function listarReclamosPorCliente(correo: string): Promise<Reclamo[]> {
  const { data } = await apiClient.get('/reclamos/mis-reclamos');
  return data.ok ? data.data.items : [];
}

export async function crearReclamo(reclamoParcial: any): Promise<Reclamo> {
  const { data } = await apiClient.post('/reclamos', reclamoParcial);
  
  if (!data.ok) {
    throw new Error(data.message || 'Error al crear el reclamo');
  }

  return data.data;
}

export async function cambiarEstadoReclamo(
  reclamoId: string,
  nuevoEstado: string,
  comentario?: string
): Promise<Reclamo> {
  const { data } = await apiClient.patch(`/reclamos/${reclamoId}/estado`, {
    estado: nuevoEstado,
    comentario,
  });

  if (!data.ok) {
    throw new Error(data.message || 'Error al cambiar el estado');
  }

  return data.data;
}

export async function responderReclamo(
  reclamoId: string,
  respuesta: {
    texto: string;
    resultado: 'Resuelto' | 'No resuelto';
    accionesTomadas: string;
  }
): Promise<Reclamo> {
  const { data } = await apiClient.post(`/reclamos/${reclamoId}/respuesta`, respuesta);

  if (!data.ok) {
    throw new Error(data.message || 'Error al responder el reclamo');
  }

  return data.data;
}
```

---

## Paso 7: Actualizar `faqService.ts`

```typescript
import type { ArticuloFAQ } from '../types';
import { apiClient } from '../lib/apiClient';

export async function listarFaqs(): Promise<ArticuloFAQ[]> {
  const { data } = await apiClient.get('/faq');
  return data.ok ? data.data : [];
}

export async function obtenerFaq(id: string): Promise<ArticuloFAQ | null> {
  try {
    const { data } = await apiClient.get(`/faq/${id}`);
    return data.ok ? data.data : null;
  } catch (error) {
    return null;
  }
}

export async function buscarFaqs(query: string): Promise<ArticuloFAQ[]> {
  const { data } = await apiClient.get('/faq/buscar', {
    params: { q: query }
  });
  return data.ok ? data.data : [];
}

export async function marcarUtil(id: string): Promise<void> {
  await apiClient.post(`/faq/${id}/util`);
}
```

---

## Paso 8: Actualizar `kpiService.ts`

```typescript
import type { KpiData, DataPoint } from '../types';
import { apiClient } from '../lib/apiClient';

export async function obtenerKpis(): Promise<KpiData> {
  const { data } = await apiClient.get('/kpi');
  return data.ok ? data.data : {} as KpiData;
}

export async function seriesMttrSemanal(): Promise<DataPoint[]> {
  const { data } = await apiClient.get('/kpi/mttr');
  return data.ok ? data.data : [];
}

export async function distribucionEstados(): Promise<any[]> {
  const { data } = await apiClient.get('/kpi/estados');
  return data.ok ? data.data : [];
}

export async function distribucionPasarela(): Promise<any[]> {
  const { data } = await apiClient.get('/kpi/pasarelas');
  return data.ok ? data.data : [];
}

export async function seriesCsatMensual(): Promise<DataPoint[]> {
  const { data } = await apiClient.get('/kpi/csat');
  return data.ok ? data.data : [];
}

export async function volumenTicketsDiario(): Promise<DataPoint[]> {
  const { data } = await apiClient.get('/kpi/volumen');
  return data.ok ? data.data : [];
}

export async function obtenerComparativo(): Promise<any[]> {
  const { data } = await apiClient.get('/kpi/comparativo');
  return data.ok ? data.data : [];
}
```

---

## Paso 9: Actualizar el `AuthContext`

En `src/context/AuthContext.tsx`, reemplaza las llamadas a `storageService` por las nuevas funciones de `authService`:

```typescript
// Importar las funciones actualizadas
import {
  loginService,
  logoutService,
  obtenerSesionActiva,
  registrarCliente,
} from '../services/authService';

// El resto del código del contexto se mantiene igual
// Solo cambia que ahora usa las funciones que llaman al backend
```

---

## Paso 10: Eliminar dependencia de `storageService`

Una vez que todos los servicios usen `apiClient`, puedes:

1. Renombrar `storageService.ts` a `storageService.old.ts` (como backup)
2. Renombrar `seedService.ts` a `seedService.old.ts`
3. Los datos ahora vienen directamente de Supabase vía backend

---

## 🚀 Probar la Integración

### 1. Arrancar el backend
```bash
cd backend
npm run dev
```

### 2. Arrancar el frontend
```bash
cd c:\Users\Piero\Documents\Gestion de TI\Cineplanet
npm run dev
```

### 3. Hacer login
1. Abre `http://localhost:5173`
2. Usa `cliente@demo.com` / `123456`
3. Si todo funciona, verás el dashboard del cliente

### 4. Verificar en Network tab
Abre las DevTools del navegador → pestaña **Network**:
- Deberías ver requests a `http://localhost:3000/api/...`
- Status 200 en los requests exitosos
- Headers con `Authorization: Bearer ...`

---

## 🐛 Troubleshooting

### Error: "Network Error"
**Causa:** El backend no está corriendo  
**Solución:** Ejecuta `npm run dev` en la carpeta `backend/`

### Error: "CORS policy"
**Causa:** El frontend no está en la lista de orígenes permitidos  
**Solución:** Verifica que `CORS_ORIGIN` en `.env` del backend sea `http://localhost:5173`

### Error: "401 Unauthorized"
**Causa:** Token inválido o expirado  
**Solución:** Vuelve a hacer login

### Error: "Cannot read property 'data' of undefined"
**Causa:** El backend no retorna la estructura esperada  
**Solución:** Verifica que el backend esté usando la última versión de los controladores

---

## ✅ Checklist de Migración

- [ ] Instalar axios en frontend
- [ ] Crear `apiClient.ts` con interceptores
- [ ] Añadir `VITE_API_URL` a `.env.local`
- [ ] Reescribir `authService.ts`
- [ ] Reescribir `ticketService.ts`
- [ ] Reescribir `reclamoService.ts`
- [ ] Reescribir `faqService.ts`
- [ ] Reescribir `kpiService.ts`
- [ ] Reescribir servicios de boletería
- [ ] Actualizar `AuthContext.tsx`
- [ ] Probar login en frontend
- [ ] Probar creación de ticket
- [ ] Probar creación de reclamo
- [ ] Verificar que los KPIs se cargan desde backend
- [ ] Renombrar archivos old de `storageService` y `seedService`

---

## 🎯 Resultado Final

Después de completar estos pasos:

✅ Frontend se conecta al backend vía HTTP  
✅ Autenticación con JWT tokens reales  
✅ Datos en PostgreSQL (Supabase)  
✅ RLS protege los datos por rol  
✅ No más dependencia de localStorage  
✅ Sistema listo para producción  

**Próximo paso:** Desplegar ambos (frontend + backend) en servicios como Vercel, Railway, o Render.
