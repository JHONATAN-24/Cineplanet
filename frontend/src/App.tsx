// ============================================================
// App.tsx — Raíz de la aplicación
// ============================================================
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TicketsProvider } from './context/TicketsContext';
import { ToastProvider } from './context/ToastContext';
import { ReportesProvider } from './context/ReportesContext';
import { inicializarSeed } from './services/seedService';
import AppRouter from './routes/AppRouter';

// Cargar seed en localStorage (solo la primera vez)
inicializarSeed();

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <TicketsProvider>
            <ReportesProvider>
              <AppRouter />
            </ReportesProvider>
          </TicketsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
