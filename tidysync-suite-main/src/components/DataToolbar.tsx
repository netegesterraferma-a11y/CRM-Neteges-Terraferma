import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileSpreadsheet, FileText, Search, Plus } from "lucide-react";

interface DataToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  onAdd?: () => void;
  addLabel?: string;
  onExportExcel?: () => void;
  onExportPDF?: () => void;
  children?: ReactNode;
}

export function DataToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  onAdd,
  addLabel = "Añadir",
  onExportExcel,
  onExportPDF,
  children,
}: DataToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      <div className="relative flex-1 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="pl-9"
        />
      </div>
      <div className="flex items-center gap-2 ml-auto">
        {children}
        {onExportExcel && (
          <Button variant="outline" size="sm" onClick={onExportExcel}>
            <FileSpreadsheet size={16} className="mr-1.5" /> Excel
          </Button>
        )}
        {onExportPDF && (
          <Button variant="outline" size="sm" onClick={onExportPDF}>
            <FileText size={16} className="mr-1.5" /> PDF
          </Button>
        )}
        {onAdd && (
          <Button size="sm" onClick={onAdd}>
            <Plus size={16} className="mr-1.5" /> {addLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
