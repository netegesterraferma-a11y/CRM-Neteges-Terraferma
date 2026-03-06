import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";

const EMPRESA = {
  nombre: "NETEGES TERRAFERMA S.L.U.",
  cif: "CIF B25517079",
  direccion: "C/ Comte de Vinatesa, 12 - 25001 LLEIDA",
  telefono: "Tel. 973 21 31 22 · Fax. 973 20 36 48",
  email: "terraferma-net@hotmail.com",
  logoUrl: "/images/logo-terraferma.png",
};

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// ── PDF list export with logo ──
export async function exportListPdf(
  title: string,
  headers: string[],
  rows: string[][],
  filename: string
) {
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();

  // Logo
  try {
    const img = await loadImage(EMPRESA.logoUrl);
    doc.addImage(img, "PNG", 10, 8, 45, 22);
  } catch {}

  // Company info top-right
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text(EMPRESA.nombre, pageWidth - 15, 14, { align: "right" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(EMPRESA.direccion, pageWidth - 15, 19, { align: "right" });
  doc.text(EMPRESA.telefono, pageWidth - 15, 23, { align: "right" });
  doc.text(EMPRESA.email, pageWidth - 15, 27, { align: "right" });

  // Line
  doc.setDrawColor(20, 100, 80);
  doc.setLineWidth(0.5);
  doc.line(10, 34, pageWidth - 10, 34);

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 60, 90);
  doc.text(title, 10, 44);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(130, 130, 130);
  doc.text(`Generado: ${new Date().toLocaleDateString("es-ES")}`, 10, 49);

  // Table
  (doc as any).autoTable({
    startY: 54,
    head: [headers],
    body: rows,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [20, 100, 80], textColor: 255, fontStyle: "bold" },
    margin: { left: 10, right: 10 },
  });

  doc.save(filename);
}

// ── Excel export with header ──
export function exportListExcel(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string
) {
  const wb = XLSX.utils.book_new();

  // Build data with company header rows
  const data: (string | number)[][] = [
    [EMPRESA.nombre],
    [EMPRESA.direccion],
    [EMPRESA.telefono + " · " + EMPRESA.email],
    [],
    [title, "", "", `Fecha: ${new Date().toLocaleDateString("es-ES")}`],
    [],
    headers,
    ...rows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);

  // Column widths
  ws["!cols"] = headers.map(() => ({ wch: 20 }));

  // Merge company name across columns
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: headers.length - 1 } },
  ];

  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
  XLSX.writeFile(wb, filename);
}
