// Persistent JSON-backed store using localStorage

export interface HorarioDia {
  dia: string;
  horaInicio: string; // "08:00"
  horaFin: string;    // "13:00"
  horas: number;      // calculado automáticamente
}

export interface AsignacionTrabajador {
  trabajadorId: number;
  fechaInicio: string;
  fechaFin?: string; // vacío = activo
  horarioSemanal: HorarioDia[];
}

export interface HistorialTrabajador {
  trabajadorId: number;
  trabajadorNombre: string;
  fechaInicio: string;
  fechaFin: string;
  motivo?: string;
}

export interface Cliente {
  id: number;
  codigo: string; // 5 dígitos manual
  nombre: string;
  razonSocial: string;
  cif: string;
  direccion: string;
  cpProvincia: string;
  formaPago: string;
  cuentaBancaria: string;
  telefono: string;
  email: string;
  trabajadoresAsignados: AsignacionTrabajador[];
  historialTrabajadores: HistorialTrabajador[];
  jornadaHoras: number;
  jornadaPeriodicidad: string; // semanal, mensual, bimensual, trimestral, cuatrimestral, semestral, anual
  horarioSemanal: HorarioDia[];
  servicioId: number | null;
  pvp: number; // base imponible sin IVA
  rentabilidad: number;
}

export interface Trabajador {
  id: number;
  codigo: string; // 5 dígitos manual
  nombre: string;
  dni: string;
  ss: string;
  direccion: string;
  telefono: string;
}

export interface SeccionServicio {
  id: number;
  titulo: string;
  contenido: string;
}

export interface Servicio {
  id: number;
  titulo: string;
  secciones: SeccionServicio[];
  activo: boolean;
}

export interface ServicioPresupuesto {
  servicioId: number;
  titulo: string;
  seccionesSeleccionadas: number[];
}

export interface Presupuesto {
  id: number;
  clienteId: number;
  cliente: string;
  razonSocial: string;
  cif: string;
  direccion: string;
  cpProvincia: string;
  /** @deprecated use serviciosSeleccionados */
  servicio?: string;
  /** @deprecated use serviciosSeleccionados */
  seccionesSeleccionadas?: number[];
  serviciosSeleccionados: ServicioPresupuesto[];
  fecha: string;
  jornadaHoras: number;
  jornadaPeriodicidad: string;
  base: number;
  iva: number;
  total: number;
  estado: string;
}

export interface Jornada {
  id: number;
  dia: string;
  clienteId: number;
  cliente: string;
  trabajadorId: number;
  trabajador: string;
  horaInicio: string;
  horaFin: string;
}

export interface TarifaHistorica {
  ano: number;
  porcentajeIpc: number;
  fecha: string;
  tarifas: { clienteId: number; clienteNombre: string; pvpAnterior: number; pvpNuevo: number }[];
}

export interface ConfiguracionPdf {
  nombreEmpresa: string;
  cif: string;
  direccion: string;
  cp: string;
  telefono1: string;
  telefono2: string;
  email: string;
  logoUrl: string;
  textoLopd: string;
}

export interface Configuracion {
  costes: { precioHora: number; vacaciones: number; coefMaterial: number; coefBaja: number };
  pvp: { precioHora: number; vacaciones: number; coefMaterial: number; coefBaja: number; margen: number };
  ipc: { ano: number; porcentaje: number };
  historialTarifas: TarifaHistorica[];
  ivaPercent: number;
  pdf: ConfiguracionPdf;
}

export interface AppData {
  clientes: Cliente[];
  trabajadores: Trabajador[];
  servicios: Servicio[];
  presupuestos: Presupuesto[];
  jornadas: Jornada[];
  configuracion: Configuracion;
}

const STORAGE_KEY = "cleancrm_data";

const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export const emptyHorarioSemanal = (): HorarioDia[] =>
  DIAS_SEMANA.map(d => ({ dia: d, horaInicio: "", horaFin: "", horas: 0 }));

export function calcularHorasDia(horaInicio: string, horaFin: string): number {
  if (!horaInicio || !horaFin) return 0;
  const [hi, mi] = horaInicio.split(":").map(Number);
  const [hf, mf] = horaFin.split(":").map(Number);
  const diff = (hf + mf / 60) - (hi + mi / 60);
  return diff > 0 ? Math.round(diff * 100) / 100 : 0;
}

const defaultData: AppData = {
  clientes: [
    {
      id: 1, codigo: "00001", nombre: "Hotel Mediterráneo", razonSocial: "Hotel Mediterráneo S.L.", cif: "B12345678",
      direccion: "Av. del Mar, 10", cpProvincia: "25001 Lleida", formaPago: "Transferencia", cuentaBancaria: "ES12 3456 7890 1234 5678 90",
      telefono: "961234567", email: "info@hotelmed.com",
      trabajadoresAsignados: [{ trabajadorId: 1, fechaInicio: "2024-01-15", horarioSemanal: DIAS_SEMANA.map(d => ({ dia: d, horaInicio: d === "Sábado" || d === "Domingo" ? "" : "08:00", horaFin: d === "Sábado" || d === "Domingo" ? "" : "12:00", horas: d === "Sábado" || d === "Domingo" ? 0 : 4 })) }],
      historialTrabajadores: [],
      jornadaHoras: 20, jornadaPeriodicidad: "semanal",
      horarioSemanal: [],
      servicioId: 1, pvp: 2400, rentabilidad: 480,
    },
    {
      id: 2, codigo: "00002", nombre: "Oficinas Grupo Sol", razonSocial: "Grupo Sol S.A.", cif: "A87654321",
      direccion: "C/ Sol, 5", cpProvincia: "25002 Lleida", formaPago: "Domiciliación", cuentaBancaria: "ES98 7654 3210 9876 5432 10",
      telefono: "962345678", email: "admin@gruposol.com",
      trabajadoresAsignados: [{ trabajadorId: 2, fechaInicio: "2024-03-01", horarioSemanal: DIAS_SEMANA.map(d => ({ dia: d, horaInicio: d === "Lunes" || d === "Jueves" ? "09:00" : "", horaFin: d === "Lunes" || d === "Jueves" ? "14:00" : "", horas: d === "Lunes" || d === "Jueves" ? 5 : 0 })) }],
      historialTrabajadores: [],
      jornadaHoras: 10, jornadaPeriodicidad: "semanal",
      horarioSemanal: [],
      servicioId: 1, pvp: 1800, rentabilidad: 120,
    },
  ],
  trabajadores: [
    { id: 1, codigo: "00001", nombre: "María García López", dni: "12345678A", ss: "281234567890", direccion: "C/ Mayor, 3, 25001 Lleida", telefono: "600111222" },
    { id: 2, codigo: "00002", nombre: "Carlos Ruiz Martín", dni: "87654321B", ss: "282345678901", direccion: "C/ Menor, 8, 25002 Lleida", telefono: "600333444" },
    { id: 3, codigo: "00003", nombre: "Ana Fernández Díaz", dni: "11223344C", ss: "283456789012", direccion: "Av. Prat, 15, 25001 Lleida", telefono: "600555666" },
  ],
  servicios: [
    { id: 1, titulo: "Limpieza general", secciones: [{ id: 1, titulo: "Descripción general", contenido: "Limpieza completa de oficinas y espacios comunes" }, { id: 2, titulo: "Material incluido", contenido: "Productos de limpieza ecológicos y maquinaria profesional" }], activo: true },
    { id: 2, titulo: "Desinfección", secciones: [{ id: 1, titulo: "Descripción", contenido: "Tratamiento de desinfección profunda" }], activo: true },
    { id: 3, titulo: "Limpieza de cristales", secciones: [{ id: 1, titulo: "Descripción", contenido: "Limpieza de cristales interiores y exteriores" }], activo: true },
    { id: 4, titulo: "Mantenimiento industrial", secciones: [{ id: 1, titulo: "Descripción", contenido: "Limpieza de naves y zonas industriales" }], activo: false },
    { id: 5, titulo: "Limpieza post-obra", secciones: [{ id: 1, titulo: "Descripción", contenido: "Limpieza tras reformas y obras" }], activo: true },
  ],
  presupuestos: [
    { id: 1, clienteId: 1, cliente: "Hotel Mediterráneo", razonSocial: "Hotel Mediterráneo S.L.", cif: "B12345678", direccion: "Av. del Mar, 10", cpProvincia: "25001 Lleida", serviciosSeleccionados: [{ servicioId: 1, titulo: "Limpieza general", seccionesSeleccionadas: [1, 2] }], fecha: "2025-12-01", jornadaHoras: 20, jornadaPeriodicidad: "mensual", base: 2400, iva: 504, total: 2904, estado: "aceptado" },
    { id: 2, clienteId: 2, cliente: "Oficinas Grupo Sol", razonSocial: "Grupo Sol S.A.", cif: "A87654321", direccion: "C/ Sol, 5", cpProvincia: "25002 Lleida", serviciosSeleccionados: [{ servicioId: 1, titulo: "Limpieza general", seccionesSeleccionadas: [] }], fecha: "2025-12-05", jornadaHoras: 10, jornadaPeriodicidad: "mensual", base: 1800, iva: 378, total: 2178, estado: "pendiente" },
  ],
  jornadas: [
    { id: 1, dia: "Lunes", clienteId: 1, cliente: "Hotel Mediterráneo", trabajadorId: 1, trabajador: "María García López", horaInicio: "08:00", horaFin: "12:00" },
    { id: 2, dia: "Lunes", clienteId: 2, cliente: "Oficinas Grupo Sol", trabajadorId: 2, trabajador: "Carlos Ruiz Martín", horaInicio: "09:00", horaFin: "14:00" },
    { id: 3, dia: "Martes", clienteId: 1, cliente: "Hotel Mediterráneo", trabajadorId: 1, trabajador: "María García López", horaInicio: "08:00", horaFin: "12:00" },
    { id: 4, dia: "Jueves", clienteId: 2, cliente: "Oficinas Grupo Sol", trabajadorId: 2, trabajador: "Carlos Ruiz Martín", horaInicio: "09:00", horaFin: "14:00" },
  ],
  configuracion: {
    costes: { precioHora: 12.50, vacaciones: 150, coefMaterial: 0.08, coefBaja: 0.05 },
    pvp: { precioHora: 18.00, vacaciones: 200, coefMaterial: 0.10, coefBaja: 0.06, margen: 15 },
    ipc: { ano: 2025, porcentaje: 3.2 },
    historialTarifas: [],
    ivaPercent: 21,
    pdf: {
      nombreEmpresa: "NETEGES TERRAFERMA S.L.",
      cif: "B25517079",
      direccion: "C/Comte Vinatesa, 12",
      cp: "25001 LLEIDA",
      telefono1: "973 21 31 22",
      telefono2: "636 911 557",
      email: "terraferma-net@hotmail.com",
      logoUrl: "/images/logo-terraferma.png",
      textoLopd: "Sus datos serán tratados por NETEGES TERRAFERMA para gestionar el presupuesto solicitado basado en su consentimiento/relación contractual. Puede ejercer sus derechos de acceso, rectificación, supresión y otros en terraferma-net@hotmail.com. Más información en nuestra política de privacidad o por teléfono al 973213122.",
    },
  },
};

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migration: ensure new fields exist
      if (parsed.clientes) {
        parsed.clientes = parsed.clientes.map((c: any) => {
          const cliente = {
            codigo: "", razonSocial: "", direccion: "", cpProvincia: "", formaPago: "", cuentaBancaria: "",
            trabajadoresAsignados: [], historialTrabajadores: [], jornadaHoras: 0, jornadaPeriodicidad: "semanal",
            horarioSemanal: [], servicioId: null, rentabilidad: 0,
            ...c,
          };
          // Migration: move root-level horarioSemanal into first worker if workers don't have it
          if (cliente.trabajadoresAsignados) {
            cliente.trabajadoresAsignados = cliente.trabajadoresAsignados.map((a: any) => {
              if (!a.horarioSemanal) {
                return { ...a, horarioSemanal: emptyHorarioSemanal() };
              }
              // Migrate old format (no horaInicio/horaFin) to new
              a.horarioSemanal = a.horarioSemanal.map((h: any) => ({
                dia: h.dia,
                horaInicio: h.horaInicio || "",
                horaFin: h.horaFin || "",
                horas: h.horas || 0,
              }));
              return a;
            });
          }
          return cliente;
        });
      }
      if (parsed.trabajadores) {
        parsed.trabajadores = parsed.trabajadores.map((t: any) => ({
          codigo: "", direccion: "", ...t,
        }));
      }
      if (parsed.presupuestos) {
        parsed.presupuestos = parsed.presupuestos.map((p: any) => {
          const migrated = {
            clienteId: 0, razonSocial: "", cif: "", direccion: "", cpProvincia: "", jornadaHoras: 0, jornadaPeriodicidad: "mensual",
            serviciosSeleccionados: [],
            ...p,
          };
          // Migrate old single-service to multi-service
          if (migrated.servicio && (!migrated.serviciosSeleccionados || migrated.serviciosSeleccionados.length === 0)) {
            migrated.serviciosSeleccionados = [{
              servicioId: 0,
              titulo: migrated.servicio,
              seccionesSeleccionadas: migrated.seccionesSeleccionadas || [],
            }];
          }
          return migrated;
        });
      }
      if (parsed.jornadas) {
        parsed.jornadas = parsed.jornadas.map((j: any) => ({
          clienteId: 0, trabajadorId: 0, ...j,
        }));
      }
      if (!parsed.configuracion.historialTarifas) parsed.configuracion.historialTarifas = [];
      if (!parsed.configuracion.ivaPercent) parsed.configuracion.ivaPercent = 21;
      if (!parsed.configuracion.pdf) {
        parsed.configuracion.pdf = {
          nombreEmpresa: "NETEGES TERRAFERMA S.L.",
          cif: "B25517079",
          direccion: "C/Comte Vinatesa, 12",
          cp: "25001 LLEIDA",
          telefono1: "973 21 31 22",
          telefono2: "636 911 557",
          email: "terraferma-net@hotmail.com",
          logoUrl: "/images/logo-terraferma.png",
          textoLopd: "Sus datos serán tratados por NETEGES TERRAFERMA para gestionar el presupuesto solicitado basado en su consentimiento/relación contractual. Puede ejercer sus derechos de acceso, rectificación, supresión y otros en terraferma-net@hotmail.com. Más información en nuestra política de privacidad o por teléfono al 973213122.",
        };
      }
      return parsed;
    }
  } catch { /* ignore */ }
  save(defaultData);
  return { ...defaultData };
}

function save(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ── Reactive listeners ──
type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify() { listeners.forEach(fn => fn()); }

// ── Public API ──
let _data = load();

export function getData(): AppData { return _data; }

function nextId<T extends { id: number }>(arr: T[]): number {
  return arr.length === 0 ? 1 : Math.max(...arr.map(x => x.id)) + 1;
}

// Clientes
export function addCliente(c: Omit<Cliente, "id">) { const item = { ...c, id: nextId(_data.clientes) } as Cliente; _data.clientes.push(item); save(_data); notify(); }
export function updateCliente(id: number, c: Partial<Cliente>) { _data.clientes = _data.clientes.map(x => x.id === id ? { ...x, ...c } : x); save(_data); notify(); }
export function deleteCliente(id: number) { _data.clientes = _data.clientes.filter(x => x.id !== id); save(_data); notify(); }

// Trabajadores
export function addTrabajador(t: Omit<Trabajador, "id">) { const item = { ...t, id: nextId(_data.trabajadores) } as Trabajador; _data.trabajadores.push(item); save(_data); notify(); }
export function updateTrabajador(id: number, t: Partial<Trabajador>) { _data.trabajadores = _data.trabajadores.map(x => x.id === id ? { ...x, ...t } : x); save(_data); notify(); }
export function deleteTrabajador(id: number) { _data.trabajadores = _data.trabajadores.filter(x => x.id !== id); save(_data); notify(); }

// Servicios
export function addServicio(s: Omit<Servicio, "id">) { const item = { ...s, id: nextId(_data.servicios) } as Servicio; _data.servicios.push(item); save(_data); notify(); }
export function updateServicio(id: number, s: Partial<Servicio>) { _data.servicios = _data.servicios.map(x => x.id === id ? { ...x, ...s } : x); save(_data); notify(); }
export function deleteServicio(id: number) { _data.servicios = _data.servicios.filter(x => x.id !== id); save(_data); notify(); }

// Presupuestos
export function addPresupuesto(p: Omit<Presupuesto, "id">) { const item = { ...p, id: nextId(_data.presupuestos) } as Presupuesto; _data.presupuestos.push(item); save(_data); notify(); }
export function updatePresupuesto(id: number, p: Partial<Presupuesto>) { _data.presupuestos = _data.presupuestos.map(x => x.id === id ? { ...x, ...p } : x); save(_data); notify(); }
export function deletePresupuesto(id: number) { _data.presupuestos = _data.presupuestos.filter(x => x.id !== id); save(_data); notify(); }

// Jornadas
export function addJornada(j: Omit<Jornada, "id">) { const item = { ...j, id: nextId(_data.jornadas) } as Jornada; _data.jornadas.push(item); save(_data); notify(); }
export function updateJornada(id: number, j: Partial<Jornada>) { _data.jornadas = _data.jornadas.map(x => x.id === id ? { ...x, ...j } : x); save(_data); notify(); }
export function deleteJornada(id: number) { _data.jornadas = _data.jornadas.filter(x => x.id !== id); save(_data); notify(); }

// Configuración
export function updateConfiguracion(c: Partial<Configuracion>) { _data.configuracion = { ..._data.configuracion, ...c }; save(_data); notify(); }

// ── IPC Application with backup ──
export function aplicarIpc(ano: number, porcentaje: number) {
  const backup: TarifaHistorica = {
    ano,
    porcentajeIpc: porcentaje,
    fecha: new Date().toISOString(),
    tarifas: _data.clientes.map(c => ({
      clienteId: c.id,
      clienteNombre: c.nombre,
      pvpAnterior: c.pvp,
      pvpNuevo: Math.round(c.pvp * (1 + porcentaje / 100) * 100) / 100,
    })),
  };
  _data.configuracion.historialTarifas.push(backup);
  _data.clientes = _data.clientes.map(c => ({
    ...c,
    pvp: Math.round(c.pvp * (1 + porcentaje / 100) * 100) / 100,
  }));
  _data.configuracion.ipc = { ano, porcentaje };
  save(_data);
  notify();
}

export function restaurarTarifas(ano: number) {
  const tarifa = _data.configuracion.historialTarifas.find(t => t.ano === ano);
  if (!tarifa) return;
  tarifa.tarifas.forEach(t => {
    _data.clientes = _data.clientes.map(c => c.id === t.clienteId ? { ...c, pvp: t.pvpAnterior } : c);
  });
  _data.configuracion.historialTarifas = _data.configuracion.historialTarifas.filter(t => t.ano !== ano);
  save(_data);
  notify();
}

// ── Cálculos de rentabilidad ──
export function calcularCosteJornada(horasSemanales: number, config: Configuracion["costes"]): number {
  const costeSemanalBase = horasSemanales * config.precioHora;
  const costeSemanal = costeSemanalBase * (1 + config.coefMaterial + config.coefBaja);
  const costeMensual = (costeSemanal * 52) / 12 + config.vacaciones;
  return Math.round(costeMensual * 100) / 100;
}

export function calcularPvpJornada(horasSemanales: number, config: Configuracion["pvp"]): number {
  const pvpSemanalBase = horasSemanales * config.precioHora;
  const pvpSemanal = pvpSemanalBase * (1 + config.coefMaterial + config.coefBaja);
  const pvpMensual = (pvpSemanal * 52) / 12 + config.vacaciones;
  const pvpConMargen = pvpMensual * (1 + config.margen / 100);
  return Math.round(pvpConMargen * 100) / 100;
}

// ── Import / Export ──
export function exportAllData(): string {
  return JSON.stringify(_data, null, 2);
}

export function importAllData(json: string) {
  const parsed = JSON.parse(json) as AppData;
  _data = parsed;
  save(_data);
  notify();
}

export function downloadDataAsJson() {
  const blob = new Blob([exportAllData()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cleancrm_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function resetToDefaults() {
  _data = JSON.parse(JSON.stringify(defaultData));
  save(_data);
  notify();
}
