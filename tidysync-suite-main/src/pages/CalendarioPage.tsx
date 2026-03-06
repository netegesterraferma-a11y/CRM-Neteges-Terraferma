import { useState, useMemo } from "react";
import { PageHeader } from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useStore } from "@/hooks/useStore";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { FileSpreadsheet, FileText, Filter } from "lucide-react";
import { toast } from "sonner";

const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

interface SlotCalendario {
  key: string;
  dia: string;
  clienteId: number;
  clienteNombre: string;
  trabajadorId: number;
  trabajadorNombre: string;
  horaInicio: string;
  horaFin: string;
}

export default function CalendarioPage() {
  const { clientes, trabajadores } = useStore();
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "trabajador" | "clientes">("todos");
  const [filtroTrabajador, setFiltroTrabajador] = useState("");
  const [filtroClientes, setFiltroClientes] = useState<number[]>([]);

  // Build calendar slots automatically from client worker assignments
  const allSlots = useMemo<SlotCalendario[]>(() => {
    const slots: SlotCalendario[] = [];
    for (const cliente of clientes) {
      for (const asig of cliente.trabajadoresAsignados) {
        if (asig.fechaFin) continue; // skip inactive assignments
        const trab = trabajadores.find(t => t.id === asig.trabajadorId);
        const trabajadorNombre = trab?.nombre || `Trabajador #${asig.trabajadorId}`;
        for (const h of asig.horarioSemanal) {
          if (!h.horaInicio || !h.horaFin) continue;
          slots.push({
            key: `${cliente.id}-${asig.trabajadorId}-${h.dia}`,
            dia: h.dia,
            clienteId: cliente.id,
            clienteNombre: cliente.nombre,
            trabajadorId: asig.trabajadorId,
            trabajadorNombre,
            horaInicio: h.horaInicio,
            horaFin: h.horaFin,
          });
        }
      }
    }
    return slots;
  }, [clientes, trabajadores]);

  const slotsFiltrados = tipoFiltro === "todos"
    ? allSlots
    : tipoFiltro === "trabajador"
      ? allSlots.filter(s => s.trabajadorNombre === filtroTrabajador)
      : allSlots.filter(s => filtroClientes.includes(s.clienteId));

  const toggleClienteFiltro = (id: number) => {
    setFiltroClientes(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const exportTitle = tipoFiltro === "todos"
    ? "Calendario Semanal"
    : tipoFiltro === "trabajador"
      ? `Calendario - ${filtroTrabajador}`
      : `Calendario - ${filtroClientes.length} clientes`;

  const headers = ["Día", "Cliente", "Trabajador", "Hora Inicio", "Hora Fin"];
  const getRows = () => slotsFiltrados.map(s => [s.dia, s.clienteNombre, s.trabajadorNombre, s.horaInicio, s.horaFin]);

  return (
    <>
      <PageHeader title="Calendario" description="Vista semanal automática desde jornadas de clientes">
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={tipoFiltro} onValueChange={(v: "todos" | "trabajador" | "clientes") => { setTipoFiltro(v); setFiltroTrabajador(""); setFiltroClientes([]); }}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filtrar por..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="trabajador">Por Trabajador</SelectItem>
              <SelectItem value="clientes">Por Clientes</SelectItem>
            </SelectContent>
          </Select>

          {tipoFiltro === "trabajador" && (
            <Select value={filtroTrabajador} onValueChange={setFiltroTrabajador}>
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Seleccionar trabajador" />
              </SelectTrigger>
              <SelectContent>
                {trabajadores.map(t => <SelectItem key={t.id} value={t.nombre}>{t.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          )}

          {tipoFiltro === "clientes" && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <Filter size={14} className="mr-1" />
                  {filtroClientes.length === 0 ? "Seleccionar clientes" : `${filtroClientes.length} seleccionados`}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 max-h-64 overflow-y-auto">
                <div className="space-y-2">
                  {clientes.map(c => (
                    <div key={c.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`cl-${c.id}`}
                        checked={filtroClientes.includes(c.id)}
                        onCheckedChange={() => toggleClienteFiltro(c.id)}
                      />
                      <label htmlFor={`cl-${c.id}`} className="text-sm cursor-pointer">{c.nombre}</label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}

          <Button variant="outline" size="sm" onClick={() => { exportListExcel(exportTitle, headers, getRows(), "calendario.xlsx"); toast.success("Excel descargado"); }}>
            <FileSpreadsheet size={16} className="mr-1.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => { exportListPdf(exportTitle, headers, getRows(), "calendario.pdf"); toast.success("PDF descargado"); }}>
            <FileText size={16} className="mr-1.5" /> PDF
          </Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {dias.map((dia) => {
          const slots = slotsFiltrados.filter(s => s.dia === dia);
          const hasConflict = (slot: SlotCalendario) =>
            slots.some(other => other.key !== slot.key && other.trabajadorId === slot.trabajadorId && other.horaInicio < slot.horaFin && other.horaFin > slot.horaInicio);

          return (
            <div key={dia} className="bg-card rounded-xl border overflow-hidden">
              <div className="bg-muted/50 px-3 py-2 border-b">
                <p className="font-display font-semibold text-sm text-card-foreground">{dia}</p>
              </div>
              <div className="p-2 space-y-2 min-h-[120px]">
                {slots.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Sin asignaciones</p>}
                {slots.map((slot) => {
                  const conflicto = hasConflict(slot);
                  return (
                    <div
                      key={slot.key}
                      className={cn(
                        "rounded-lg p-2.5 text-xs border",
                        conflicto ? "bg-destructive/10 border-destructive/30" : "bg-primary/5 border-primary/15"
                      )}
                    >
                      <p className="font-semibold text-card-foreground truncate">{slot.clienteNombre}</p>
                      <p className="text-muted-foreground">{slot.trabajadorNombre}</p>
                      <p className="text-muted-foreground mt-1">{slot.horaInicio} - {slot.horaFin}</p>
                      {conflicto && <Badge variant="destructive" className="mt-1 text-[10px]">Conflicto</Badge>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
