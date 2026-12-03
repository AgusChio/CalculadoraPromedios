import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const materiaValidator = v.object({
  nombre: v.string(),
  t1: v.union(v.number(), v.null()),
  t2: v.union(v.number(), v.null()),
  t3: v.union(v.number(), v.null()),
  final: v.union(v.number(), v.null()),
  diciembre: v.union(v.number(), v.null()),
  febrero: v.union(v.number(), v.null()),
  definitiva: v.union(v.number(), v.null()),
  excluir: v.boolean(),
});

export const resumenAnioValidator = v.object({
  anio: v.number(),
  periodo: v.number(),
  promedio: v.number(),
  inasistencias: v.number(),
  materiasConNota: v.number(),
  division: v.string(),
  turno: v.string(),
});

export const boletinValidator = v.object({
  dni: v.string(),
  nombre: v.string(),
  nacimiento: v.string(),
  telefono: v.string(),
  domicilio: v.string(),
  tutor: v.string(),
  anio: v.number(),
  division: v.string(),
  turno: v.string(),
  periodo: v.number(),
  ciclo: v.string(),
  orientacion: v.string(),
  promovido: v.union(v.boolean(), v.null()),
  promovidoA: v.string(),
  inasistencias: v.number(),
  materias: v.array(materiaValidator),
  fuente: v.string(),
});

export default defineSchema({
  users: defineTable({
    role: v.union(v.literal("admin"), v.literal("preceptor")),
    name: v.string(),
  }),
  escuela: defineTable({
    nombre: v.string(),
    localidad: v.string(),
    numero: v.string(),
    banderas: v.optional(v.array(v.string())),
  }),
  students: defineTable({
    dni: v.string(),
    nombre: v.string(),
    nacimiento: v.string(),
    telefono: v.string(),
    domicilio: v.string(),
    tutor: v.string(),
    promocion: v.number(),
    anioActual: v.number(),
    divisionActual: v.string(),
    turnoActual: v.string(),
    orientacion: v.string(),
    ciclo: v.string(),
    periodoActual: v.number(),
    promedios: v.array(resumenAnioValidator),
    promedioGeneral: v.union(v.number(), v.null()),
    sumaPromedios: v.number(),
    inasistenciasTotal: v.number(),
    aniosCargados: v.array(v.number()),
    completo: v.boolean(),
    ownerId: v.optional(v.id("users")),
  })
    .index("by_dni", ["dni"])
    .index("by_owner", ["ownerId"])
    .index("by_owner_dni", ["ownerId", "dni"])
    .index("by_promocion", ["promocion"]),
  trayectorias: defineTable({
    studentId: v.id("students"),
    dni: v.string(),
    anio: v.number(),
    division: v.string(),
    turno: v.string(),
    periodo: v.number(),
    ciclo: v.string(),
    orientacion: v.string(),
    promovido: v.union(v.boolean(), v.null()),
    promovidoA: v.string(),
    inasistencias: v.number(),
    promedio: v.number(),
    materiasConNota: v.number(),
    materias: v.array(materiaValidator),
    fuente: v.string(),
    ownerId: v.optional(v.id("users")),
  })
    .index("by_student", ["studentId"])
    .index("by_dni_anio_periodo", ["dni", "anio", "periodo"])
    .index("by_owner_anio", ["ownerId", "anio"])
    .index("by_owner_dni_anio_periodo", ["ownerId", "dni", "anio", "periodo"]),
});
