import { Users, Briefcase, FileText, Calendar, TrendingUp, AlertTriangle } from "lucide-react";
import { PageHeader, StatCard } from "@/components/PageShell";
import { RentabilidadBadge } from "@/components/RentabilidadBadge";
import { useStore } from "@/hooks/useStore";

export default function Dashboard() {
  const store = useStore();
  const { clientes, trabajadores, presupuestos, configuracion } = store;

  const pendientes = presupuestos.filter(p => p.estado === "pendiente").length;
  const totalPvp = clientes.reduce((acc, c) => acc + c.pvp, 0);
  const totalRent = clientes.reduce((acc, c) => acc + c.rentabilidad, 0);
  const rentMedia = clientes.length > 0 ? Math.round(totalRent / clientes.length) : 0;

  return (
    <>
      <PageHeader title="Dashboard" description="Resumen general del CRM" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Clientes activos" value={clientes.length} icon={<Users size={20} />} />
        <StatCard label="Trabajadores" value={trabajadores.length} icon={<Briefcase size={20} />} />
        <StatCard label="Presupuestos" value={presupuestos.length} icon={<FileText size={20} />} trend={pendientes > 0 ? `${pendientes} pendientes` : undefined} variant={pendientes > 0 ? "warning" : "default"} />
        <StatCard label="Rentabilidad media" value={`${rentMedia} €`} icon={<TrendingUp size={20} />} variant={rentMedia >= 0 ? "success" : "destructive"} />
      </div>

      <div className="bg-card rounded-xl border p-6">
        <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Últimos clientes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-3 font-medium">Código</th>
                <th className="pb-3 font-medium">Cliente</th>
                <th className="pb-3 font-medium">Servicio</th>
                <th className="pb-3 font-medium text-right">PVP/mes</th>
                <th className="pb-3 font-medium text-right">Rentabilidad</th>
              </tr>
            </thead>
            <tbody>
            {clientes.slice(-5).reverse().map((c) => {
                const svc = c.servicioId ? store.servicios.find(s => s.id === c.servicioId) : null;
                return (
                  <tr key={c.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 font-mono text-xs text-muted-foreground">{c.codigo}</td>
                    <td className="py-3 font-medium text-card-foreground">{c.nombre}</td>
                    <td className="py-3 text-muted-foreground">{svc?.titulo || "—"}</td>
                    <td className="py-3 text-right text-card-foreground">{c.pvp.toLocaleString("es-ES")} €</td>
                    <td className="py-3 text-right"><RentabilidadBadge rentabilidad={c.rentabilidad} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {configuracion.ipc && (
        <div className="mt-6 bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-warning shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-card-foreground">Último IPC configurado: {configuracion.ipc.porcentaje}% ({configuracion.ipc.ano})</p>
            <p className="text-xs text-muted-foreground mt-0.5">Facturación mensual total: {totalPvp.toLocaleString("es-ES")} €</p>
          </div>
        </div>
      )}
    </>
  );
}
