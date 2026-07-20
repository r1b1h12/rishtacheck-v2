import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { internalQuery, mutation, query } from "./_generated/server"
import { internal } from "./_generated/api"

export const upsertPreference = mutation({
  args: {
    category: v.string(),
    selectedChips: v.array(v.string()),
    freeText: v.optional(v.string()),
    isNegotiable: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const existing = await ctx.db
      .query("preferences")
      .withIndex("by_user_category", (q) =>
        q.eq("userId", userId).eq("category", args.category)
      )
      .unique()

    const data = {
      userId,
      category: args.category,
      selectedChips: args.selectedChips,
      freeText: args.freeText,
      isNegotiable: args.isNegotiable,
      updatedAt: Date.now(),
    }

    if (existing) {
      await ctx.db.patch(existing._id, data)
    } else {
      await ctx.db.insert("preferences", data)
    }

    // Schedule background rescore — wrapped so a scheduling failure never rolls back the
    // preference save itself (e.g. if the backend hasn't synced the new action yet).
    try {
      await ctx.scheduler.runAfter(0, internal.ai.regenerateAllProspectsForUser, { userId })
    } catch (err) {
      console.error("[upsertPreference] failed to schedule rescore:", err)
    }
  },
})

export const getPreferences = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return []
    return ctx.db
      .query("preferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
  },
})

export const getByUserId = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return ctx.db
      .query("preferences")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect()
  },
})
