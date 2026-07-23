import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { internalMutation, mutation, query } from "./_generated/server"

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null

    // Fast path: by_token index (available after upsertUser runs post-login)
    const byToken = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique()
    if (byToken) return byToken

    // Fallback: direct ID lookup — works immediately after OAuth before upsertUser fires.
    // @convex-dev/auth populates name/email/image during the OAuth callback, so this
    // record already has the Google profile data.
    const userId = await getAuthUserId(ctx)
    if (!userId) return null
    return ctx.db.get(userId)
  },
})

export const unlockRankings = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, { rankings_unlocked: true })
  },
})

// Stores tokenIdentifier so getCurrentUser can find the user via by_token index.
// Do NOT patch name/email/image here — @convex-dev/auth sets those during OAuth
// via provider.profile(), and the JWT issued by @convex-dev/auth carries no profile claims.
export const upsertUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) throw new Error("Unauthenticated")
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("No user ID")
    await ctx.db.patch(userId, {
      tokenIdentifier: identity.tokenIdentifier,
    })
  },
})
