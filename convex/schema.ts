import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"
import { authTables } from "@convex-dev/auth/server"

const resultSchema = v.object({
  overallScore: v.union(v.number(), v.null()),
  verdict: v.string(),
  categories: v.array(
    v.object({ name: v.string(), score: v.number(), comment: v.string() })
  ),
  greenFlags: v.array(v.string()),
  redFlags: v.array(v.string()),
  auntysNote: v.string(),
})

export default defineSchema({
  ...authTables,
  // Override authTables.users to add tokenIdentifier for stable per-session lookup
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    tokenIdentifier: v.optional(v.string()),
    rankings_unlocked: v.optional(v.boolean()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"])
    .index("by_token", ["tokenIdentifier"]),
  prospects: defineTable({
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
    result: v.optional(resultSchema),
    status: v.union(v.literal("pending"), v.literal("done"), v.literal("error")),
    isSaved: v.optional(v.boolean()),
    scoreHistory: v.optional(v.array(v.object({
      score: v.union(v.number(), v.null()),
      verdict: v.string(),
      createdAt: v.number(),
    }))),
    conversationCount: v.optional(v.number()),
  }).index("by_user", ["userId"]),
  conversations: defineTable({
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
    createdAt: v.number(),
  })
    .index("by_prospect", ["prospectId"])
    .index("by_user", ["userId"]),
  waitlist_rankings: defineTable({
    userId: v.id("users"),
    email: v.string(),
    created_at: v.number(),
  }).index("by_user", ["userId"]),
  preferences: defineTable({
    userId: v.id("users"),
    category: v.string(),
    selectedChips: v.array(v.string()),
    freeText: v.optional(v.string()),
    isNegotiable: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_category", ["userId", "category"]),
})
