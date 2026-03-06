import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Trabajador } from "@/lib/store";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Trabajador, "id">) => void;
  initial?: Trabajador | null;
}

export function TrabajadorDialog({ open, onClose, onSave, initial }: Props) {
  const [form, setForm] = useState({ codigo: "", nombre: "", dni: "", telefono: "", ss: "", direccion: "" });

  useEffect(() => {
    if (initial) setForm({ codigo: initial.codigo, nombre: initial.nombre, dni: initial.dni, telefono: initial.telefono, ss: initial.ss, direccion: initial.direccion });
    else setForm({ codigo: "", nombre: "", dni: "", telefono: "", ss: "", direccion: "" });
  }, [initial, open]);

  const handleSave = () => { onSave(form); onClose(); };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Editar Trabajador" : "Nuevo Trabajador"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Código (5 dígitos)</Label><Input maxLength={5} value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} className="mt-1 font-mono" placeholder="00001" /></div>
            <div><Label>DNI</Label><Input value={form.dni} onChange={e => setForm({ ...form, dni: e.target.value })} className="mt-1" /></div>
          </div>
          <div><Label>Nombre y apellidos</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="mt-1" /></div>
          <div><Label>Nº Seguridad Social</Label><Input value={form.ss} onChange={e => setForm({ ...form, ss: e.target.value })} className="mt-1" /></div>
          <div><Label>Dirección</Label><Input value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} className="mt-1" /></div>
          <div><Label>Teléfono</Label><Input value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} className="mt-1" /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={handleSave}>Guardar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
