import { useState } from "react";
import { PageHeader } from "@/components/PageShell";
import { DataToolbar } from "@/components/DataToolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { addServicio, updateServicio, deleteServicio, type Servicio } from "@/lib/store";
import { ServicioDialog } from "@/components/dialogs/ServicioDialog";
import { exportListPdf, exportListExcel } from "@/exports/listExports";
import { toast } from "sonner";

export default function ServiciosPage() {
  const { servicios } = useStore();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Servicio | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const filtered = servicios.filter((s) =>
    s.titulo.toLowerCase().includes(search.toLowerCase())
  );

  const toggleExpand = (id: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSave = (data: Omit<Servicio, "id">) => {
    if (editing) {
      updateServicio(editing.id, data);
      toast.success("Servicio actualizado");
    } else {
      addServicio(data);
      toast.success("Servicio creado");
    }
  };

  const handleDelete = (id: number, titulo: string) => {
    if (confirm(`¿Eliminar el servicio "${titulo}"?`)) {
      deleteServicio(id);
      toast.success("Servicio eliminado");
    }
  };

  const headers = ["Título", "Secciones", "Estado"];
  const getRows = () => filtered.map(s => [
    s.titulo,
    s.secciones?.map(sec => `${sec.titulo}: ${sec.contenido}`).join(" | ") || "",
    s.activo ? "Activo" : "Inactivo",
  ]);

  return (
    <>
      <PageHeader title="Servicios de Limpieza" description="Catálogo de servicios disponibles">
        <Badge variant="secondary">{servicios.filter(s => s.activo).length} activos</Badge>
      </PageHeader>

      <DataToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar servicio..."
        onAdd={() => { setEditing(null); setDialogOpen(true); }}
        addLabel="Nuevo servicio"
        onExportExcel={() => { exportListExcel("Servicios", headers, getRows(), "servicios.xlsx"); toast.success("Excel descargado"); }}
        onExportPDF={() => { exportListPdf("Catálogo de Servicios", headers, getRows(), "servicios.pdf"); toast.success("PDF descargado"); }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s) => (
          <div key={s.id} className="bg-card rounded-xl border p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <h3 className="font-display font-semibold text-card-foreground">{s.titulo}</h3>
              <Badge variant={s.activo ? "default" : "secondary"} className="text-xs shrink-0">
                {s.activo ? "Activo" : "Inactivo"}
              </Badge>
            </div>

            {s.secciones && s.secciones.length > 0 && (
              <div className="space-y-1">
                <button
                  onClick={() => toggleExpand(s.id)}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {expanded.has(s.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  {s.secciones.length} {s.secciones.length === 1 ? "sección" : "secciones"}
                </button>
                {expanded.has(s.id) && (
                  <div className="space-y-2 mt-2">
                    {s.secciones.map(sec => (
                      <div key={sec.id} className="bg-muted/40 rounded-lg p-3">
                        <p className="text-xs font-semibold text-foreground mb-1">{sec.titulo}</p>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{sec.contenido}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-1 pt-2 border-t mt-auto">
              <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setDialogOpen(true); }}><Pencil size={14} className="mr-1" /> Editar</Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(s.id, s.titulo)}><Trash2 size={14} className="mr-1" /> Eliminar</Button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full text-center text-muted-foreground py-8">No se encontraron servicios</p>
        )}
      </div>

      <ServicioDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} initial={editing} />
    </>
  );
}
