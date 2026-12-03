import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";

export async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Tenés que iniciar sesión.");
  const user = await ctx.db.get(userId);
  if (!user) throw new Error("Tu usuario ya no existe.");
  return user;
}
