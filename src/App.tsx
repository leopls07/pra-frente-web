import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { CorridasPage } from './pages/CorridasPage';
import { AbastecimentosPage } from './pages/AbastecimentosPage';
import { RelatoriosPage } from './pages/RelatoriosPage';
import { MetasPage } from './pages/MetasPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/esqueceu-senha" element={<ForgotPasswordPage />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/corridas" element={<CorridasPage />} />
          <Route path="/abastecimentos" element={<AbastecimentosPage />} />
          <Route path="/relatorios" element={<RelatoriosPage />} />
          <Route path="/metas" element={<MetasPage />} />
          <Route path="/configuracoes" element={<ConfiguracoesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
