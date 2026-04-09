import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { TripProvider } from './contexts/TripContext';
import Layout from './components/Layout';
import UpdateNotification from './components/UpdateNotification';
import ErrorBoundary from './components/ErrorBoundary';

const RoteiroPage = lazy(() => import('./pages/RoteiroPage'));
const FinanceiroPage = lazy(() => import('./pages/FinanceiroPage'));
const HistoriaPage = lazy(() => import('./pages/HistoriaPage'));
const CambioPage = lazy(() => import('./pages/CambioPage'));
const GerenciarViagemPage = lazy(() => import('./pages/GerenciarViagemPage'));

const PageFallback = () => (
  <div className="flex h-screen items-center justify-center text-slate-600">
    Carregando...
  </div>
);

function AppRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<PageFallback />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route index element={<Navigate to="/roteiro" replace />} />
          <Route path="/roteiro" element={<RoteiroPage />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route path="/historia" element={<HistoriaPage />} />
          <Route path="/cambio" element={<CambioPage />} />
          <Route path="/gerenciar" element={<GerenciarViagemPage />} />
          <Route path="*" element={<Navigate to="/roteiro" replace />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true
        }}
      >
        <TripProvider>
          <Layout>
            <AppRoutes />
          </Layout>
          <UpdateNotification />
        </TripProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
