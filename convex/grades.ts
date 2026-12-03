import { v } from "convex/values";
import {
  cerrarResumen,
  promedioAnual,
  type AnioBase,
  type Materia,
} from "../src/lib/promedio";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./authz";
import { boletinValidator, materiaValidator } from "./schema";

type Identidad = {
  nombre: string;
  nacimiento: string;
  telefono: string;
  domicilio: string;
  tutor: string;
};

function preferir(siguiente: string, anterior: string) {
  return siguiente.trim() ? siguiente.trim() : anterior;
}

function puntajeNacimiento(texto: string) {
  if (!texto) return 0;
  return (/\p{L}/u.test(texto) ? 2 : 0) + 1;
}

function elegirNacimiento(nuevo: string, anterior: string) {
  const limpio = nuevo.trim().replace(/\s+-\s*$/, "");
  const previo = anterior
    .trim()
    .replace(/\s+-\s*$/, "")
    .replace(/^de nacimiento:\s*/i, "");
  const nuevoPuntaje = puntajeNacimiento(limpio);
  const previoPuntaje = puntajeNacimiento(previo);
  if (nuevoPuntaje !== previoPuntaje) return nuevoPuntaje > previoPuntaje ? limpio : previo;
  return limpio.length >= previo.length ? limpio : previo;
}

function elegirDomicilio(nuevo: string, anterior: string) {
  const limpio = nuevo.trim();
  if (limpio && limpio !== "-") return limpio;
  const previo = anterior.normalize("NFD").replace(/\p{M}/gu, "");
  if (/nuestro senor/i.test(previo) || anterior.trim() === "-") return "";
  return anterior;
}

function resumenDe(filas: Doc<"trayectorias">[]) {
  const porAnio = new Map<number, Doc<"trayectorias">>();
  for (const fila of filas) {
    const previa = porAnio.get(fila.anio);
    if (!previa || fila.periodo > previa.periodo) porAnio.set(fila.anio, fila);
  }
  const anios: AnioBase[] = [...porAnio.values()].map((fila) => ({
    anio: fila.anio,
    periodo: fila.periodo,
    promedio: fila.promedio,
    inasistencias: fila.inasistencias,
    materiasConNota: fila.materiasConNota,
    division: fila.division,
    turno: fila.turno,
    orientacion: fila.orientacion,
    ciclo: fila.ciclo,
  }));
  return cerrarResumen(anios);
}

async function recalcular(
  ctx: MutationCtx,
  studentId: Id<"students">,
  identidad?: Identidad,
) {
  const alumno = await ctx.db.get(studentId);
  if (!alumno) return false;
  const filas = await ctx.db
    .query("trayectorias")
    .withIndex("by_student", (q) => q.eq("studentId", studentId))
    .take(40);
  if (filas.length === 0) {
    await ctx.db.delete(studentId);
    return false;
  }
  await ctx.db.patch(studentId, {
    nombre: preferir(identidad?.nombre ?? "", alumno.nombre),
    nacimiento: identidad ? identidad.nacimiento : alumno.nacimiento,
    telefono: preferir(identidad?.telefono ?? "", alumno.telefono),
    domicilio: identidad ? identidad.domicilio : alumno.domicilio,
    tutor: preferir(identidad?.tutor ?? "", alumno.tutor),
    ...resumenDe(filas),
  });
  return true;
}

function ficha(alumno: Doc<"students">) {
  return {
    id: alumno._id,
    dni: alumno.dni,
    nombre: alumno.nombre,
    nacimiento: alumno.nacimiento,
    telefono: alumno.telefono,
    domicilio: alumno.domicilio,
    tutor: alumno.tutor,
    promocion: alumno.promocion,
    anioActual: alumno.anioActual,
    divisionActual: alumno.divisionActual,
    turnoActual: alumno.turnoActual,
    orientacion: alumno.orientacion,
    ciclo: alumno.ciclo,
    periodoActual: alumno.periodoActual,
    promedios: alumno.promedios,
    promedioGeneral: alumno.promedioGeneral,
    sumaPromedios: alumno.sumaPromedios,
    inasistenciasTotal: alumno.inasistenciasTotal,
    aniosCargados: alumno.aniosCargados,
    completo: alumno.completo,
  };
}

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const alumnos = await ctx.db
      .query("students")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(5000);
    return alumnos.map(ficha);
  },
});

export const obtener = query({
  args: { id: v.id("students") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const alumno = await ctx.db.get(args.id);
    if (!alumno || alumno.ownerId !== user._id) return null;
    const trayectorias = await ctx.db
      .query("trayectorias")
      .withIndex("by_student", (q) => q.eq("studentId", args.id))
      .take(40);
    trayectorias.sort((a, b) => a.anio - b.anio || a.periodo - b.periodo);
    return {
      alumno: ficha(alumno),
      trayectorias: trayectorias.map((fila) => ({
        id: fila._id,
        anio: fila.anio,
        division: fila.division,
        turno: fila.turno,
        periodo: fila.periodo,
        ciclo: fila.ciclo,
        orientacion: fila.orientacion,
        promovido: fila.promovido,
        promovidoA: fila.promovidoA,
        inasistencias: fila.inasistencias,
        promedio: fila.promedio,
        materiasConNota: fila.materiasConNota,
        materias: fila.materias,
        fuente: fila.fuente,
      })),
    };
  },
});

export const importar = mutation({
  args: { boletines: v.array(boletinValidator) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.boletines.length > 40) {
      throw new Error("Subí los boletines de a 40 páginas.");
    }
    let aniosNuevos = 0;
    let aniosActualizados = 0;
    const tocados = new Map<Id<"students">, Identidad>();

    for (const boletin of args.boletines) {
      const dni = boletin.dni.replace(/\D/g, "");
      if (dni.length < 6) throw new Error(`El DNI de ${boletin.nombre} no es válido.`);
      if (boletin.anio < 1 || boletin.anio > 7) {
        throw new Error(`El año de ${boletin.nombre} no es válido.`);
      }
      const calculo = promedioAnual(boletin.materias as Materia[]);
      const base = {
        anio: boletin.anio,
        periodo: boletin.periodo,
        promedio: calculo.promedio,
        inasistencias: boletin.inasistencias,
        materiasConNota: calculo.materiasConNota,
        division: boletin.division.trim(),
        turno: boletin.turno.trim(),
        orientacion: boletin.orientacion.trim(),
        ciclo: boletin.ciclo.trim(),
      };
      let alumno = await ctx.db
        .query("students")
        .withIndex("by_owner_dni", (q) => q.eq("ownerId", user._id).eq("dni", dni))
        .unique();
      if (!alumno) {
        const id = await ctx.db.insert("students", {
          dni,
          nombre: boletin.nombre.trim(),
          nacimiento: boletin.nacimiento.trim(),
          telefono: boletin.telefono.trim(),
          domicilio: boletin.domicilio.trim(),
          tutor: boletin.tutor.trim(),
          ownerId: user._id,
          ...cerrarResumen([base]),
        });
        alumno = await ctx.db.get(id);
      }
      if (!alumno) throw new Error("No se pudo guardar el alumno.");

      const trayectoria = {
        studentId: alumno._id,
        ownerId: user._id,
        dni,
        anio: boletin.anio,
        division: base.division,
        turno: base.turno,
        periodo: boletin.periodo,
        ciclo: base.ciclo,
        orientacion: base.orientacion,
        promovido: boletin.promovido,
        promovidoA: boletin.promovidoA.trim(),
        inasistencias: boletin.inasistencias,
        promedio: calculo.promedio,
        materiasConNota: calculo.materiasConNota,
        materias: boletin.materias,
        fuente: boletin.fuente,
      };
      const existente = await ctx.db
        .query("trayectorias")
        .withIndex("by_owner_dni_anio_periodo", (q) =>
          q
            .eq("ownerId", user._id)
            .eq("dni", dni)
            .eq("anio", boletin.anio)
            .eq("periodo", boletin.periodo),
        )
        .unique();
      if (existente) {
        await ctx.db.patch(existente._id, trayectoria);
        aniosActualizados++;
      } else {
        await ctx.db.insert("trayectorias", trayectoria);
        aniosNuevos++;
      }
      const previa = tocados.get(alumno._id);
      tocados.set(alumno._id, {
        nombre: preferir(boletin.nombre, previa?.nombre ?? alumno.nombre),
        nacimiento: elegirNacimiento(boletin.nacimiento, previa?.nacimiento ?? alumno.nacimiento),
        telefono: preferir(boletin.telefono, previa?.telefono ?? alumno.telefono),
        domicilio: elegirDomicilio(boletin.domicilio, previa?.domicilio ?? alumno.domicilio),
        tutor: preferir(boletin.tutor, previa?.tutor ?? alumno.tutor),
      });
    }

    for (const [id, identidad] of tocados) await recalcular(ctx, id, identidad);
    return { aniosNuevos, aniosActualizados, alumnos: tocados.size };
  },
});

export const guardarTrayectoria = mutation({
  args: {
    id: v.id("trayectorias"),
    materias: v.array(materiaValidator),
    inasistencias: v.number(),
    division: v.string(),
    turno: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const fila = await ctx.db.get(args.id);
    if (!fila || fila.ownerId !== user._id) throw new Error("Ese año ya no está cargado.");
    const calculo = promedioAnual(args.materias as Materia[]);
    await ctx.db.patch(args.id, {
      materias: args.materias,
      inasistencias: args.inasistencias,
      division: args.division.trim(),
      turno: args.turno.trim(),
      promedio: calculo.promedio,
      materiasConNota: calculo.materiasConNota,
    });
    await recalcular(ctx, fila.studentId);
  },
});

export const actualizarAlumno = mutation({
  args: {
    id: v.id("students"),
    nombre: v.string(),
    dni: v.string(),
    nacimiento: v.string(),
    telefono: v.string(),
    domicilio: v.string(),
    tutor: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const alumno = await ctx.db.get(args.id);
    if (!alumno || alumno.ownerId !== user._id) throw new Error("El alumno no existe.");
    const dni = args.dni.replace(/\D/g, "");
    const nombre = args.nombre.trim();
    if (!nombre) throw new Error("El nombre no puede quedar vacío.");
    if (dni.length < 6) throw new Error("El DNI no es válido.");
    const otro = await ctx.db
      .query("students")
      .withIndex("by_owner_dni", (q) => q.eq("ownerId", user._id).eq("dni", dni))
      .unique();
    if (otro && otro._id !== alumno._id) {
      throw new Error("Ya hay otro alumno con ese DNI en tu cuenta.");
    }
    await ctx.db.patch(alumno._id, {
      nombre,
      dni,
      nacimiento: args.nacimiento.trim(),
      telefono: args.telefono.trim(),
      domicilio: args.domicilio.trim(),
      tutor: args.tutor.trim(),
    });
    if (dni !== alumno.dni) {
      const filas = await ctx.db
        .query("trayectorias")
        .withIndex("by_student", (q) => q.eq("studentId", alumno._id))
        .take(40);
      for (const fila of filas) await ctx.db.patch(fila._id, { dni });
    }
  },
});

export const borrarTrayectoria = mutation({
  args: { id: v.id("trayectorias") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const fila = await ctx.db.get(args.id);
    if (!fila || fila.ownerId !== user._id) return { quedaElAlumno: false };
    await ctx.db.delete(fila._id);
    const quedaElAlumno = await recalcular(ctx, fila.studentId);
    return { quedaElAlumno };
  },
});

export const borrarAlumno = mutation({
  args: { id: v.id("students") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const alumno = await ctx.db.get(args.id);
    if (!alumno || alumno.ownerId !== user._id) return;
    const filas = await ctx.db
      .query("trayectorias")
      .withIndex("by_student", (q) => q.eq("studentId", args.id))
      .take(40);
    for (const fila of filas) await ctx.db.delete(fila._id);
    await ctx.db.delete(alumno._id);
  },
});

export const borrarCurso = mutation({
  args: { anio: v.number() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.anio < 1 || args.anio > 7) throw new Error("El curso no es válido.");
    const filas = await ctx.db
      .query("trayectorias")
      .withIndex("by_owner_anio", (q) => q.eq("ownerId", user._id).eq("anio", args.anio))
      .take(2000);
    const alumnos = new Set<Id<"students">>();
    for (const fila of filas) {
      alumnos.add(fila.studentId);
      await ctx.db.delete(fila._id);
    }
    let alumnosBorrados = 0;
    for (const id of alumnos) {
      const queda = await recalcular(ctx, id);
      if (!queda) alumnosBorrados += 1;
    }
    return { boletines: filas.length, alumnosBorrados };
  },
});

export const vaciar = mutation({
  args: { confirmacion: v.literal("BORRAR") },
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const alumnos = await ctx.db
      .query("students")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(40);
    for (const alumno of alumnos) {
      const filas = await ctx.db
        .query("trayectorias")
        .withIndex("by_student", (q) => q.eq("studentId", alumno._id))
        .take(40);
      for (const fila of filas) await ctx.db.delete(fila._id);
      await ctx.db.delete(alumno._id);
    }
    const quedan = await ctx.db
      .query("students")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(1);
    return { borrados: alumnos.length, quedan: quedan.length > 0 };
  },
});
