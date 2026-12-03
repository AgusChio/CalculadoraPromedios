import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const existente = await ctx.db.query("users").take(1);
    if (existente.length > 0) {
      throw new Error(
        "Ya hay una cuenta creada. Entrá con tu usuario y contraseña.",
      );
    }
    return await ctx.db.insert("users", {
      role: "admin",
      name: "Administración",
    });
  },
});

export const needsSetup = query({
  args: {},
  handler: async (ctx) => {
    const existente = await ctx.db.query("users").take(1);
    return existente.length === 0;
  },
});

export const loggedInUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const username = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId,
    });
    return {
      id: user._id,
      username: username ?? "",
      name: user.name,
      role: user.role,
    };
  },
});
