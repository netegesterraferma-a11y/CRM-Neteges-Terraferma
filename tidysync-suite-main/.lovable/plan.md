

## Plan: CRM Completo para Empresa de Limpieza - Revision Integral

La mayor parte de la funcionalidad ya esta implementada. Este plan se centra en los cambios pendientes y mejoras necesarias para cumplir todos los requisitos.

### Cambios Principales

#### 1. Modelo de datos - Jornada vinculada a trabajadores (`src/lib/store.ts`)

- Ampliar `AsignacionTrabajador` para incluir `horarioSemanal: HorarioDia[]` dentro de cada asignacion
- Actualizar `HorarioDia` para incluir `horaInicio` y `horaFin` (tipo string "HH:MM") ademas de `horas` (calculado automaticamente)
- Eliminar `horarioSemanal` y `jornadaHoras` del nivel raiz de `Cliente` (se mueven dentro de cada trabajador asignado)
- Actualizar la migracion en `load()` para compatibilidad con datos existentes

```text
AsignacionTrabajador {
  trabajadorId: number
  fechaInicio: string
  fechaFin?: string
  horarioSemanal: HorarioDia[]  // NUEVO
}

HorarioDia {
  dia: string
  horaInicio: string   // "08:00" - NUEVO
  horaFin: string      // "13:00" - NUEVO
  horas: number        // calculado automaticamente
}
```

#### 2. Dialogo de Cliente (`src/components/dialogs/ClienteDialog.tsx`)

- Pestana "Jornada": en lugar de un horario global, mostrar una seccion por cada trabajador asignado (de la pestana "Trabajadores")
- Cada seccion muestra el nombre del trabajador y una tabla Lunes-Domingo con inputs tipo `time` para hora inicio y hora fin
- Calculo automatico de horas diarias (fin - inicio) y total semanal por trabajador
- Mostrar total general de horas de todos los trabajadores combinados
- Mantener la seleccion de periodicidad y servicio de limpieza

#### 3. Vista de Clientes (`src/pages/ClientesPage.tsx`)

- En la fila expandida, mostrar el horario desglosado por trabajador
- Formato: "Maria Garcia: Lun 08:00-13:00 (5h), Mar 08:00-12:00 (4h) | Total: 9h/semana"
- Actualizar las columnas de exportacion para reflejar horas por trabajador

#### 4. Vista de Trabajadores (`src/pages/TrabajadoresPage.tsx`)

- En la fila expandida, leer los horarios desde los clientes asignados (relacion inversa)
- Mostrar el calendario consolidado: suma de horas de todos los clientes del trabajador

#### 5. Calendario (`src/pages/CalendarioPage.tsx`)

- Alimentar la vista semanal desde los horarios por trabajador dentro de cada cliente
- Los filtros por trabajador/cliente siguen funcionando igual

#### 6. Presupuesto PDF (`src/exports/presupuestoPdf.ts`)

- Sin cambios estructurales; la base imponible sigue leyendose del campo `pvp` del cliente

#### 7. Migracion de datos

- En `load()`, si un cliente tiene `horarioSemanal` a nivel raiz pero sus `trabajadoresAsignados` no lo tienen, migrar el horario al primer trabajador asignado
- Inicializar `horarioSemanal` vacio en asignaciones nuevas

### Archivos a modificar

1. `src/lib/store.ts` - Interfaces, datos por defecto, migracion
2. `src/components/dialogs/ClienteDialog.tsx` - Formulario con jornada por trabajador
3. `src/pages/ClientesPage.tsx` - Vista expandida con horarios por trabajador
4. `src/pages/TrabajadoresPage.tsx` - Vista consolidada de horas
5. `src/pages/CalendarioPage.tsx` - Lectura de horarios desde asignaciones

### Resultado esperado

Al abrir un cliente:
1. Pestana "Trabajadores": se anaden/quitan trabajadores con fechas
2. Pestana "Jornada": aparece automaticamente una seccion por cada trabajador donde se definen hora inicio y fin para cada dia de la semana
3. Cada trabajador muestra su total de horas semanal y se ve el total global del cliente

