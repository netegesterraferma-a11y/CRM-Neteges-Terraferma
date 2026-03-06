import { useState } from "react";
import { PageHeader } from "@/components/PageShell";
import { DataToolbar } from "@/components/DataToolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pencil, Trash2, Download, Mail, Printer, Settings } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { addPresupuesto, updatePresupuesto, deletePresupuesto, type Presupuesto } from "@/lib/store";
import { PresupuestoDialog } from "@/components/dialogs/PresupuestoDialog";
import { ConfiguracionDocumento } from "@/components/ConfiguracionDocumento";
import { generarPresupuestoPdf, imprimirPresupuestoPdf } from "@/exports/presupuestoPdf";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const estadoStyles: Record<string, string> = {
  aceptado: "bg-success/15 text-success border-success/20",
  pendiente: "bg-warning/15 text-warning border-warning/20",
  enviado: "bg-info/15 text-info border-info/20",
  rechazado: "bg-destructive/15 text-destructive border-destructive/20",
};

function getServiciosLabel(p: Presupuesto): string {
  if (p.serviciosSeleccionados?.length) {
    return p.serviciosSeleccionados.map(s => s.titulo).join(", ");
  }
  return p.servicio || "";
}

export default function PresupuestosPage() {
  const store = useStore();
  const { presupuestos } = store;
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Presupuesto | null>(null);

  const filtered = presupuestos.filter((p) => {
    const s = search.toLowerCase();
    const cl = store.clientes.find(c => c.id === p.clienteId);
    const codigoCliente = cl?.codigo || "";
    return p.cliente.toLowerCase().includes(s) || codigoCliente.includes(s);
  });

  const handleSave = (data: Omit<Presupuesto, "id">) => {
    if (editing) {
      updatePresupuesto(editing.id, data);
      toast.success("Presupuesto actualizado");
    } else {
      addPresupuesto(data);
      toast.success("Presupuesto creado");
    }
  };

  const handleDelete = (id: number, cliente: string) => {
    if (confirm(`¿Eliminar el presupuesto de "${cliente}"?`)) {
      deletePresupuesto(id);
      toast.success("Presupuesto eliminado");
    }
  };

  const handleEmail = async (p: Presupuesto) => {
    const cl = store.clientes.find(c => c.id === p.clienteId);
    const email = cl?.email || "";
    if (!email) {
      toast.error("Este cliente no tiene email registrado. Añádelo en la ficha del cliente.");
      return;
    }
    await generarPresupuestoPdf(p as any);
    toast.success("PDF descargado. Adjúntalo al correo que se abrirá a continuación.");
    const pdfCfg = store.configuracion.pdf;
    const empresaNombre = pdfCfg?.nombreEmpresa || "NETEGES TERRAFERMA S.L.";
    const subject = encodeURIComponent(`Presupuesto ${String(p.id).padStart(4, "0")} - ${empresaNombre}`);
    const body = encodeURIComponent(`Estimado/a ${p.cliente},\n\nAdjunto le enviamos el presupuesto nº ${String(p.id).padStart(4, "0")} por un importe total de ${p.total.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €.\n\nQuedamos a su disposición para cualquier aclaración.\n\nAtentamente,\n${empresaNombre}\nTelf.: ${pdfCfg?.telefono1 || ""} - ${pdfCfg?.telefono2 || ""}\n${pdfCfg?.email || ""}`);
    setTimeout(() => {
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    }, 500);
  };

  const headers = ["Cliente", "Razón Social", "Servicios", "Fecha", "Horas/sem", "Base", "IVA", "Total", "Estado"];
  const getRows = () => filtered.map(p => [p.cliente, p.razonSocial, getServiciosLabel(p), p.fecha, `${p.jornadaHoras || 0}h`, `${p.base} €`, `${p.iva} €`, `${p.total} €`, p.estado]);

  return (
    <>
      <PageHeader title="Presupuestos" description="Gestión y envío de presupuestos">
        <Badge variant="secondary">{presupuestos.length} presupuestos</Badge>
      </PageHeader>

      <Tabs defaultValue="listado" className="space-y-4">
        <TabsList>
          <TabsTrigger value="listado">Listado</TabsTrigger>
          <TabsTrigger value="documento" className="flex items-center gap-1.5">
            <Settings size={14} /> Configuración documento
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listado" className="space-y-4">
          <DataToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Buscar por cliente o código..."
            onAdd={() => { setEditing(null); setDialogOpen(true); }}
            addLabel="Nuevo presupuesto"
            onExportExcel={() => { exportListExcel("Presupuestos", headers, filtered.map(p => [p.cliente, p.razonSocial, getServiciosLabel(p), p.fecha, p.base, p.iva, p.total, p.estado]), "presupuestos.xlsx"); toast.success("Excel descargado"); }}
            onExportPDF={() => { exportListPdf("Listado de Presupuestos", headers, getRows(), "presupuestos.pdf"); toast.success("PDF descargado"); }}
          />

          <div className="bg-card rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Servicios</th>
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium text-right">Base</th>
                    <th className="px-4 py-3 font-medium text-right">IVA</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                    <th className="px-4 py-3 font-medium text-center">Estado</th>
                    <th className="px-4 py-3 font-medium text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-card-foreground">{p.cliente}</p>
                        <p className="text-xs text-muted-foreground">{p.razonSocial} · {p.cif}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{getServiciosLabel(p)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.fecha}</td>
                      <td className="px-4 py-3 text-right text-card-foreground">{p.base.toLocaleString("es-ES")} €</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{p.iva.toLocaleString("es-ES")} €</td>
                      <td className="px-4 py-3 text-right font-semibold text-card-foreground">{p.total.toLocaleString("es-ES")} €</td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn("inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border", estadoStyles[p.estado] || "")}>
                          {p.estado.charAt(0).toUpperCase() + p.estado.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(p); setDialogOpen(true); }}><Pencil size={15} /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => generarPresupuestoPdf(p as any)}><Download size={15} /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => imprimirPresupuestoPdf(p as any)} title="Imprimir"><Printer size={15} /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEmail(p)}><Mail size={15} /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(p.id, p.cliente)}><Trash2 size={15} /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No se encontraron presupuestos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="documento">
          <ConfiguracionDocumento />
        </TabsContent>
      </Tabs>

      <PresupuestoDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} initial={editing} />
    </>
  );
}
