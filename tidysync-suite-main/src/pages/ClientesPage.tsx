import { useState } from "react";
import { PageHeader } from "@/components/PageShell";
import { DataToolbar } from "@/components/DataToolbar";
import { RentabilidadBadge } from "@/components/RentabilidadBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, ChevronDown, ChevronRight, Users, Clock } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { addCliente, updateCliente, deleteCliente, type Cliente, type HistorialTrabajador } from "@/lib/store";
import { ClienteDialog } from "@/components/dialogs/ClienteDialog";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { toast } from "sonner";

export default function ClientesPage() {
  const store = useStore();
  const { clientes, trabajadores, servicios } = store;
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Cliente | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const filtered = clientes.filter(
    (c) =>
      c.nombre.toLowerCase().includes(search.toLowerCase()) ||
      c.cif.toLowerCase().includes(search.toLowerCase()) ||
      c.codigo.includes(search)
  );

  const toggleExpand = (id: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const getTrabajadorNombre = (id: number) => trabajadores.find(t => t.id === id)?.nombre || "—";
  const getServicioTitulo = (id: number | null) => id ? servicios.find(s => s.id === id)?.titulo || "—" : "—";

  const handleSave = (data: Omit<Cliente, "id">) => {
    if (editing) {
      // Check for worker changes and record in history
      const oldAsignados = editing.trabajadoresAsignados || [];
      const newAsignados = data.trabajadoresAsignados || [];
      const historial = [...(data.historialTrabajadores || [])];

      // Workers removed = add to history
      oldAsignados.forEach(old => {
        const stillAssigned = newAsignados.some(n => n.trabajadorId === old.trabajadorId);
        if (!stillAssigned) {
          historial.push({
            trabajadorId: old.trabajadorId,
            trabajadorNombre: getTrabajadorNombre(old.trabajadorId),
            fechaInicio: old.fechaInicio,
            fechaFin: new Date().toISOString().slice(0, 10),
          } as HistorialTrabajador);
        }
      });

      updateCliente(editing.id, { ...data, historialTrabajadores: historial });
      toast.success("Cliente actualizado");
    } else {
      addCliente(data);
      toast.success("Cliente creado");
    }
  };

  const handleDelete = (id: number, nombre: string) => {
    if (confirm(`¿Eliminar el cliente "${nombre}"?`)) {
      deleteCliente(id);
      toast.success("Cliente eliminado");
    }
  };

  const headers = ["Código", "Nombre", "Razón Social", "CIF/DNI", "Teléfono", "Periodicidad", "PVP/mes", "Rentabilidad"];
  const getRows = () => filtered.map(c => [c.codigo, c.nombre, c.razonSocial, c.cif, c.telefono, c.jornadaPeriodicidad, `${c.pvp} €`, `${c.rentabilidad} €`]);

  return (
    <>
      <PageHeader title="Clientes" description="Gestión de clientes y contratos">
        <Badge variant="secondary">{clientes.length} clientes</Badge>
      </PageHeader>

      <DataToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, CIF o código..."
        onAdd={() => { setEditing(null); setDialogOpen(true); }}
        addLabel="Nuevo cliente"
        onExportExcel={() => { exportListExcel("Clientes", headers, filtered.map(c => [c.codigo, c.nombre, c.razonSocial, c.cif, c.telefono, c.jornadaPeriodicidad, c.pvp, c.rentabilidad]), "clientes.xlsx"); toast.success("Excel descargado"); }}
        onExportPDF={() => { exportListPdf("Listado de Clientes", headers, getRows(), "clientes.pdf"); toast.success("PDF descargado"); }}
      />

      <div className="space-y-3">
        {filtered.map((c) => (
          <div key={c.id} className="bg-card rounded-xl border overflow-hidden">
            {/* Row principal */}
            <div
              className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={() => toggleExpand(c.id)}
            >
              <span className="text-muted-foreground">
                {expanded.has(c.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </span>
              <span className="font-mono text-xs text-muted-foreground w-14">{c.codigo}</span>
              <span className="font-medium text-card-foreground flex-1">{c.nombre}</span>
              <span className="text-sm text-muted-foreground hidden md:block">{c.razonSocial}</span>
              <span className="text-xs text-muted-foreground font-mono hidden md:block">{c.cif}</span>
              <Badge variant="outline" className="text-xs hidden sm:inline-flex">{c.jornadaPeriodicidad}</Badge>
              <span className="text-sm font-medium text-card-foreground">{c.pvp.toLocaleString("es-ES")} €</span>
              <RentabilidadBadge rentabilidad={c.rentabilidad} />
              <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(c); setDialogOpen(true); }}><Pencil size={15} /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(c.id, c.nombre)}><Trash2 size={15} /></Button>
              </div>
            </div>

            {/* Detalle expandido */}
            {expanded.has(c.id) && (
              <div className="border-t bg-muted/20 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase">Datos de contacto</p>
                  <p><span className="text-muted-foreground">Dirección:</span> {c.direccion}</p>
                  <p><span className="text-muted-foreground">C.P. Provincia:</span> {c.cpProvincia}</p>
                  <p><span className="text-muted-foreground">Teléfono:</span> {c.telefono}</p>
                  <p><span className="text-muted-foreground">Email:</span> {c.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase">Facturación</p>
                  <p><span className="text-muted-foreground">Forma de pago:</span> {c.formaPago}</p>
                  <p><span className="text-muted-foreground">Cuenta:</span> <span className="font-mono text-xs">{c.cuentaBancaria}</span></p>
                  <p><span className="text-muted-foreground">Servicio:</span> {getServicioTitulo(c.servicioId)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1"><Clock size={12} /> Jornada por trabajador</p>
                  {c.trabajadoresAsignados?.filter(a => a.horarioSemanal?.some(h => h.horas > 0)).length > 0 ? (
                    c.trabajadoresAsignados.filter(a => a.horarioSemanal?.some(h => h.horas > 0)).map((a, i) => {
                      const nombre = getTrabajadorNombre(a.trabajadorId);
                      const totalTrab = a.horarioSemanal.reduce((acc, h) => acc + h.horas, 0);
                      return (
                        <div key={i} className="bg-muted/40 rounded-lg p-2">
                          <p className="text-xs font-semibold mb-1">{nombre} — {totalTrab.toFixed(1)}h/sem</p>
                          <div className="flex gap-1 flex-wrap">
                            {a.horarioSemanal.filter(h => h.horas > 0).map(h => (
                              <Badge key={h.dia} variant="outline" className="text-[10px]">
                                {h.dia.slice(0, 3)}: {h.horaInicio}-{h.horaFin} ({h.horas}h)
                              </Badge>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-muted-foreground text-xs">Sin horario definido</p>
                  )}
                  <p className="text-xs text-muted-foreground">Total: <span className="font-semibold text-foreground">{c.jornadaHoras}h/semana</span> · {c.jornadaPeriodicidad}</p>
                </div>
                <div className="space-y-1 md:col-span-2 lg:col-span-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1"><Users size={12} /> Trabajadores asignados</p>
                  {c.trabajadoresAsignados?.length > 0 ? (
                    <div className="flex gap-2 flex-wrap">
                      {c.trabajadoresAsignados.map((a, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {getTrabajadorNombre(a.trabajadorId)} · desde {a.fechaInicio}{a.fechaFin ? ` hasta ${a.fechaFin}` : ""}
                        </Badge>
                      ))}
                    </div>
                  ) : <p className="text-muted-foreground">Sin trabajadores asignados</p>}
                </div>
                {c.historialTrabajadores?.length > 0 && (
                  <div className="space-y-1 md:col-span-2 lg:col-span-3 border-t pt-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Historial de trabajadores</p>
                    {c.historialTrabajadores.map((h, i) => (
                      <p key={i} className="text-xs text-muted-foreground">
                        {h.trabajadorNombre}: {h.fechaInicio} → {h.fechaFin}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-card rounded-xl border px-4 py-8 text-center text-muted-foreground">No se encontraron clientes</div>
        )}
      </div>

      <ClienteDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} initial={editing} />
    </>
  );
}
