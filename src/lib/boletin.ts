import { promedioAnual, type Materia } from "./promedio.ts";

export type Texto = { x: number; y: number; s: string };

export type BoletinLeido = {
  dni: string;
  nombre: string;
  nacimiento: string;
  telefono: string;
  domicilio: string;
  tutor: string;
  anio: number;
  division: string;
  turno: string;
  periodo: number;
  ciclo: string;
  orientacion: string;
  promovido: boolean | null;
  promovidoA: string;
  inasistencias: number;
  materias: Materia[];
  fuente: string;
  pagina: number;
  avisos: string[];
  promedio: number;
};

export type ResultadoPagina =
  | { ok: true; boletin: BoletinLeido }
  | { ok: false; pagina: number; fuente: string; error: string };

const ETIQUETAS = [
  /^AÑO:/i,
  /^DIVISION:/i,
  /^DIVISIÓN:/i,
  /^TURNO:/i,
  /^PER[IÍ]ODO/i,
  /^ESTUDIANTE:/i,
  /^D\.?N\.?I/i,
  /^PROMOVIDO A:/i,
  /^PROMOVIDO:/i,
  /^LUGAR Y FECHA/i,
  /^DOMICILIO:/i,
  /^PADRE\/TUTOR:/i,
  /^TEL[EÉ]F/i,
  /^C\.P/i,
];

function limpiar(texto: string): string {
  return texto.replace(/\s+/g, " ").trim();
}

function titulo(texto: string): string {
  const menores = new Set(["y", "de", "la", "del", "las", "los", "e", "en"]);
  return limpiar(texto)
    .toLocaleLowerCase("es-AR")
    .split(" ")
    .map((palabra, indice) => {
      if (indice > 0 && menores.has(palabra)) return palabra;
      return palabra.charAt(0).toLocaleUpperCase("es-AR") + palabra.slice(1);
    })
    .join(" ");
}

function nombrePropio(texto: string): string {
  return texto
    .replace(/\s+,/g, ",")
    .replace(/,\s*/g, ", ")
    .toLocaleLowerCase("es-AR")
    .replace(/(^|[\s,])(\p{L})/gu, (_todo, separador: string, letra: string) => {
      return separador + letra.toLocaleUpperCase("es-AR");
    });
}

function mismaLinea(a: number, b: number, tolerancia = 4): boolean {
  return Math.abs(a - b) <= tolerancia;
}

function esEtiqueta(texto: string): boolean {
  return ETIQUETAS.some((regla) => regla.test(texto));
}

function buscar(items: Texto[], regla: RegExp): Texto | undefined {
  return items.find((item) => regla.test(item.s));
}

function valorHasta(
  items: Texto[],
  etiqueta: RegExp,
  opciones?: { minX?: number; maxX?: number },
): string {
  const item = items.find(
    (candidato) =>
      etiqueta.test(candidato.s) &&
      (opciones?.minX == null || candidato.x >= opciones.minX),
  );
  if (!item) return "";
  const enLaEtiqueta = limpiar(item.s.replace(etiqueta, "").replace(/^[:\s]+/, ""));
  const siguientes = items
    .filter(
      (otro) =>
        otro !== item &&
        mismaLinea(otro.y, item.y) &&
        otro.x > item.x + 1 &&
        (opciones?.maxX == null || otro.x < opciones.maxX),
    )
    .sort((a, b) => a.x - b.x);
  const partes = enLaEtiqueta ? [enLaEtiqueta] : [];
  for (const siguiente of siguientes) {
    if (esEtiqueta(siguiente.s) && !etiqueta.test(siguiente.s)) break;
    partes.push(siguiente.s);
  }
  return limpiar(partes.join(" "));
}

function bloque(items: Texto[], etiqueta: RegExp): string {
  const item = buscar(items, etiqueta);
  if (!item) return "";
  const primera = valorHasta(items, etiqueta);
  const extra = items
    .filter(
      (otro) =>
        otro.y < item.y - 3 &&
        otro.y > item.y - 28 &&
        otro.x >= item.x - 2 &&
        otro.x < item.x + 360 &&
        !esEtiqueta(otro.s) &&
        otro.s !== "-",
    )
    .sort((a, b) => b.y - a.y || a.x - b.x)
    .map((otro) => otro.s);
  return limpiar([primera, ...extra].filter(Boolean).join(" "));
}

function numeroAnio(texto: string): number | null {
  const match = texto.match(/(\d+)\s*(?:er|do|ro|to|°|º)?\s*año/i);
  if (!match) return null;
  const anio = Number(match[1]);
  return anio >= 1 && anio <= 7 ? anio : null;
}

function anioPromovido(texto: string): string {
  const anio = numeroAnio(texto);
  return anio ? `${anio}° año` : titulo(texto);
}

function promovidoDe(texto: string): boolean | null {
  const normal = texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase();
  if (normal.startsWith("SI")) return true;
  if (normal.startsWith("NO")) return false;
  return null;
}

function notaDe(texto: string): number | null {
  if (!/^\d{1,2}([.,]\d{1,2})?$/.test(texto)) return null;
  const valor = Number(texto.replace(",", "."));
  if (!Number.isFinite(valor)) return null;
  return valor;
}

function filaY(items: Texto[], regla: RegExp, minimoY: number): number | null {
  const item = items.find(
    (candidato) => candidato.x < 150 && candidato.y >= minimoY && regla.test(candidato.s),
  );
  return item ? item.y : null;
}

function masCercano<T extends { x?: number; y?: number }>(
  origen: number,
  opciones: T[],
  clave: "x" | "y",
  maximo: number,
): T | null {
  let mejor: T | null = null;
  let distancia = maximo;
  for (const opcion of opciones) {
    const valor = opcion[clave];
    if (valor == null) continue;
    const delta = Math.abs(valor - origen);
    if (delta < distancia) {
      mejor = opcion;
      distancia = delta;
    }
  }
  return mejor;
}

function materiasDe(items: Texto[], avisos: string[]): Materia[] {
  const encabezados = items
    .filter(
      (item) =>
        item.y >= 316 &&
        item.y <= 348 &&
        item.x >= 145 &&
        item.x <= 735 &&
        notaDe(item.s) == null &&
        !/inasistenc/i.test(item.s),
    )
    .sort((a, b) => a.x - b.x || b.y - a.y);

  const columnas: { x: number; ultimo: number; partes: string[] }[] = [];
  for (const item of encabezados) {
    const ultima = columnas.at(-1);
    if (!ultima || item.x - ultima.ultimo > 24) {
      columnas.push({ x: item.x, ultimo: item.x, partes: [item.s] });
    } else {
      ultima.partes.push(item.s);
      ultima.ultimo = item.x;
    }
  }

  const filas: { clave: keyof Materia; y: number }[] = [];
  const definir = (clave: keyof Materia, y: number | null) => {
    if (y != null) filas.push({ clave, y });
  };
  definir("t1", filaY(items, /^1\s*[°º]$/, 110));
  definir("t2", filaY(items, /^2\s*[°º]$/, 110));
  definir("t3", filaY(items, /^3\s*[°º]$/, 110));
  definir("final", filaY(items, /^CALIFICACI[ÓO]N FINAL$/i, 150));
  definir("diciembre", filaY(items, /^DICIEMBRE$/i, 110));
  definir("febrero", filaY(items, /^FEBRERO$/i, 110));
  definir("definitiva", filaY(items, /^CALIFICACI[ÓO]N DEFINITIVA$/i, 110));

  const celdas = new Map<string, Materia>();
  for (const columna of columnas) {
    celdas.set(String(columna.x), {
      nombre: titulo(columna.partes.join(" ")),
      t1: null,
      t2: null,
      t3: null,
      final: null,
      diciembre: null,
      febrero: null,
      definitiva: null,
      excluir: false,
    });
  }

  for (const item of items) {
    const nota = notaDe(item.s);
    if (nota == null || item.x < 145 || item.x > 735 || item.y < 108 || item.y > 320) {
      continue;
    }
    const columna = masCercano(item.x, columnas, "x", 26);
    const fila = masCercano(item.y, filas, "y", 16);
    if (!columna || !fila) {
      avisos.push(`Quedó una nota (${item.s}) fuera de la grilla.`);
      continue;
    }
    const materia = celdas.get(String(columna.x));
    if (!materia) continue;
    const clave = fila.clave;
    if (clave === "nombre" || clave === "excluir") continue;
    materia[clave] = nota;
  }

  return [...celdas.values()];
}

function inasistenciasDe(items: Texto[]): number {
  const numeros = items.filter((item) => {
    return item.x >= 720 && item.x <= 830 && item.y >= 80 && item.y <= 120 && notaDe(item.s) != null;
  });
  const elegido = masCercano(97, numeros.map((item) => ({ ...item })), "y", 20);
  return elegido ? notaDe(elegido.s) ?? 0 : 0;
}

export function parseBoletinItems(
  items: Texto[],
  fuente: string,
  pagina: number,
): ResultadoPagina {
  const esBoletin = items.some((item) => /BOLET[IÍ]N DE CALIFICACIONES/i.test(item.s));
  if (!esBoletin) {
    return { ok: false, pagina, fuente, error: "La página no es un boletín de calificaciones." };
  }

  const anioLabel = buscar(items, /^AÑO:/i);
  const orientacionLabel = buscar(items, /^ORIENTACI[ÓO]N:/i);
  const cicloLabel = buscar(items, /NIVEL SECUNDARIO - CICLO/i);
  const avisos: string[] = [];

  const anioTexto = valorHasta(items, /^AÑO:/i);
  const anio = numeroAnio(anioTexto);
  const division = titulo(valorHasta(items, /^DIVISI[ÓO]N:/i));
  const turno = titulo(valorHasta(items, /^TURNO:/i));
  const periodoTexto = valorHasta(items, /^PER[IÍ]ODO/i);
  const periodoMatch = periodoTexto.match(/20\d{2}/);
  const periodo = periodoMatch ? Number(periodoMatch[0]) : null;
  const nombre = nombrePropio(valorHasta(items, /^ESTUDIANTE:/i));
  const dni = (valorHasta(items, /^D\.?N\.?I/i).match(/\d{6,10}/) ?? [""])[0];
  const nacimiento = bloque(items, /^LUGAR Y FECHA/i)
    .replace(/^de nacimiento:\s*/i, "")
    .replace(/\s+-\s*$/, "")
    .trim();
  const domicilio = valorHasta(items, /^DOMICILIO:/i, { minX: 400 });
  const tutor = valorHasta(items, /^PADRE\/TUTOR:/i);
  const telefono = valorHasta(items, /^TEL[EÉ]F/i).replace(/^-\s*$/, "");
  const promovido = promovidoDe(valorHasta(items, /^PROMOVIDO:/i));
  const promovidoA = anioPromovido(valorHasta(items, /^PROMOVIDO A:/i));

  let orientacion = "";
  if (orientacionLabel) {
    const tope = anioLabel ? anioLabel.x - 6 : 760;
    orientacion = titulo(
      items
        .filter(
          (item) =>
            item.x >= orientacionLabel.x + 8 &&
            item.x < tope &&
            item.y <= orientacionLabel.y + 10 &&
            item.y >= orientacionLabel.y - 18 &&
            !esEtiqueta(item.s),
        )
        .sort((a, b) => b.y - a.y || a.x - b.x)
        .map((item) => item.s)
        .join(" "),
    );
  }

  let ciclo = "";
  if (cicloLabel) {
    const tope = orientacionLabel ? orientacionLabel.x - 4 : 340;
    ciclo = titulo(
      items
        .filter(
          (item) =>
            item !== cicloLabel &&
            item.x >= 80 &&
            item.x < tope &&
            item.y <= cicloLabel.y + 10 &&
            item.y >= cicloLabel.y - 16 &&
            !esEtiqueta(item.s) &&
            !/ESCUELA|DOMICILIO|LOCALIDAD|NOMBRE/i.test(item.s),
        )
        .sort((a, b) => b.y - a.y || a.x - b.x)
        .map((item) => item.s)
        .join(" "),
    );
  }

  const materias = materiasDe(items, avisos);
  if (!nombre || !dni || !anio || !periodo) {
    return {
      ok: false,
      pagina,
      fuente,
      error: "No se pudo leer el alumno, el DNI, el año o el período lectivo.",
    };
  }
  if (materias.length < 5) {
    return {
      ok: false,
      pagina,
      fuente,
      error: `Se leyeron solo ${materias.length} materias. Revisá que el PDF sea el boletín digital.`,
    };
  }

  for (const materia of materias) {
    const tiene =
      materia.final != null ||
      materia.diciembre != null ||
      materia.febrero != null ||
      materia.definitiva != null;
    if (!tiene) avisos.push(`${materia.nombre} no tiene calificación final.`);
  }

  const { promedio } = promedioAnual(materias);
  if (promedio === 0) avisos.push("Ninguna materia tiene nota para promediar.");

  return {
    ok: true,
    boletin: {
      dni,
      nombre,
      nacimiento,
      telefono: telefono === "-" ? "" : telefono,
      domicilio: domicilio === "-" ? "" : domicilio,
      tutor: tutor === "-" ? "" : tutor,
      anio,
      division,
      turno,
      periodo,
      ciclo,
      orientacion,
      promovido,
      promovidoA,
      inasistencias: inasistenciasDe(items),
      materias,
      fuente,
      pagina,
      avisos,
      promedio,
    },
  };
}
