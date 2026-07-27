import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation } from "./_generated/server"

export const joinRankingsWaitlist = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const existing = await ctx.db
      .query("waitlist_rankings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, { email: args.email })
      return
    }

    await ctx.db.insert("waitlist_rankings", {
      userId,
      email: args.email,
      created_at: Date.now(),
    })
  },
})
