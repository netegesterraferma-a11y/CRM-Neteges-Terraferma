import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Jornada } from "@/lib/store";
import { useStore } from "@/hooks/useStore";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Jornada, "id">) => void;
  initial?: Jornada | null;
  defaultDia?: string;
}

export function JornadaDialog({ open, onClose, onSave, initial, defaultDia }: Props) {
  const store = useStore();
  const [form, setForm] = useState({ dia: "Lunes", clienteId: 0, cliente: "", trabajadorId: 0, trabajador: "", horaInicio: "08:00", horaFin: "12:00" });

  useEffect(() => {
    if (initial) {
      setForm({
        dia: initial.dia, clienteId: initial.clienteId, cliente: initial.cliente,
        trabajadorId: initial.trabajadorId, trabajador: initial.trabajador,
        horaInicio: initial.horaInicio, horaFin: initial.horaFin,
      });
    } else {
      setForm({ dia: defaultDia || "Lunes", clienteId: 0, cliente: "", trabajadorId: 0, trabajador: "", horaInicio: "08:00", horaFin: "12:00" });
    }
  }, [initial, open, defaultDia]);

  const handleClienteChange = (v: string) => {
    const cl = store.clientes.find(c => c.id === Number(v));
    setForm({ ...form, clienteId: Number(v), cliente: cl?.nombre || "" });
  };

  const handleTrabajadorChange = (v: string) => {
    const tr = store.trabajadores.find(t => t.id === Number(v));
    setForm({ ...form, trabajadorId: Number(v), trabajador: tr?.nombre || "" });
  };

  const handleSave = () => { onSave(form); onClose(); };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Editar Jornada" : "Nueva Jornada"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Día</Label>
            <Select value={form.dia} onValueChange={v => setForm({ ...form, dia: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{DIAS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Cliente</Label>
            <Select value={String(form.clienteId || "")} onValueChange={handleClienteChange}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar cliente" /></SelectTrigger>
              <SelectContent>{store.clientes.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.nombre}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Trabajador</Label>
            <Select value={String(form.trabajadorId || "")} onValueChange={handleTrabajadorChange}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar trabajador" /></SelectTrigger>
              <SelectContent>{store.trabajadores.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.nombre}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Hora inicio</Label><Input type="time" value={form.horaInicio} onChange={e => setForm({ ...form, horaInicio: e.target.value })} className="mt-1" /></div>
            <div><Label>Hora fin</Label><Input type="time" value={form.horaFin} onChange={e => setForm({ ...form, horaFin: e.target.value })} className="mt-1" /></div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={handleSave}>Guardar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
