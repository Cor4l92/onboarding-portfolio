import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import { Home } from "./pages/Home";
import { Landing } from "./pages/Landing";
import { Checklist } from "./pages/Checklist";
import { Guias } from "./pages/Guias";
import { Login } from "./pages/Login";
import { Handoff } from "./pages/Handoff";
import { Historico } from "./pages/Historico";
import { ClienteDetalhe } from "./pages/ClienteDetalhe";
import { ViewExterno } from "./pages/ViewExterno";
import { AppLayout } from "./components/AppLayout";
import { ThemeProvider } from "./components/ThemeProvider";
import { useAuth } from "./hooks/useAuth";

/** Protege a rota: exige sessão e, opcionalmente, a permissão da página. */
function RequireAuth({ children, page }: { children: ReactNode; page?: string }) {
  const { session, carregando, canAccess } = useAuth();
  const location = useLocation();

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center text-brand-muted">
        Carregando...
      </div>
    );
  }
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (page && !canAccess(page)) {
    return <Navigate to="/" replace />;
  }
  return <AppLayout>{children}</AppLayout>;
}

function ChecklistComId() {
  const { id } = useParams();
  return <Checklist key={id} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/view/:token" element={<ViewExterno />} />
          <Route path="/" element={<RequireAuth><Landing /></RequireAuth>} />
          <Route path="/kickoff" element={<RequireAuth page="kickoff"><Home /></RequireAuth>} />
          <Route path="/kickoff/:id" element={<RequireAuth page="kickoff"><Home /></RequireAuth>} />
          <Route path="/checklist" element={<RequireAuth page="checklist"><Checklist /></RequireAuth>} />
          <Route path="/checklist/:id" element={<RequireAuth page="checklist"><ChecklistComId /></RequireAuth>} />
          <Route path="/handoff" element={<RequireAuth page="handoff"><Handoff /></RequireAuth>} />
          <Route path="/handoff/:id" element={<RequireAuth page="handoff"><Handoff /></RequireAuth>} />
          <Route path="/historico" element={<RequireAuth page="historico"><Historico /></RequireAuth>} />
          <Route path="/cliente/:id" element={<RequireAuth page="historico"><ClienteDetalhe /></RequireAuth>} />
          <Route path="/guias" element={<RequireAuth page="guias"><Guias /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
