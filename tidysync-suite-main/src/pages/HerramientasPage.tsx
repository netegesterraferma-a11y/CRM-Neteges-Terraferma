import { useState } from "react";
import { PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Save, TrendingUp, Download, Upload, RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { updateConfiguracion, aplicarIpc, restaurarTarifas, downloadDataAsJson, importAllData } from "@/lib/store";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { toast } from "sonner";

export default function HerramientasPage() {
  const { configuracion } = useStore();
  const [costes, setCostes] = useState(configuracion.costes);
  const [pvp, setPvp] = useState(configuracion.pvp);
  const [ipcAno, setIpcAno] = useState(new Date().getFullYear());
  const [ipcPorcentaje, setIpcPorcentaje] = useState(configuracion.ipc.porcentaje);
  const [ivaPercent, setIvaPercent] = useState(configuracion.ivaPercent || 21);

  const saveCostes = () => { updateConfiguracion({ costes }); toast.success("Costes guardados"); };
  const savePvp = () => { updateConfiguracion({ pvp }); toast.success("PVP guardado"); };
  const saveIva = () => { updateConfiguracion({ ivaPercent }); toast.success("IVA actualizado"); };

  const handleAplicarIpc = () => {
    if (!confirm(`¿Aplicar IPC del ${ipcPorcentaje}% a TODOS los PVP de clientes para el año ${ipcAno}? Se guardará un backup automático.`)) return;
    aplicarIpc(ipcAno, ipcPorcentaje);
    toast.success(`IPC ${ipcPorcentaje}% aplicado. Backup guardado.`);
  };

  const handleRestaurar = (ano: number) => {
    if (!confirm(`¿Restaurar las tarifas anteriores al IPC del año ${ano}?`)) return;
    restaurarTarifas(ano);
    toast.success(`Tarifas del año ${ano} restauradas`);
  };

  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          importAllData(ev.target?.result as string);
          toast.success("Datos importados correctamente");
          window.location.reload();
        } catch {
          toast.error("Error al importar. Verifica el formato JSON.");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const historial = configuracion.historialTarifas || [];

  return (
    <>
      <PageHeader title="Herramientas" description="Configuración de costes, PVP, IPC y backup" />

      <Tabs defaultValue="costes">
        <TabsList className="mb-6 flex flex-wrap">
          <TabsTrigger value="costes">Precio Costes</TabsTrigger>
          <TabsTrigger value="pvp">Precio PVP</TabsTrigger>
          <TabsTrigger value="ipc">IPC Anual</TabsTrigger>
          <TabsTrigger value="iva">IVA</TabsTrigger>
          <TabsTrigger value="historial">Historial Tarifas</TabsTrigger>
          <TabsTrigger value="datos">Datos / Backup</TabsTrigger>
        </TabsList>

        <TabsContent value="costes">
          <div className="bg-card rounded-xl border p-6 max-w-lg">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Precio de Costes</h2>
            <div className="space-y-4">
              <div><Label>Precio hora/semana (€)</Label><Input type="number" value={costes.precioHora} onChange={e => setCostes({ ...costes, precioHora: Number(e.target.value) })} className="mt-1" step="0.01" /></div>
              <div><Label>Parte proporcional de vacaciones (€/mes)</Label><Input type="number" value={costes.vacaciones} onChange={e => setCostes({ ...costes, vacaciones: Number(e.target.value) })} className="mt-1" /></div>
              <div><Label>Coeficiente material de limpieza</Label><Input type="number" value={costes.coefMaterial} onChange={e => setCostes({ ...costes, coefMaterial: Number(e.target.value) })} step="0.01" className="mt-1" /></div>
              <div><Label>Coeficiente de baja</Label><Input type="number" value={costes.coefBaja} onChange={e => setCostes({ ...costes, coefBaja: Number(e.target.value) })} step="0.01" className="mt-1" /></div>
              <Button onClick={saveCostes}><Save size={16} className="mr-1.5" /> Guardar costes</Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="pvp">
          <div className="bg-card rounded-xl border p-6 max-w-lg">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Precio de PVP</h2>
            <div className="space-y-4">
              <div><Label>Precio hora/semana (€)</Label><Input type="number" value={pvp.precioHora} onChange={e => setPvp({ ...pvp, precioHora: Number(e.target.value) })} className="mt-1" step="0.01" /></div>
              <div><Label>Parte proporcional de vacaciones (€/mes)</Label><Input type="number" value={pvp.vacaciones} onChange={e => setPvp({ ...pvp, vacaciones: Number(e.target.value) })} className="mt-1" /></div>
              <div><Label>Coeficiente material de limpieza</Label><Input type="number" value={pvp.coefMaterial} onChange={e => setPvp({ ...pvp, coefMaterial: Number(e.target.value) })} step="0.01" className="mt-1" /></div>
              <div><Label>Coeficiente de baja</Label><Input type="number" value={pvp.coefBaja} onChange={e => setPvp({ ...pvp, coefBaja: Number(e.target.value) })} step="0.01" className="mt-1" /></div>
              <div><Label>Margen de beneficio (%)</Label><Input type="number" value={pvp.margen} onChange={e => setPvp({ ...pvp, margen: Number(e.target.value) })} className="mt-1" />
                <p className="text-xs text-muted-foreground mt-1">Porcentaje sobre la suma de todos los apartados PVP</p>
              </div>
              <Button onClick={savePvp}><Save size={16} className="mr-1.5" /> Guardar PVP</Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ipc">
          <div className="bg-card rounded-xl border p-6 max-w-lg">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Aplicar IPC Anual</h2>
            <div className="space-y-4">
              <div><Label>Año</Label><Input type="number" value={ipcAno} onChange={e => setIpcAno(Number(e.target.value))} className="mt-1" /></div>
              <div><Label>Porcentaje IPC (%)</Label><Input type="number" value={ipcPorcentaje} onChange={e => setIpcPorcentaje(Number(e.target.value))} className="mt-1" step="0.1" /></div>
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-3 flex items-start gap-2">
                <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">
                  Se actualizarán TODOS los PVP de clientes. Se guarda backup automático para poder restaurar en caso de error.
                </p>
              </div>
              <Button variant="default" onClick={handleAplicarIpc}><TrendingUp size={16} className="mr-1.5" /> Aplicar IPC a todos los clientes</Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="iva">
          <div className="bg-card rounded-xl border p-6 max-w-lg">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Porcentaje de IVA</h2>
            <div className="space-y-4">
              <div><Label>IVA (%)</Label><Input type="number" value={ivaPercent} onChange={e => setIvaPercent(Number(e.target.value))} className="mt-1" step="0.5" /></div>
              <Button onClick={saveIva}><Save size={16} className="mr-1.5" /> Guardar IVA</Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="historial">
          <div className="bg-card rounded-xl border p-6 max-w-2xl">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Historial de Tarifas por Año</h2>
            {historial.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay registros de IPC aplicados.</p>
            ) : (
              <div className="space-y-4">
                {historial.map((h, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <Badge variant="secondary">{h.ano}</Badge>
                        <span className="text-sm ml-2">IPC: {h.porcentajeIpc}% · {new Date(h.fecha).toLocaleDateString("es-ES")}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" onClick={() => {
                          const headers = ["Cliente", "PVP Anterior", "PVP Nuevo"];
                          const rows = h.tarifas.map(t => [t.clienteNombre, `${t.pvpAnterior} €`, `${t.pvpNuevo} €`]);
                          exportListPdf(`Tarifas IPC ${h.ano} (${h.porcentajeIpc}%)`, headers, rows, `tarifas_${h.ano}.pdf`);
                        }}><Download size={14} className="mr-1" /> PDF</Button>
                        <Button variant="outline" size="sm" className="text-warning" onClick={() => handleRestaurar(h.ano)}>
                          <RotateCcw size={14} className="mr-1" /> Restaurar
                        </Button>
                      </div>
                    </div>
                    <table className="w-full text-xs">
                      <thead><tr className="text-muted-foreground"><th className="text-left py-1">Cliente</th><th className="text-right py-1">Anterior</th><th className="text-right py-1">Nuevo</th></tr></thead>
                      <tbody>
                        {h.tarifas.map((t, j) => (
                          <tr key={j} className="border-t">
                            <td className="py-1">{t.clienteNombre}</td>
                            <td className="text-right py-1">{t.pvpAnterior.toLocaleString("es-ES")} €</td>
                            <td className="text-right py-1 font-medium">{t.pvpNuevo.toLocaleString("es-ES")} €</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="datos">
          <div className="bg-card rounded-xl border p-6 max-w-lg">
            <h2 className="font-display font-semibold text-lg text-card-foreground mb-4">Backup y Restauración de Datos</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Exporta todos los datos del CRM como archivo JSON para tener un backup.
            </p>
            <div className="space-y-3">
              <Button onClick={() => { downloadDataAsJson(); toast.success("Archivo JSON descargado"); }} className="w-full justify-start">
                <Download size={16} className="mr-2" /> Descargar backup (JSON)
              </Button>
              <Button variant="outline" onClick={handleImport} className="w-full justify-start">
                <Upload size={16} className="mr-2" /> Importar datos desde JSON
              </Button>
            </div>
            <div className="mt-6 bg-warning/10 border border-warning/20 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                Al importar datos se reemplazarán TODOS los datos actuales.
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
