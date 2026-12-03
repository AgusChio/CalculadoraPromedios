import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./authz";

const NOMBRE = "Colegio Secundario Fray Mamerto Esquiú";
const LOCALIDAD = "Pichanal, Salta";
const NUMERO = "5078";
const BANDERAS = ["Bandera Argentina", "Bandera de Salta", "Bandera del colegio"];

function banderasDe(valor: string[] | undefined): string[] {
  const limpias = (valor ?? []).map((nombre) => nombre.trim()).filter(Boolean);
  return limpias.length > 0 ? limpias : BANDERAS;
}

export const ver = query({
  args: {},
  handler: async (ctx) => {
    const fila = await ctx.db.query("escuela").take(1);
    const escuela = fila[0];
    return {
      nombre: escuela?.nombre ?? NOMBRE,
      localidad: escuela?.localidad ?? LOCALIDAD,
      numero: escuela?.numero ?? NUMERO,
      banderas: banderasDe(escuela?.banderas),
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

export const guardarBanderas = mutation({
  args: { banderas: v.array(v.string()) },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const banderas = args.banderas.map((nombre) => nombre.trim()).filter(Boolean);
    if (banderas.length === 0) throw new Error("Tiene que quedar al menos una bandera.");
    if (banderas.length > 8) throw new Error("Se pueden cargar hasta 8 banderas.");
    if (banderas.some((nombre) => nombre.length > 60)) {
      throw new Error("El nombre de una bandera es demasiado largo.");
    }
    const fila = await ctx.db.query("escuela").take(1);
    const actual = fila[0];
    if (actual) await ctx.db.patch(actual._id, { banderas });
    else {
      await ctx.db.insert("escuela", {
        nombre: NOMBRE,
        localidad: LOCALIDAD,
        numero: NUMERO,
        banderas,
      });
    }
  },
});
