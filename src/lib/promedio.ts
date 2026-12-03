export type Nota = number | null;

export type Materia = {
  nombre: string;
  t1: Nota;
  t2: Nota;
  t3: Nota;
  final: Nota;
  diciembre: Nota;
  febrero: Nota;
  definitiva: Nota;
  excluir: boolean;
};

export type AnioBase = {
  anio: number;
  periodo: number;
  promedio: number;
  inasistencias: number;
  materiasConNota: number;
  division: string;
  turno: string;
  orientacion: string;
  ciclo: string;
};

export function notaUsada(materia: Materia): Nota {
  if (materia.excluir) return null;
  if (materia.definitiva != null) return materia.definitiva;
  if (materia.febrero != null) return materia.febrero;
  if (materia.diciembre != null) return materia.diciembre;
  if (materia.final != null) return materia.final;
  return null;
}

export function origenNota(materia: Materia): string {
  if (materia.excluir) return "No cuenta";
  if (materia.definitiva != null) return "Definitiva";
  if (materia.febrero != null) return "Febrero";
  if (materia.diciembre != null) return "Diciembre";
  if (materia.final != null) return "Final";
  return "Sin nota";
}

export function promedioAnual(materias: Materia[]): {
  promedio: number;
  materiasConNota: number;
} {
  const notas = materias
    .map(notaUsada)
    .filter((nota): nota is number => nota != null);
  if (notas.length === 0) return { promedio: 0, materiasConNota: 0 };
  const promedio = notas.reduce((suma, nota) => suma + nota, 0) / notas.length;
  return { promedio, materiasConNota: notas.length };
}

export function ultimosPorAnio<T extends { anio: number; periodo: number }>(
  filas: T[],
): T[] {
  const porAnio = new Map<number, T>();
  for (const fila of filas) {
    const previa = porAnio.get(fila.anio);
    if (!previa || fila.periodo > previa.periodo) porAnio.set(fila.anio, fila);
  }
  return [...porAnio.values()].sort((a, b) => a.anio - b.anio);
}

export function cerrarResumen(anios: AnioBase[]) {
  const deLaBase = anios.filter((anio) => anio.anio >= 1 && anio.anio <= 4);
  const cuarto = anios.find((anio) => anio.anio === 4);
  const masAlto = anios.reduce((mejor, actual) => {
    if (actual.anio > mejor.anio) return actual;
    if (actual.anio === mejor.anio && actual.periodo > mejor.periodo) return actual;
    return mejor;
  });
  const promocion = cuarto
    ? cuarto.periodo
    : masAlto.periodo + (4 - masAlto.anio);
  const sumaPromedios = deLaBase.reduce((suma, anio) => suma + anio.promedio, 0);
  const aniosCargados = deLaBase.map((anio) => anio.anio);
  const actual = anios.reduce((mejor, item) => {
    if (item.anio > mejor.anio) return item;
    if (item.anio === mejor.anio && item.periodo > mejor.periodo) return item;
    return mejor;
  });
  return {
    promocion,
    promedioGeneral: deLaBase.length > 0 ? sumaPromedios / deLaBase.length : null,
    sumaPromedios,
    inasistenciasTotal: deLaBase.reduce(
      (suma, anio) => suma + anio.inasistencias,
      0,
    ),
    aniosCargados,
    completo: [1, 2, 3, 4].every((anio) => aniosCargados.includes(anio)),
    anioActual: actual.anio,
    divisionActual: actual.division,
    turnoActual: actual.turno,
    orientacion: actual.orientacion,
    ciclo: actual.ciclo,
    periodoActual: actual.periodo,
    promedios: deLaBase.map((anio) => ({
      anio: anio.anio,
      periodo: anio.periodo,
      promedio: anio.promedio,
      inasistencias: anio.inasistencias,
      materiasConNota: anio.materiasConNota,
      division: anio.division,
      turno: anio.turno,
    })),
  };
}

export function compararMerito(
  a: { promedioGeneral: number | null; inasistenciasTotal: number; nombre: string },
  b: { promedioGeneral: number | null; inasistenciasTotal: number; nombre: string },
) {
  const izquierda = a.promedioGeneral ?? -1;
  const derecha = b.promedioGeneral ?? -1;
  if (derecha !== izquierda) return derecha - izquierda;
  if (a.inasistenciasTotal !== b.inasistenciasTotal) {
    return a.inasistenciasTotal - b.inasistenciasTotal;
  }
  return a.nombre.localeCompare(b.nombre, "es");
}

export function distincion(puesto: number, oficial: boolean): string {
  if (!oficial) return "";
  if (puesto === 1) return "Abanderado/a";
  if (puesto === 2) return "Primera escolta";
  if (puesto === 3) return "Segunda escolta";
  return "";
}

export function etiquetaAnio(anio: number): string {
  return `${anio}°`;
}

export function fmtNota(valor: number | null | undefined): string {
  if (valor == null || Number.isNaN(valor)) return "—";
  return valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtCurso(anio: number, division: string, turno: string): string {
  const partes = [`${etiquetaAnio(anio)} ${division}`.trim()];
  if (turno) partes.push(turno);
  return partes.join(" · ");
}
