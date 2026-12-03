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

export const ROLES_BANDERA = ["Abanderado/a", "Primera escolta", "Segunda escolta"] as const;

export const BANDERAS_COLEGIO = [
  "Bandera Argentina",
  "Bandera de Salta",
  "Bandera del colegio",
];

export const BANDERAS_IGLESIA = [
  "Bandera Argentina",
  "Bandera de Salta",
  "Bandera de la iglesia",
];

export function rolDeBandera(indice: number, cantidad: number): string {
  const grupo = Math.floor(indice / 3);
  if (grupo < 0 || grupo >= cantidad) return "";
  return ROLES_BANDERA[indice % 3];
}

export function nombreBandera(indice: number, banderas: string[]): string {
  const grupo = Math.floor(indice / 3);
  if (grupo < 0 || grupo >= banderas.length) return "";
  return banderas[grupo];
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

export function aniosEnPromocion(
  alumnos: { promocion: number; aniosCargados: number[] }[],
  promocion: number,
): number[] {
  const anios = new Set<number>();
  for (const alumno of alumnos) {
    if (alumno.promocion !== promocion) continue;
    for (const anio of alumno.aniosCargados) anios.add(anio);
  }
  return [...anios].sort((a, b) => a - b);
}

export function etiquetaPromocion(
  alumnos: { promocion: number; aniosCargados: number[] }[],
  promocion: number,
): string {
  const detalle = aniosEnPromocion(alumnos, promocion).map(etiquetaAnio).join(", ");
  return detalle ? `Promoción ${promocion} · ${detalle}` : `Promoción ${promocion}`;
}

export function avisoDePromocion(
  alumnos: { promocion: number; aniosCargados: number[] }[],
  elegida: number | "todas",
): string | null {
  if (elegida === "todas") return null;
  const aqui = aniosEnPromocion(alumnos, elegida);
  if (aqui.length === 0) return null;
  const deCuarto = alumnos.filter((alumno) => alumno.aniosCargados.includes(4));
  const promosCuarto = [...new Set(deCuarto.map((alumno) => alumno.promocion))].sort((a, b) => a - b);
  if (!aqui.includes(4) && deCuarto.length > 0) {
    const donde = promosCuarto.map((anio) => String(anio)).join(" y ");
    return `Los ${deCuarto.length} boletines de 4° corresponden a la promoción ${donde}. En la promoción ${elegida} están cargados ${aqui.map(etiquetaAnio).join(", ")}, y el listado marca «falta 4°». El nombre y el DNI de cada boletín de 4° pertenecen a esa otra camada.`;
  }
  const anteriores = [1, 2, 3].filter((anio) => !aqui.includes(anio));
  if (aqui.includes(4) && anteriores.length > 0) {
    return `La promoción ${elegida} tiene cargado ${aqui.map(etiquetaAnio).join(", ")}. Los boletines de ${anteriores.map(etiquetaAnio).join(", ")} de estos alumnos no están entre los PDF.`;
  }
  return null;
}

export function divisionVisible(division: string): string {
  return division.replace(/\s+[MT]$/i, "").trim();
}

export function fmtCurso(anio: number, division: string): string {
  return `${etiquetaAnio(anio)} ${divisionVisible(division)}`.trim();
}
