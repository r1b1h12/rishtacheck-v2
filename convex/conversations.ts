import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { internalMutation, internalQuery, query } from "./_generated/server"

export const create = internalMutation({
  args: {
    prospectId: v.id("prospects"),
    userId: v.id("users"),
    answers: v.object({
      q1: v.optional(v.string()),
      q2: v.optional(v.string()),
      q3: v.optional(v.string()),
      q4: v.optional(v.string()),
      q5: v.optional(v.string()),
      q6: v.optional(v.string()),
      q7: v.optional(v.string()),
      q8: v.optional(v.string()),
      q9: v.optional(v.string()),
      q10: v.optional(v.string()),
    }),
    freeTextDump: v.optional(v.string()),
    whatsNew: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("conversations", { ...args, createdAt: Date.now() })
    const prospect = await ctx.db.get(args.prospectId)
    if (prospect) {
      await ctx.db.patch(args.prospectId, {
        conversationCount: (prospect.conversationCount ?? 0) + 1,
      })
    }
  },
})

export const listByProspect = internalQuery({
  args: { prospectId: v.id("prospects") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("conversations")
      .withIndex("by_prospect", (q) => q.eq("prospectId", args.prospectId))
      .order("asc")
      .collect()
  },
})

export const listByProspectPublic = query({
  args: { prospectId: v.id("prospects") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return []
    const prospect = await ctx.db.get(args.prospectId)
    if (!prospect || prospect.userId !== userId) return []
    return ctx.db
      .query("conversations")
      .withIndex("by_prospect", (q) => q.eq("prospectId", args.prospectId))
      .order("asc")
      .collect()
  },
})
