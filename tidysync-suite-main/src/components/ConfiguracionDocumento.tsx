import { useState, useEffect } from "react";
import { useStore } from "@/hooks/useStore";
import { updateConfiguracion, type ConfiguracionPdf } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Save, RotateCcw, Building2, Phone, Mail, FileText, Image, Upload } from "lucide-react";

export function ConfiguracionDocumento() {
  const store = useStore();
  const pdfConfig = store.configuracion.pdf;

  const [form, setForm] = useState<ConfiguracionPdf>({ ...pdfConfig });

  useEffect(() => {
    setForm({ ...pdfConfig });
  }, [pdfConfig]);

  const update = (field: keyof ConfiguracionPdf, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    updateConfiguracion({ pdf: form });
    toast.success("Configuración del documento guardada");
  };

  const handleReset = () => {
    setForm({ ...pdfConfig });
    toast.info("Cambios descartados");
  };

  const hasChanges = JSON.stringify(form) !== JSON.stringify(pdfConfig);

  return (
    <div className="space-y-6">
      {/* Datos de la empresa */}
      <div className="bg-card rounded-xl border p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Building2 size={18} className="text-primary" />
          <h3 className="font-semibold text-card-foreground">Datos de la empresa</h3>
        </div>
        <p className="text-sm text-muted-foreground">Estos datos aparecerán en la cabecera de todos los presupuestos PDF.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Nombre de la empresa</Label>
            <Input value={form.nombreEmpresa} onChange={e => update("nombreEmpresa", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>CIF</Label>
            <Input value={form.cif} onChange={e => update("cif", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Dirección</Label>
            <Input value={form.direccion} onChange={e => update("direccion", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>C.P. y Ciudad</Label>
            <Input value={form.cp} onChange={e => update("cp", e.target.value)} className="mt-1" />
          </div>
        </div>
      </div>

      {/* Contacto */}
      <div className="bg-card rounded-xl border p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Phone size={18} className="text-primary" />
          <h3 className="font-semibold text-card-foreground">Contacto</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Teléfono 1</Label>
            <Input value={form.telefono1} onChange={e => update("telefono1", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Teléfono 2</Label>
            <Input value={form.telefono2} onChange={e => update("telefono2", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={form.email} onChange={e => update("email", e.target.value)} className="mt-1" />
          </div>
        </div>
      </div>

      {/* Logo */}
      <div className="bg-card rounded-xl border p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Image size={18} className="text-primary" />
          <h3 className="font-semibold text-card-foreground">Logotipo</h3>
        </div>
        <p className="text-sm text-muted-foreground">Sube un archivo desde tu ordenador o introduce una URL manualmente.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Subir logo</Label>
            <div className="mt-1">
              <label className="flex items-center gap-2 cursor-pointer border border-dashed rounded-lg p-3 hover:bg-muted/40 transition-colors">
                <Upload size={16} className="text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Seleccionar archivo...</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2 * 1024 * 1024) {
                      toast.error("El archivo es demasiado grande (máx. 2MB)");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      update("logoUrl", reader.result as string);
                      toast.success("Logo cargado correctamente");
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <Label>O introducir URL</Label>
            <Input value={form.logoUrl.startsWith("data:") ? "" : form.logoUrl} onChange={e => update("logoUrl", e.target.value)} className="mt-1" placeholder="/images/logo.png o https://..." />
          </div>
        </div>

        {form.logoUrl && (
          <div className="flex items-center gap-3 bg-muted/40 rounded-lg p-3">
            <img
              src={form.logoUrl}
              alt="Preview del logo"
              className="h-14 w-auto object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            <span className="text-xs text-muted-foreground">Vista previa del logo</span>
            {form.logoUrl.startsWith("data:") && (
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Archivo subido</span>
            )}
          </div>
        )}
      </div>

      {/* LOPD */}
      <div className="bg-card rounded-xl border p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <FileText size={18} className="text-primary" />
          <h3 className="font-semibold text-card-foreground">Texto de protección de datos (LOPD)</h3>
        </div>
        <p className="text-sm text-muted-foreground">Este texto aparecerá al pie de cada presupuesto PDF.</p>

        <div>
          <Label>Texto LOPD</Label>
          <Textarea
            value={form.textoLopd}
            onChange={e => update("textoLopd", e.target.value)}
            className="mt-1 min-h-[120px]"
            placeholder="Sus datos serán tratados por..."
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 sticky bottom-0 bg-background/80 backdrop-blur-sm py-3 -mx-1 px-1 border-t">
        <Button variant="outline" onClick={handleReset} disabled={!hasChanges}>
          <RotateCcw size={15} className="mr-1.5" /> Descartar cambios
        </Button>
        <Button onClick={handleSave} disabled={!hasChanges}>
          <Save size={15} className="mr-1.5" /> Guardar configuración
        </Button>
      </div>
    </div>
  );
}
