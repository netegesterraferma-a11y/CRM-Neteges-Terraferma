import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2 } from "lucide-react";
import type { Cliente, AsignacionTrabajador } from "@/lib/store";
import { emptyHorarioSemanal, calcularHorasDia } from "@/lib/store";
import { useStore } from "@/hooks/useStore";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Cliente, "id">) => void;
  initial?: Cliente | null;
}

const PERIODICIDADES = ["semanal", "mensual", "bimensual", "trimestral", "cuatrimestral", "semestral", "anual"];
const FORMAS_PAGO = ["Transferencia", "Domiciliación", "Efectivo", "Cheque", "Pagaré"];

export function ClienteDialog({ open, onClose, onSave, initial }: Props) {
  const store = useStore();

  const [form, setForm] = useState({
    codigo: "", nombre: "", razonSocial: "", cif: "", direccion: "", cpProvincia: "",
    formaPago: "Transferencia", cuentaBancaria: "", telefono: "", email: "",
    jornadaHoras: 0, jornadaPeriodicidad: "semanal",
    servicioId: null as number | null,
    pvp: 0, rentabilidad: 0,
  });
  const [trabajadoresAsig, setTrabajadoresAsig] = useState<AsignacionTrabajador[]>([]);

  useEffect(() => {
    if (initial) {
      setForm({
        codigo: initial.codigo, nombre: initial.nombre, razonSocial: initial.razonSocial,
        cif: initial.cif, direccion: initial.direccion, cpProvincia: initial.cpProvincia,
        formaPago: initial.formaPago, cuentaBancaria: initial.cuentaBancaria,
        telefono: initial.telefono, email: initial.email,
        jornadaHoras: initial.jornadaHoras, jornadaPeriodicidad: initial.jornadaPeriodicidad,
        servicioId: initial.servicioId, pvp: initial.pvp, rentabilidad: initial.rentabilidad,
      });
      setTrabajadoresAsig(initial.trabajadoresAsignados?.length
        ? initial.trabajadoresAsignados.map(a => ({
            ...a,
            horarioSemanal: a.horarioSemanal?.length ? [...a.horarioSemanal] : emptyHorarioSemanal(),
          }))
        : []);
    } else {
      setForm({
        codigo: "", nombre: "", razonSocial: "", cif: "", direccion: "", cpProvincia: "",
        formaPago: "Transferencia", cuentaBancaria: "", telefono: "", email: "",
        jornadaHoras: 0, jornadaPeriodicidad: "semanal",
        servicioId: null, pvp: 0, rentabilidad: 0,
      });
      setTrabajadoresAsig([]);
    }
  }, [initial, open]);

  const addTrabajador = () => {
    setTrabajadoresAsig([...trabajadoresAsig, {
      trabajadorId: 0,
      fechaInicio: new Date().toISOString().slice(0, 10),
      horarioSemanal: emptyHorarioSemanal(),
    }]);
  };

  const removeTrabajador = (idx: number) => {
    setTrabajadoresAsig(trabajadoresAsig.filter((_, i) => i !== idx));
  };

  const updateTrabajadorAsig = (idx: number, field: keyof AsignacionTrabajador, value: any) => {
    setTrabajadoresAsig(trabajadoresAsig.map((t, i) => i === idx ? { ...t, [field]: value } : t));
  };

  const updateHorarioTrabajador = (asigIdx: number, dia: string, field: "horaInicio" | "horaFin", value: string) => {
    setTrabajadoresAsig(prev => prev.map((a, i) => {
      if (i !== asigIdx) return a;
      const horario = a.horarioSemanal.map(h => {
        if (h.dia !== dia) return h;
        const updated = { ...h, [field]: value };
        updated.horas = calcularHorasDia(updated.horaInicio, updated.horaFin);
        return updated;
      });
      return { ...a, horarioSemanal: horario };
    }));
  };

  const getTrabajadorNombre = (id: number) => store.trabajadores.find(t => t.id === id)?.nombre || "Sin seleccionar";

  const getTotalHorasTrabajador = (asig: AsignacionTrabajador) =>
    asig.horarioSemanal.reduce((acc, h) => acc + h.horas, 0);

  const totalHorasGlobal = trabajadoresAsig.reduce((acc, a) => acc + getTotalHorasTrabajador(a), 0);

  const handleSave = () => {
    onSave({
      ...form,
      trabajadoresAsignados: trabajadoresAsig.filter(t => t.trabajadorId > 0),
      historialTrabajadores: initial?.historialTrabajadores || [],
      horarioSemanal: [],
      jornadaHoras: totalHorasGlobal,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Editar Cliente" : "Nuevo Cliente"}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="datos" className="w-full">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="datos">Datos</TabsTrigger>
            <TabsTrigger value="trabajadores">Trabajadores</TabsTrigger>
            <TabsTrigger value="jornada">Jornada</TabsTrigger>
            <TabsTrigger value="facturacion">Facturación</TabsTrigger>
          </TabsList>

          <TabsContent value="datos" className="space-y-3 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Código (5 dígitos)</Label><Input maxLength={5} value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} className="mt-1 font-mono" placeholder="00001" /></div>
              <div><Label>CIF/DNI</Label><Input value={form.cif} onChange={e => setForm({ ...form, cif: e.target.value })} className="mt-1" /></div>
            </div>
            <div><Label>Nombre y apellidos</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="mt-1" /></div>
            <div><Label>Razón Social</Label><Input value={form.razonSocial} onChange={e => setForm({ ...form, razonSocial: e.target.value })} className="mt-1" /></div>
            <div><Label>Dirección</Label><Input value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>C.P. Provincia</Label><Input value={form.cpProvincia} onChange={e => setForm({ ...form, cpProvincia: e.target.value })} className="mt-1" /></div>
              <div><Label>Teléfono</Label><Input value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} className="mt-1" /></div>
            </div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Forma de pago</Label>
                <Select value={form.formaPago} onValueChange={v => setForm({ ...form, formaPago: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{FORMAS_PAGO.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Cuenta bancaria</Label><Input value={form.cuentaBancaria} onChange={e => setForm({ ...form, cuentaBancaria: e.target.value })} className="mt-1" placeholder="ES00 0000 0000 0000 0000 00" /></div>
            </div>
          </TabsContent>

          <TabsContent value="trabajadores" className="space-y-3 mt-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Trabajadores asignados</Label>
              <Button type="button" variant="outline" size="sm" onClick={addTrabajador}>
                <Plus size={14} className="mr-1" /> Añadir
              </Button>
            </div>
            {trabajadoresAsig.map((asig, idx) => (
              <div key={idx} className="border rounded-lg p-3 bg-muted/30 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <Label className="text-xs">Trabajador</Label>
                    <Select value={String(asig.trabajadorId || "")} onValueChange={v => updateTrabajadorAsig(idx, "trabajadorId", Number(v))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {store.trabajadores.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Fecha inicio</Label>
                    <Input type="date" value={asig.fechaInicio} onChange={e => updateTrabajadorAsig(idx, "fechaInicio", e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Fecha fin</Label>
                    <Input type="date" value={asig.fechaFin || ""} onChange={e => updateTrabajadorAsig(idx, "fechaFin", e.target.value || undefined)} className="mt-1" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive shrink-0 mt-5" onClick={() => removeTrabajador(idx)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
            {trabajadoresAsig.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Sin trabajadores asignados</p>
            )}

            {initial?.historialTrabajadores && initial.historialTrabajadores.length > 0 && (
              <div className="border-t pt-3 mt-4">
                <Label className="text-sm font-semibold text-muted-foreground">Historial de cambios</Label>
                <div className="space-y-1 mt-2">
                  {initial.historialTrabajadores.map((h, i) => (
                    <div key={i} className="text-xs bg-muted/50 rounded p-2">
                      <span className="font-medium">{h.trabajadorNombre}</span>
                      <span className="text-muted-foreground"> · {h.fechaInicio} → {h.fechaFin}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="jornada" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Periodicidad de la jornada</Label>
                <Select value={form.jornadaPeriodicidad} onValueChange={v => setForm({ ...form, jornadaPeriodicidad: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PERIODICIDADES.map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Servicio de limpieza</Label>
                <Select value={String(form.servicioId || "")} onValueChange={v => setForm({ ...form, servicioId: Number(v) || null })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar servicio" /></SelectTrigger>
                  <SelectContent>
                    {store.servicios.filter(s => s.activo).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.titulo}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {trabajadoresAsig.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm border rounded-lg bg-muted/20">
                Añade trabajadores en la pestaña "Trabajadores" para definir sus horarios
              </div>
            ) : (
              <>
                {trabajadoresAsig.filter(a => a.trabajadorId > 0).map((asig, asigIdx) => {
                  const realIdx = trabajadoresAsig.indexOf(asig);
                  const totalTrab = getTotalHorasTrabajador(asig);
                  return (
                    <div key={asigIdx} className="border rounded-lg overflow-hidden">
                      <div className="bg-muted/50 px-3 py-2 flex items-center justify-between">
                        <span className="font-semibold text-sm">{getTrabajadorNombre(asig.trabajadorId)}</span>
                        <span className="text-xs text-muted-foreground font-medium">{totalTrab.toFixed(1)}h/semana</span>
                      </div>
                      <div className="p-3">
                        <div className="grid grid-cols-7 gap-1.5">
                          {asig.horarioSemanal.map(h => (
                            <div key={h.dia} className="text-center space-y-1">
                              <p className="text-[10px] font-semibold text-muted-foreground">{h.dia.slice(0, 3)}</p>
                              <Input
                                type="time"
                                value={h.horaInicio}
                                onChange={e => updateHorarioTrabajador(realIdx, h.dia, "horaInicio", e.target.value)}
                                className="text-[11px] h-8 px-1 text-center"
                              />
                              <Input
                                type="time"
                                value={h.horaFin}
                                onChange={e => updateHorarioTrabajador(realIdx, h.dia, "horaFin", e.target.value)}
                                className="text-[11px] h-8 px-1 text-center"
                              />
                              {h.horas > 0 && (
                                <p className="text-[10px] font-medium text-primary">{h.horas}h</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div className="flex justify-end">
                  <div className="bg-primary/10 rounded-lg px-4 py-2 text-sm">
                    Total general: <span className="font-bold text-primary">{totalHorasGlobal.toFixed(1)}h/semana</span>
                  </div>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="facturacion" className="space-y-3 mt-4">
            <div>
              <Label>PVP base imponible (sin IVA) €/mes</Label>
              <Input type="number" value={form.pvp} onChange={e => setForm({ ...form, pvp: Number(e.target.value) })} className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">Se puede leer de presupuestos o editar manualmente.</p>
            </div>
            <div>
              <Label>Rentabilidad (€)</Label>
              <Input type="number" value={form.rentabilidad} onChange={e => setForm({ ...form, rentabilidad: Number(e.target.value) })} className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">Calculada automáticamente según Herramientas, o editable.</p>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
