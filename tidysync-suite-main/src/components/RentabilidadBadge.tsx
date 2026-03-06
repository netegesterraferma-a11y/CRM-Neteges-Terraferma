import { cn } from "@/lib/utils";

type SemaforoLevel = "alta" | "media" | "baja";

interface RentabilidadBadgeProps {
  rentabilidad: number;
  className?: string;
}

export function getRentabilidadLevel(rentabilidad: number): SemaforoLevel {
  if (rentabilidad < 0) return "baja";
  if (rentabilidad < 200) return "media";
  return "alta";
}

export function RentabilidadBadge({ rentabilidad, className }: RentabilidadBadgeProps) {
  const level = getRentabilidadLevel(rentabilidad);

  const styles = {
    alta: "bg-success/15 text-success",
    media: "bg-warning/15 text-warning",
    baja: "bg-destructive/15 text-destructive",
  };

  const labels = {
    alta: "🟢 Saludable",
    media: "🟡 Baja",
    baja: "🔴 Negativa",
  };

  return (
    <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold", styles[level], className)}>
      {labels[level]}
    </span>
  );
}
