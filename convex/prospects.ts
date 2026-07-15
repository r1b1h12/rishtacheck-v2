import { v } from "convex/values"
import { internalMutation, mutation, query } from "./_generated/server"

export const create = internalMutation({
  args: {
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
      overallScore: v.number(),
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
    await ctx.db.patch(args.id, { isSaved: true })
  },
})

export const get = query({
  args: { id: v.id("prospects") },
  handler: async (ctx, args) => ctx.db.get(args.id),
})

export const list = query({
  args: {},
  handler: async (ctx) =>
    ctx.db.query("prospects").order("desc").take(20),
})
