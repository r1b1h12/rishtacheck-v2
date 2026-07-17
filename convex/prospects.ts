import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { internalMutation, mutation, query } from "./_generated/server"

export const create = internalMutation({
  args: {
    userId: v.id("users"),
    name: v.optional(v.string()),
    photoPreview: v.optional(v.string()),
    formData: v.object({
      q1: v.string(),
      q2: v.string(),
      q3: v.optional(v.string()),
      q4: v.string(),
      q5: v.string(),
      q6: v.optional(v.string()),
      q7: v.optional(v.string()),
      q8: v.string(),
      q9: v.string(),
      q10: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("prospects", { ...args, status: "pending" })
  },
})

export const updateResult = internalMutation({
  args: {
    id: v.id("prospects"),
    result: v.object({
      overallScore: v.union(v.number(), v.null()),
      verdict: v.string(),
      categories: v.array(
        v.object({ name: v.string(), score: v.number(), comment: v.string() })
      ),
      greenFlags: v.array(v.string()),
      redFlags: v.array(v.string()),
      auntysNote: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { result: args.result, status: "done" })
  },
})

export const setError = internalMutation({
  args: { id: v.id("prospects") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: "error" })
  },
})

export const markSaved = mutation({
  args: { id: v.id("prospects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")
    const prospect = await ctx.db.get(args.id)
    if (!prospect || prospect.userId !== userId) throw new Error("Not found")
    await ctx.db.patch(args.id, { isSaved: true })
  },
})

export const get = query({
  args: { id: v.id("prospects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return null
    const prospect = await ctx.db.get(args.id)
    if (!prospect || prospect.userId !== userId) return null
    return prospect
  },
})

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return []
    return ctx.db
      .query("prospects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(20)
  },
})
