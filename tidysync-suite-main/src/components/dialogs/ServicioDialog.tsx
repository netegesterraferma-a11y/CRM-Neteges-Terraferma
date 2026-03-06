import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, GripVertical } from "lucide-react";
import type { Servicio, SeccionServicio } from "@/lib/store";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Servicio, "id">) => void;
  initial?: Servicio | null;
}

export function ServicioDialog({ open, onClose, onSave, initial }: Props) {
  const [titulo, setTitulo] = useState("");
  const [activo, setActivo] = useState(true);
  const [secciones, setSecciones] = useState<SeccionServicio[]>([]);

  useEffect(() => {
    if (initial) {
      setTitulo(initial.titulo);
      setActivo(initial.activo);
      setSecciones(initial.secciones?.length ? [...initial.secciones] : []);
    } else {
      setTitulo("");
      setActivo(true);
      setSecciones([{ id: 1, titulo: "", contenido: "" }]);
    }
  }, [initial, open]);

  const addSeccion = () => {
    const nextId = secciones.length === 0 ? 1 : Math.max(...secciones.map(s => s.id)) + 1;
    setSecciones([...secciones, { id: nextId, titulo: "", contenido: "" }]);
  };

  const updateSeccion = (id: number, field: "titulo" | "contenido", value: string) => {
    setSecciones(secciones.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const removeSeccion = (id: number) => {
    setSecciones(secciones.filter(s => s.id !== id));
  };

  const handleSave = () => {
    onSave({ titulo, activo, secciones });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{initial ? "Editar Servicio" : "Nuevo Servicio"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Título del servicio</Label>
            <Input value={titulo} onChange={e => setTitulo(e.target.value)} className="mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={activo} onCheckedChange={setActivo} />
            <Label>Activo</Label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Secciones de descripción</Label>
              <Button type="button" variant="outline" size="sm" onClick={addSeccion}>
                <Plus size={14} className="mr-1" /> Añadir sección
              </Button>
            </div>

            {secciones.map((sec, idx) => (
              <div key={sec.id} className="border rounded-lg p-3 space-y-2 bg-muted/30">
                <div className="flex items-center gap-2">
                  <GripVertical size={14} className="text-muted-foreground shrink-0" />
                  <Input
                    placeholder={`Título sección ${idx + 1}`}
                    value={sec.titulo}
                    onChange={e => updateSeccion(sec.id, "titulo", e.target.value)}
                    className="flex-1 font-medium"
                  />
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive shrink-0" onClick={() => removeSeccion(sec.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
                <Textarea
                  placeholder="Contenido de la sección..."
                  value={sec.contenido}
                  onChange={e => updateSeccion(sec.id, "contenido", e.target.value)}
                  className="min-h-[60px]"
                />
              </div>
            ))}

            {secciones.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No hay secciones. Añade una para describir el servicio.</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
