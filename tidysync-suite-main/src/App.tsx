import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import ClientesPage from "@/pages/ClientesPage";
import TrabajadoresPage from "@/pages/TrabajadoresPage";
import ServiciosPage from "@/pages/ServiciosPage";
import CalendarioPage from "@/pages/CalendarioPage";
import PresupuestosPage from "@/pages/PresupuestosPage";
import HerramientasPage from "@/pages/HerramientasPage";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/trabajadores" element={<TrabajadoresPage />} />
            <Route path="/servicios" element={<ServiciosPage />} />
            <Route path="/calendario" element={<CalendarioPage />} />
            <Route path="/presupuestos" element={<PresupuestosPage />} />
            <Route path="/herramientas" element={<HerramientasPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
