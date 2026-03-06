import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Presupuesto, ServicioPresupuesto } from "@/lib/store";
import { useStore } from "@/hooks/useStore";
import { calcularPvpJornada } from "@/lib/store";
import { Calculator, Plus, Trash2 } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Presupuesto, "id">) => void;
  initial?: Presupuesto | null;
}

const PERIODICIDADES: { value: string; label: string; factor: number }[] = [
  { value: "semanal", label: "Semanal", factor: 52 / 12 },
  { value: "mensual", label: "Mensual", factor: 1 },
  { value: "bimensual", label: "Bimensual", factor: 1 / 2 },
  { value: "trimestral", label: "Trimestral", factor: 1 / 3 },
  { value: "cuatrimestral", label: "Cuatrimestral", factor: 1 / 4 },
  { value: "semestral", label: "Semestral", factor: 1 / 6 },
  { value: "anual", label: "Anual", factor: 1 / 12 },
];

export function PresupuestoDialog({ open, onClose, onSave, initial }: Props) {
  const store = useStore();
  const [clienteId, setClienteId] = useState<number>(0);
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState<ServicioPresupuesto[]>([]);
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [base, setBase] = useState(0);
  const [baseManual, setBaseManual] = useState(false);
  const [estado, setEstado] = useState("pendiente");
  const [jornadaHoras, setJornadaHoras] = useState(0);
  const [jornadaPeriodicidad, setJornadaPeriodicidad] = useState("mensual");

  const cliente = store.clientes.find(c => c.id === clienteId);
  const ivaPercent = store.configuracion.ivaPercent || 21;
  const pvpConfig = store.configuracion.pvp;

  const horasSemanalesCliente = useMemo(() => {
    if (!cliente) return 0;
    return cliente.trabajadoresAsignados
      .filter(a => !a.fechaFin)
      .reduce((sum, a) => sum + (a.horarioSemanal?.reduce((s, h) => s + (h.horas || 0), 0) || 0), 0);
  }, [cliente]);

  const baseCalculada = useMemo(() => {
    if (jornadaHoras <= 0) return 0;
    return calcularPvpJornada(jornadaHoras, pvpConfig);
  }, [jornadaHoras, pvpConfig]);

  const pvpBreakdown = useMemo(() => {
    const h = jornadaHoras;
    if (h <= 0) return null;
    const semanalBase = h * pvpConfig.precioHora;
    const material = semanalBase * pvpConfig.coefMaterial;
    const baja = semanalBase * pvpConfig.coefBaja;
    const semanalTotal = semanalBase + material + baja;
    const mensual = (semanalTotal * 52) / 12 + pvpConfig.vacaciones;
    const margenImporte = mensual * (pvpConfig.margen / 100);
    const total = mensual + margenImporte;
    return {
      semanalBase: Math.round(semanalBase * 100) / 100,
      material: Math.round(material * 100) / 100,
      baja: Math.round(baja * 100) / 100,
      vacaciones: pvpConfig.vacaciones,
      mensual: Math.round(mensual * 100) / 100,
      margenPct: pvpConfig.margen,
      margenImporte: Math.round(margenImporte * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  }, [jornadaHoras, pvpConfig]);

  useEffect(() => {
    if (initial) {
      setClienteId(initial.clienteId);
      setServiciosSeleccionados(initial.serviciosSeleccionados || []);
      setFecha(initial.fecha);
      setBase(initial.base);
      setBaseManual(false);
      setEstado(initial.estado);
      setJornadaHoras(initial.jornadaHoras || 0);
      setJornadaPeriodicidad(initial.jornadaPeriodicidad || "mensual");
    } else {
      setClienteId(0);
      setServiciosSeleccionados([]);
      setFecha(new Date().toISOString().slice(0, 10));
      setBase(0);
      setBaseManual(false);
      setEstado("pendiente");
      setJornadaHoras(0);
      setJornadaPeriodicidad("mensual");
    }
  }, [initial, open]);

  const handleClienteChange = (id: string) => {
    const cid = Number(id);
    setClienteId(cid);
    const cl = store.clientes.find(c => c.id === cid);
    if (cl) {
      const totalHoras = cl.trabajadoresAsignados
        .filter(a => !a.fechaFin)
        .reduce((sum, a) => sum + (a.horarioSemanal?.reduce((s, h) => s + (h.horas || 0), 0) || 0), 0);
      setJornadaHoras(totalHoras || cl.jornadaHoras);
      setJornadaPeriodicidad(cl.jornadaPeriodicidad || "semanal");
      const calculado = calcularPvpJornada(totalHoras || cl.jornadaHoras, pvpConfig);
      setBase(cl.pvp > 0 ? cl.pvp : calculado);
      setBaseManual(false);

      // Auto-add client's service if set
      if (cl.servicioId) {
        const svc = store.servicios.find(s => s.id === cl.servicioId);
        if (svc) {
          setServiciosSeleccionados([{
            servicioId: svc.id,
            titulo: svc.titulo,
            seccionesSeleccionadas: svc.secciones?.map(s => s.id) || [],
          }]);
        }
      }
    }
  };

  const handleRecalcular = () => {
    if (baseCalculada > 0) {
      setBase(baseCalculada);
      setBaseManual(false);
    }
  };

  // Multi-service management
  const addServicio = (servicioTitulo: string) => {
    const svc = store.servicios.find(s => s.titulo === servicioTitulo);
    if (!svc) return;
    if (serviciosSeleccionados.some(s => s.servicioId === svc.id)) return;
    setServiciosSeleccionados([...serviciosSeleccionados, {
      servicioId: svc.id,
      titulo: svc.titulo,
      seccionesSeleccionadas: svc.secciones?.map(s => s.id) || [],
    }]);
  };

  const removeServicio = (servicioId: number) => {
    setServiciosSeleccionados(serviciosSeleccionados.filter(s => s.servicioId !== servicioId));
  };

  const toggleSeccion = (servicioId: number, seccionId: number) => {
    setServiciosSeleccionados(serviciosSeleccionados.map(s => {
      if (s.servicioId !== servicioId) return s;
      const has = s.seccionesSeleccionadas.includes(seccionId);
      return { ...s, seccionesSeleccionadas: has ? s.seccionesSeleccionadas.filter(x => x !== seccionId) : [...s.seccionesSeleccionadas, seccionId] };
    }));
  };

  const availableServices = store.servicios.filter(s => s.activo && !serviciosSeleccionados.some(ss => ss.servicioId === s.id));

  const iva = Math.round(base * (ivaPercent / 100) * 100) / 100;
  const total = Math.round((base + iva) * 100) / 100;

  const handleSave = () => {
    onSave({
      clienteId,
      cliente: cliente?.nombre || "",
      razonSocial: cliente?.razonSocial || "",
      cif: cliente?.cif || "",
      direccion: cliente?.direccion || "",
      cpProvincia: cliente?.cpProvincia || "",
      serviciosSeleccionados,
      fecha,
      jornadaHoras,
      jornadaPeriodicidad,
      base,
      iva,
      total,
      estado,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{initial ? "Editar Presupuesto" : "Nuevo Presupuesto"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {/* Cliente */}
          <div>
            <Label>Cliente</Label>
            <Select value={String(clienteId || "")} onValueChange={handleClienteChange}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Seleccionar cliente" /></SelectTrigger>
              <SelectContent>
                {store.clientes.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {cliente && (
            <div className="bg-muted/40 rounded-lg p-3 text-sm space-y-1">
              <p><span className="text-muted-foreground">Razón Social:</span> {cliente.razonSocial}</p>
              <p><span className="text-muted-foreground">CIF:</span> {cliente.cif}</p>
              <p><span className="text-muted-foreground">Dirección:</span> {cliente.direccion}, {cliente.cpProvincia}</p>
            </div>
          )}

          {/* Servicios - Multi-select */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Servicios</Label>
            </div>

            {availableServices.length > 0 && (
              <Select value="" onValueChange={addServicio}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Añadir servicio..." /></SelectTrigger>
                <SelectContent>
                  {availableServices.map(s => <SelectItem key={s.id} value={s.titulo}>{s.titulo}</SelectItem>)}
                </SelectContent>
              </Select>
            )}

            {serviciosSeleccionados.map((sp) => {
              const svc = store.servicios.find(s => s.id === sp.servicioId);
              return (
                <div key={sp.servicioId} className="border rounded-lg p-3 space-y-2 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{sp.titulo}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeServicio(sp.servicioId)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                  {svc?.secciones && svc.secciones.length > 0 && (
                    <div className="space-y-1.5 pl-1">
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Secciones a incluir</Label>
                      {svc.secciones.map(sec => (
                        <div key={sec.id} className="flex items-start gap-2">
                          <Checkbox
                            id={`sec-${sp.servicioId}-${sec.id}`}
                            checked={sp.seccionesSeleccionadas.includes(sec.id)}
                            onCheckedChange={() => toggleSeccion(sp.servicioId, sec.id)}
                            className="mt-0.5"
                          />
                          <label htmlFor={`sec-${sp.servicioId}-${sec.id}`} className="text-sm cursor-pointer">
                            <span className="font-medium">{sec.titulo}</span>
                            <span className="text-muted-foreground block text-xs">{sec.contenido}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {serviciosSeleccionados.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-2">Añade al menos un servicio al presupuesto.</p>
            )}
          </div>

          {/* Jornada laboral */}
          <div className="border rounded-lg p-3 space-y-3 bg-accent/30">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Calculator size={14} /> Jornada laboral y cálculo PVP
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Horas semanales</Label>
                <Input type="number" value={jornadaHoras} onChange={e => setJornadaHoras(Number(e.target.value))} className="mt-1" step="0.5" />
                {cliente && horasSemanalesCliente > 0 && jornadaHoras !== horasSemanalesCliente && (
                  <button type="button" onClick={() => setJornadaHoras(horasSemanalesCliente)} className="text-xs text-primary hover:underline mt-1">
                    Usar {horasSemanalesCliente}h del cliente
                  </button>
                )}
              </div>
              <div>
                <Label className="text-xs">Periodicidad</Label>
                <Select value={jornadaPeriodicidad} onValueChange={setJornadaPeriodicidad}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PERIODICIDADES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {pvpBreakdown && (
              <div className="bg-card rounded-md p-2.5 text-xs space-y-1 border">
                <p className="font-semibold text-card-foreground mb-1">Desglose PVP (Herramientas)</p>
                <div className="flex justify-between"><span className="text-muted-foreground">{jornadaHoras}h × {pvpConfig.precioHora} €/h</span><span>{pvpBreakdown.semanalBase.toLocaleString("es-ES")} €/sem</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">+ Coef. material ({(pvpConfig.coefMaterial * 100).toFixed(0)}%)</span><span>{pvpBreakdown.material.toLocaleString("es-ES")} €</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">+ Coef. baja ({(pvpConfig.coefBaja * 100).toFixed(0)}%)</span><span>{pvpBreakdown.baja.toLocaleString("es-ES")} €</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">+ Vacaciones</span><span>{pvpBreakdown.vacaciones.toLocaleString("es-ES")} €/mes</span></div>
                <div className="flex justify-between border-t pt-1"><span className="text-muted-foreground">Subtotal mensual</span><span>{pvpBreakdown.mensual.toLocaleString("es-ES")} €</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">+ Margen beneficio ({pvpBreakdown.margenPct}%)</span><span>{pvpBreakdown.margenImporte.toLocaleString("es-ES")} €</span></div>
                <div className="flex justify-between border-t pt-1 font-semibold text-card-foreground">
                  <span>Base imponible calculada</span>
                  <span>{pvpBreakdown.total.toLocaleString("es-ES")} €/mes</span>
                </div>
                {base !== pvpBreakdown.total && (
                  <Button type="button" variant="outline" size="sm" className="w-full mt-1" onClick={handleRecalcular}>
                    Aplicar base calculada ({pvpBreakdown.total.toLocaleString("es-ES")} €)
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Fecha y base */}
          <div><Label>Fecha</Label><Input type="date" value={fecha} onChange={e => setFecha(e.target.value)} className="mt-1" /></div>
          <div>
            <Label>Base imponible (€) — editable</Label>
            <Input type="number" value={base} onChange={e => { setBase(Number(e.target.value)); setBaseManual(true); }} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm text-muted-foreground">
            <p>IVA ({ivaPercent}%): {iva.toLocaleString("es-ES")} €</p>
            <p className="font-semibold text-card-foreground">Total: {total.toLocaleString("es-ES")} €</p>
          </div>
          <div>
            <Label>Estado</Label>
            <Select value={estado} onValueChange={setEstado}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="enviado">Enviado</SelectItem>
                <SelectItem value="aceptado">Aceptado</SelectItem>
                <SelectItem value="rechazado">Rechazado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button onClick={handleSave}>Guardar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
