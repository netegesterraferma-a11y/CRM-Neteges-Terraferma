import jsPDF from "jspdf";
import "jspdf-autotable";

const EMPRESA = {
  nombre: "NETEGES TERRAFERMA S.L.U.",
  cif: "CIF B25517079",
  direccion: "C/ Comte de Vinatesa, 12 - 25001 LLEIDA",
  telefono: "Tel. 973 21 31 22 · 636 911 557",
  email: "terraferma-net@hotmail.com",
  logoUrl: "/images/logo-terraferma.png",
};

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

interface TrabajadorData {
  codigo: string;
  nombre: string;
  dni: string;
  ss: string;
  direccion: string;
  telefono: string;
}

interface HorarioCliente {
  clienteNombre: string;
  horario: { dia: string; horaInicio: string; horaFin: string; horas: number }[];
}

interface JornadaLegacy {
  id: number;
  dia: string;
  cliente: string;
  horaInicio: string;
  horaFin: string;
}

export async function exportTrabajadorPdf(
  trabajador: TrabajadorData,
  centrosNombres: string[],
  horarioClientes: HorarioCliente[],
  jornadasLegacy: JornadaLegacy[],
  totalHoras: number
) {
  const doc = new jsPDF("p", "mm", "a4");
  const pw = doc.internal.pageSize.getWidth();

  // ── Header with logo + company info ──
  try {
    const img = await loadImage(EMPRESA.logoUrl);
    doc.addImage(img, "PNG", 10, 8, 45, 22);
  } catch {}

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text(EMPRESA.nombre, pw - 15, 14, { align: "right" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(EMPRESA.direccion, pw - 15, 19, { align: "right" });
  doc.text(EMPRESA.telefono, pw - 15, 23, { align: "right" });
  doc.text(EMPRESA.email, pw - 15, 27, { align: "right" });

  doc.setDrawColor(20, 100, 80);
  doc.setLineWidth(0.5);
  doc.line(10, 34, pw - 10, 34);

  // ── Title ──
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("Ficha de Trabajador", 10, 44);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(130, 130, 130);
  doc.text(`Generado: ${new Date().toLocaleDateString("es-ES")}`, 10, 49);

  // ── Personal data table ──
  const datosRows = [
    ["Código", trabajador.codigo],
    ["Nombre", trabajador.nombre],
    ["DNI", trabajador.dni],
    ["Nº Seguridad Social", trabajador.ss],
    ["Dirección", trabajador.direccion],
    ["Teléfono", trabajador.telefono],
  ];

  (doc as any).autoTable({
    startY: 54,
    body: datosRows,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 45, textColor: [80, 80, 80] },
      1: { cellWidth: "auto" },
    },
    margin: { left: 10, right: 10 },
  });

  let y = (doc as any).lastAutoTable.finalY + 6;

  // ── Centros de trabajo ──
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("Centros de Trabajo", 10, y);
  y += 2;

  if (centrosNombres.length > 0) {
    (doc as any).autoTable({
      startY: y,
      body: centrosNombres.map(c => [c]),
      theme: "striped",
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [20, 100, 80] },
      margin: { left: 10, right: 10 },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  } else {
    y += 4;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(130, 130, 130);
    doc.text("Sin centros asignados", 10, y);
    y += 8;
  }

  // ── Calendario semanal ──
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("Calendario Semanal", 10, y);
  y += 2;

  if (horarioClientes.length > 0) {
    horarioClientes.forEach(hc => {
      (doc as any).autoTable({
        startY: y,
        head: [[{ content: hc.clienteNombre, colSpan: 4, styles: { halign: "left" } }], ["Día", "Hora inicio", "Hora fin", "Horas"]],
        body: DIAS.map(dia => {
          const h = hc.horario.find(x => x.dia === dia);
          return [dia, h && h.horas > 0 ? h.horaInicio : "—", h && h.horas > 0 ? h.horaFin : "—", h ? h.horas.toFixed(1) : "0.0"];
        }),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [20, 100, 80], textColor: 255, fontStyle: "bold" },
        margin: { left: 10, right: 10 },
      });
      y = (doc as any).lastAutoTable.finalY + 4;
    });
  } else if (jornadasLegacy.length > 0) {
    const body = DIAS.map(dia => {
      const slots = jornadasLegacy.filter(j => j.dia === dia);
      if (slots.length > 0) return [dia, slots.map(s => s.cliente).join(", "), slots.map(s => s.horaInicio).join(", "), slots.map(s => s.horaFin).join(", ")];
      return [dia, "—", "—", "—"];
    });
    (doc as any).autoTable({
      startY: y,
      head: [["Día", "Cliente", "Hora inicio", "Hora fin"]],
      body,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [20, 100, 80], textColor: 255, fontStyle: "bold" },
      margin: { left: 10, right: 10 },
    });
    y = (doc as any).lastAutoTable.finalY + 4;
  } else {
    y += 4;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(130, 130, 130);
    doc.text("Sin horario asignado", 10, y);
    y += 8;
  }

  // ── Total horas ──
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text(`Total horas semanales: ${totalHoras.toFixed(1)} h`, 10, y + 2);

  // ── Open in new tab ──
  const pdfBlob = doc.output("blob");
  const url = URL.createObjectURL(pdfBlob);
  window.open(url, "_blank");
}
