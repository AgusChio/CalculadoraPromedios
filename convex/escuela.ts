import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./authz";

const NOMBRE = "Colegio Secundario Fray Mamerto Esquiú";
const LOCALIDAD = "Pichanal, Salta";
const NUMERO = "5078";

export const ver = query({
  args: {},
  handler: async (ctx) => {
    const fila = await ctx.db.query("escuela").take(1);
    const escuela = fila[0];
    return {
      nombre: escuela?.nombre ?? NOMBRE,
      localidad: escuela?.localidad ?? LOCALIDAD,
      numero: escuela?.numero ?? NUMERO,
    };
  },
});

export const guardar = mutation({
  args: {
    nombre: v.string(),
    localidad: v.string(),
    numero: v.string(),
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const nombre = args.nombre.trim();
    if (!nombre) throw new Error("El nombre de la escuela no puede quedar vacío.");
    const fila = await ctx.db.query("escuela").take(1);
    const datos = {
      nombre,
      localidad: args.localidad.trim(),
      numero: args.numero.trim(),
    };
    const actual = fila[0];
    if (actual) await ctx.db.patch(actual._id, datos);
    else await ctx.db.insert("escuela", datos);
  },
});
