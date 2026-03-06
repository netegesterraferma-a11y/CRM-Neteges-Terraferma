import jsPDF from "jspdf";
import "jspdf-autotable";
import { getData, type ServicioPresupuesto } from "@/lib/store";

// Helper to open PDF for print
function openPdfForPrint(doc: jsPDF) {
  const pdfBlob = doc.output("blob");
  const url = URL.createObjectURL(pdfBlob);
  const win = window.open(url, "_blank");
  if (win) {
    win.addEventListener("load", () => {
      setTimeout(() => win.print(), 500);
    });
  }
}



interface PresupuestoData {
  id: number;
  clienteId: number;
  cliente: string;
  razonSocial: string;
  cif: string;
  direccion: string;
  cpProvincia: string;
  serviciosSeleccionados: ServicioPresupuesto[];
  fecha: string;
  jornadaHoras?: number;
  jornadaPeriodicidad?: string;
  base: number;
  iva: number;
  total: number;
  estado: string;
}

function getEmpresaConfig() {
  const data = getData();
  const pdf = data.configuracion.pdf;
  return {
    nombre: pdf?.nombreEmpresa || "NETEGES TERRAFERMA S.L.",
    cif: `CIF: ${pdf?.cif || "B25517079"}`,
    direccion: pdf?.direccion || "C/Comte Vinatesa, 12",
    cp: pdf?.cp || "25001 LLEIDA",
    telf1: `TELF: ${pdf?.telefono1 || "973 21 31 22"}`,
    telf2: `      ${pdf?.telefono2 || "636 911 557"}`,
    email: pdf?.email || "terraferma-net@hotmail.com",
    logoUrl: pdf?.logoUrl || "/images/logo-terraferma.png",
    textoLopd: pdf?.textoLopd || "Sus datos serán tratados por NETEGES TERRAFERMA para gestionar el presupuesto solicitado basado en su consentimiento/relación contractual. Puede ejercer sus derechos de acceso, rectificación, supresión y otros en terraferma-net@hotmail.com. Más información en nuestra política de privacidad o por teléfono al 973213122.",
  };
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function formatFechaPresupuesto(fechaStr: string): string {
  const d = new Date(fechaStr);
  return `Lleida, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function buildPresupuestoDoc(p: PresupuestoData): Promise<jsPDF> {
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const data = getData();
  const ivaPercent = data.configuracion.ivaPercent || 21;
  const EMPRESA = getEmpresaConfig();

  // --- HEADER: Logo left, company data right ---
  try {
    const img = await loadImage(EMPRESA.logoUrl);
    doc.addImage(img, "PNG", 15, 10, 40, 28);
  } catch {
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(20, 80, 50);
    doc.text(EMPRESA.nombre, 15, 25);
  }

  // Company data - right aligned
  const rightX = pageWidth - 15;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text(EMPRESA.nombre, rightX, 14, { align: "right" });

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(60, 60, 60);
  doc.text(EMPRESA.cif, rightX, 19, { align: "right" });
  doc.text(EMPRESA.direccion, rightX, 23, { align: "right" });
  doc.text(EMPRESA.cp, rightX, 27, { align: "right" });
  doc.text(EMPRESA.telf1, rightX, 31, { align: "right" });
  doc.text(EMPRESA.telf2, rightX, 35, { align: "right" });
  doc.text(EMPRESA.email, rightX, 39, { align: "right" });

  // --- Separator line ---
  doc.setDrawColor(20, 100, 80);
  doc.setLineWidth(0.6);
  doc.line(15, 44, pageWidth - 15, 44);

  // --- Title and date ---
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("PRESUPUESTO", 15, 56);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Nº: ${String(p.id).padStart(4, "0")}`, 15, 62);
  doc.text(formatFechaPresupuesto(p.fecha), 15, 67);

  // --- Client data ---
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("Datos del cliente:", 15, 79);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 40, 40);
  doc.setFontSize(10);
  doc.text(p.cliente, 15, 85);
  if (p.razonSocial) doc.text(`Razón Social: ${p.razonSocial}`, 15, 90);
  if (p.cif) doc.text(`CIF/DNI: ${p.cif}`, 15, 95);
  if (p.direccion) doc.text(`Dirección: ${p.direccion}`, 15, 100);
  if (p.cpProvincia) doc.text(`C.P. Provincia: ${p.cpProvincia}`, 15, 105);

  // --- Services with sections (multi-service) ---
  let currentY = 115;
  const servicios = p.serviciosSeleccionados || [];

  if (servicios.length > 0) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(20, 60, 90);
    doc.text("Descripción de los servicios:", 15, currentY);
    currentY += 7;

    for (let i = 0; i < servicios.length; i++) {
      const sp = servicios[i];
      const svc = data.servicios.find(s => s.id === sp.servicioId || s.titulo === sp.titulo);

      // Service title
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(20, 80, 50);
      doc.text(`${i + 1}. ${sp.titulo}`, 18, currentY);
      currentY += 5;

      // Selected sections
      if (svc?.secciones && sp.seccionesSeleccionadas.length > 0) {
        const seccionesIncluidas = svc.secciones.filter(s => sp.seccionesSeleccionadas.includes(s.id));
        for (const sec of seccionesIncluidas) {
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(40, 40, 40);
          doc.text(`  - ${sec.titulo}`, 22, currentY);
          currentY += 4.5;

          if (sec.contenido) {
            doc.setFont("helvetica", "normal");
            doc.setTextColor(80, 80, 80);
            const lines = doc.splitTextToSize(sec.contenido, pageWidth - 50);
            doc.text(lines, 26, currentY);
            currentY += lines.length * 4 + 2;
          }

          // Page break check
          if (currentY > 250) {
            doc.addPage();
            currentY = 20;
          }
        }
      }
      currentY += 3;
    }
    currentY += 3;
  }

  // Page break check before table
  if (currentY > 230) {
    doc.addPage();
    currentY = 20;
  }

  // --- Pricing table ---
  const servicioLabel = servicios.map(s => s.titulo).join(", ") || "Servicios";
  (doc as any).autoTable({
    startY: currentY,
    head: [["Concepto / Servicio", "Base Imponible", `IVA (${ivaPercent}%)`, "Total"]],
    body: [[
      servicioLabel,
      `${p.base.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €`,
      `${p.iva.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €`,
      `${p.total.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €`,
    ]],
    styles: { fontSize: 10, cellPadding: 4 },
    headStyles: { fillColor: [20, 100, 80], textColor: 255, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 80 }, 1: { halign: "right" as const }, 2: { halign: "right" as const }, 3: { halign: "right" as const } },
    margin: { left: 15, right: 15 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  // --- Summary: Base + IVA + Total ---
  const fmt = (n: number) => n.toLocaleString("es-ES", { minimumFractionDigits: 2 });
  const summaryX = pageWidth - 18;
  const labelX = pageWidth - 90;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(60, 60, 60);
  doc.text("Base Imponible:", labelX, finalY);
  doc.text(`${fmt(p.base)} €`, summaryX, finalY, { align: "right" });

  doc.text(`IVA (${ivaPercent}%):`, labelX, finalY + 6);
  doc.text(`${fmt(p.iva)} €`, summaryX, finalY + 6, { align: "right" });

  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(labelX, finalY + 9, summaryX, finalY + 9);

  doc.setFillColor(240, 245, 250);
  doc.roundedRect(labelX - 5, finalY + 11, summaryX - labelX + 23, 10, 2, 2, "F");
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text("TOTAL:", labelX, finalY + 18);
  doc.text(`${fmt(p.total)} €`, summaryX, finalY + 18, { align: "right" });

  // --- Signature box ---
  const firmaY = finalY + 35;

  // Page break check
  if (firmaY + 60 > doc.internal.pageSize.getHeight() - 30) {
    doc.addPage();
    const newFirmaY = 20;
    drawSignatureAndLopd(doc, newFirmaY, pageWidth);
  } else {
    drawSignatureAndLopd(doc, firmaY, pageWidth);
  }

  return doc;
}

export async function generarPresupuestoPdf(p: PresupuestoData) {
  const doc = await buildPresupuestoDoc(p);
  const pdfBlob = doc.output("blob");
  const url = URL.createObjectURL(pdfBlob);
  window.open(url, "_blank");
}

export async function imprimirPresupuestoPdf(p: PresupuestoData) {
  const doc = await buildPresupuestoDoc(p);
  openPdfForPrint(doc);
}

function drawSignatureAndLopd(doc: jsPDF, firmaY: number, pageWidth: number) {
  const config = getEmpresaConfig();

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 40, 40);
  doc.text("Aceptación del presupuesto", 15, firmaY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Nombre: ___________________________________", 15, firmaY + 10);
  doc.text("DNI: ______________________________________", 15, firmaY + 18);
  doc.text("Firma:", 15, firmaY + 26);
  doc.rect(15, firmaY + 28, 60, 25);

  // --- LOPD ---
  const lopdY = firmaY + 62;
  doc.setFontSize(6.5);
  doc.setTextColor(130, 130, 130);
  doc.text(config.textoLopd, 15, lopdY, { maxWidth: pageWidth - 30 });
}
