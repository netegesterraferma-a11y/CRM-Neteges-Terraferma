import { useState } from "react";
import { PageHeader } from "@/components/PageShell";
import { DataToolbar } from "@/components/DataToolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, ChevronDown, ChevronRight, Building2, Calendar, Download, FileText } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { addTrabajador, updateTrabajador, deleteTrabajador, type Trabajador } from "@/lib/store";
import { TrabajadorDialog } from "@/components/dialogs/TrabajadorDialog";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { exportTrabajadorPdf } from "@/exports/trabajadorPdf";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export default function TrabajadoresPage() {
  const store = useStore();
  const { trabajadores, clientes, jornadas } = store;
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Trabajador | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const filtered = trabajadores.filter(
    (t) =>
      t.nombre.toLowerCase().includes(search.toLowerCase()) ||
      t.dni.toLowerCase().includes(search.toLowerCase()) ||
      t.codigo.includes(search)
  );

  const toggleExpand = (id: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // Centros de trabajo = clientes que tienen este trabajador asignado
  const getCentrosTrabajo = (trabajadorId: number) =>
    clientes.filter(c => c.trabajadoresAsignados?.some(a => a.trabajadorId === trabajadorId && !a.fechaFin));

  // Get horario from client assignments (new model)
  const getHorarioFromClientes = (trabajadorId: number) => {
    const items: { clienteNombre: string; horario: { dia: string; horaInicio: string; horaFin: string; horas: number }[] }[] = [];
    clientes.forEach(c => {
      c.trabajadoresAsignados?.forEach(a => {
        if (a.trabajadorId === trabajadorId && !a.fechaFin && a.horarioSemanal?.some(h => h.horas > 0)) {
          items.push({ clienteNombre: c.nombre, horario: a.horarioSemanal });
        }
      });
    });
    return items;
  };

  // Jornadas del trabajador (legacy calendar entries)
  const getJornadasTrabajador = (trabajadorId: number) =>
    jornadas.filter(j => j.trabajadorId === trabajadorId);

  // Historial
  const getHistorial = (trabajadorId: number) => {
    const items: { cliente: string; fechaInicio: string; fechaFin: string }[] = [];
    clientes.forEach(c => {
      c.historialTrabajadores?.forEach(h => {
        if (h.trabajadorId === trabajadorId) {
          items.push({ cliente: c.nombre, fechaInicio: h.fechaInicio, fechaFin: h.fechaFin });
        }
      });
    });
    return items;
  };

  // Total horas from client assignments
  const getTotalHoras = (trabajadorId: number) => {
    let total = 0;
    clientes.forEach(c => {
      c.trabajadoresAsignados?.forEach(a => {
        if (a.trabajadorId === trabajadorId && !a.fechaFin) {
          total += a.horarioSemanal?.reduce((acc, h) => acc + h.horas, 0) || 0;
        }
      });
    });
    return total;
  };

  const handleSave = (data: Omit<Trabajador, "id">) => {
    if (editing) {
      updateTrabajador(editing.id, data);
      toast.success("Trabajador actualizado");
    } else {
      addTrabajador(data);
      toast.success("Trabajador creado");
    }
  };

  const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  const handleExportPdfIndividual = async (t: Trabajador) => {
    const centros = getCentrosTrabajo(t.id);
    await exportTrabajadorPdf(t, centros.map(c => c.nombre), getHorarioFromClientes(t.id), getJornadasTrabajador(t.id), getTotalHoras(t.id));
    toast.success(`PDF de ${t.nombre} descargado`);
  };

  const handleExportIndividual = (t: Trabajador) => {
    const wb = XLSX.utils.book_new();
    const centros = getCentrosTrabajo(t.id);
    const horarioClientes = getHorarioFromClientes(t.id);

    // Sheet 1: Datos personales
    const datosRows = [
      ["FICHA DE TRABAJADOR"],
      [],
      ["Código", t.codigo],
      ["Nombre", t.nombre],
      ["DNI", t.dni],
      ["Nº S.S.", t.ss],
      ["Dirección", t.direccion],
      ["Teléfono", t.telefono],
      [],
      ["CENTROS DE TRABAJO"],
      ...centros.map(c => ["", c.nombre]),
      ...(centros.length === 0 ? [["", "Sin centros asignados"]] : []),
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(datosRows);
    ws1["!cols"] = [{ wch: 18 }, { wch: 40 }];
    ws1["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
    XLSX.utils.book_append_sheet(wb, ws1, "Datos");

    // Sheet 2: Calendario semanal
    const jornadasT = getJornadasTrabajador(t.id);
    const calRows: (string | number)[][] = [["CALENDARIO SEMANAL"], []];
    if (horarioClientes.length > 0) {
      horarioClientes.forEach(hc => {
        calRows.push([hc.clienteNombre]);
        calRows.push(["Día", "Hora inicio", "Hora fin", "Horas"]);
        DIAS.forEach(dia => {
          const h = hc.horario.find(x => x.dia === dia);
          calRows.push([dia, h && h.horas > 0 ? h.horaInicio : "—", h && h.horas > 0 ? h.horaFin : "—", h ? h.horas : 0]);
        });
        calRows.push([]);
      });
    } else if (jornadasT.length > 0) {
      calRows.push(["Día", "Cliente", "Hora inicio", "Hora fin"]);
      DIAS.forEach(dia => {
        const slots = jornadasT.filter(j => j.dia === dia);
        if (slots.length > 0) {
          slots.forEach(s => calRows.push([dia, s.cliente, s.horaInicio, s.horaFin]));
        } else {
          calRows.push([dia, "—", "—", "—"]);
        }
      });
    } else {
      calRows.push(["Sin horario asignado"]);
    }
    // Resumen de horas totales semanales
    const totalHoras = getTotalHoras(t.id);
    calRows.push([]);
    calRows.push(["TOTAL HORAS SEMANALES", "", "", totalHoras.toFixed(1)]);
    const ws2 = XLSX.utils.aoa_to_sheet(calRows);
    ws2["!cols"] = [{ wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws2, "Calendario");

    XLSX.writeFile(wb, `trabajador_${t.codigo}_${t.nombre.replace(/\s+/g, "_")}.xlsx`);
    toast.success(`Excel de ${t.nombre} descargado`);
  };

  const handleDelete = (id: number, nombre: string) => {
    if (confirm(`¿Eliminar al trabajador "${nombre}"?`)) {
      deleteTrabajador(id);
      toast.success("Trabajador eliminado");
    }
  };

  const headers = ["Código", "Nombre", "DNI", "Nº S.S.", "Dirección", "Teléfono", "Centros trabajo"];
  const getRows = () => filtered.map(t => [t.codigo, t.nombre, t.dni, t.ss, t.direccion, t.telefono, String(getCentrosTrabajo(t.id).length)]);

  return (
    <>
      <PageHeader title="Trabajadores" description="Gestión del equipo de limpieza">
        <Badge variant="secondary">{trabajadores.length} trabajadores</Badge>
      </PageHeader>

      <DataToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, DNI o código..."
        onAdd={() => { setEditing(null); setDialogOpen(true); }}
        addLabel="Nuevo trabajador"
        onExportExcel={() => { exportListExcel("Trabajadores", headers, filtered.map(t => [t.codigo, t.nombre, t.dni, t.ss, t.direccion, t.telefono, getCentrosTrabajo(t.id).length]), "trabajadores.xlsx"); toast.success("Excel descargado"); }}
        onExportPDF={() => { exportListPdf("Listado de Trabajadores", headers, getRows(), "trabajadores.pdf"); toast.success("PDF descargado"); }}
      />

      <div className="space-y-3">
        {filtered.map((t) => {
          const centros = getCentrosTrabajo(t.id);
          const horarioClientes = getHorarioFromClientes(t.id);
          const jornadasT = getJornadasTrabajador(t.id);
          const historial = getHistorial(t.id);
          const totalHoras = getTotalHoras(t.id);

          return (
            <div key={t.id} className="bg-card rounded-xl border overflow-hidden">
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => toggleExpand(t.id)}
              >
                <span className="text-muted-foreground">
                  {expanded.has(t.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </span>
                <span className="font-mono text-xs text-muted-foreground w-14">{t.codigo}</span>
                <span className="font-medium text-card-foreground flex-1">{t.nombre}</span>
                <span className="text-xs text-muted-foreground font-mono hidden md:block">{t.dni}</span>
                <Badge variant="outline" className="text-xs"><Building2 size={10} className="mr-1" />{centros.length} centros</Badge>
                <Badge variant="secondary" className="text-xs"><Calendar size={10} className="mr-1" />{totalHoras.toFixed(1)}h/sem</Badge>
                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Descargar Excel individual" onClick={() => handleExportIndividual(t)}><Download size={15} /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Descargar PDF individual" onClick={() => handleExportPdfIndividual(t)}><FileText size={15} /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(t); setDialogOpen(true); }}><Pencil size={15} /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(t.id, t.nombre)}><Trash2 size={15} /></Button>
                </div>
              </div>

              {expanded.has(t.id) && (
                <div className="border-t bg-muted/20 p-4 space-y-4 text-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">Datos personales</p>
                      <p><span className="text-muted-foreground">Nº S.S.:</span> {t.ss}</p>
                      <p><span className="text-muted-foreground">Dirección:</span> {t.direccion}</p>
                      <p><span className="text-muted-foreground">Teléfono:</span> {t.telefono}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1"><Building2 size={12} /> Centros de trabajo</p>
                      {centros.length > 0 ? centros.map(c => (
                        <Badge key={c.id} variant="secondary" className="text-xs mr-1">{c.nombre}</Badge>
                      )) : <p className="text-muted-foreground">Sin centros asignados</p>}
                    </div>
                  </div>

                  {/* Calendario consolidado from client assignments */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1"><Calendar size={12} /> Calendario semanal</p>
                    {horarioClientes.length > 0 ? (
                      <div className="space-y-2">
                        {horarioClientes.map((hc, hcIdx) => (
                          <div key={hcIdx} className="bg-muted/40 rounded-lg p-2">
                            <p className="text-[10px] font-semibold mb-1">{hc.clienteNombre}</p>
                            <div className="grid grid-cols-7 gap-1">
                              {DIAS.map(dia => {
                                const h = hc.horario.find(x => x.dia === dia);
                                return (
                                  <div key={dia} className="text-center">
                                    <p className="text-[10px] text-muted-foreground">{dia.slice(0, 3)}</p>
                                    {h && h.horas > 0 ? (
                                      <p className="text-[10px] font-medium">{h.horaInicio}-{h.horaFin}</p>
                                    ) : (
                                      <p className="text-[10px] text-muted-foreground">—</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : jornadasT.length > 0 ? (
                      <div className="grid grid-cols-7 gap-1">
                        {DIAS.map(dia => {
                          const slots = jornadasT.filter(j => j.dia === dia);
                          return (
                            <div key={dia} className="bg-muted/40 rounded-lg p-2 min-h-[60px]">
                              <p className="text-[10px] font-semibold text-muted-foreground mb-1">{dia.slice(0, 3)}</p>
                              {slots.map(s => (
                                <p key={s.id} className="text-[10px] leading-tight">
                                  <span className="font-medium">{s.cliente}</span><br />
                                  {s.horaInicio}-{s.horaFin}
                                </p>
                              ))}
                              {slots.length === 0 && <p className="text-[10px] text-muted-foreground">—</p>}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Sin horario asignado</p>
                    )}
                  </div>

                  {/* Historial */}
                  {historial.length > 0 && (
                    <div className="border-t pt-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">Historial de cambios de contrato</p>
                      {historial.map((h, i) => (
                        <p key={i} className="text-xs text-muted-foreground mt-1">
                          {h.cliente}: {h.fechaInicio} → {h.fechaFin}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="bg-card rounded-xl border px-4 py-8 text-center text-muted-foreground">No se encontraron trabajadores</div>
        )}
      </div>

      <TrabajadorDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} initial={editing} />
    </>
  );
}
