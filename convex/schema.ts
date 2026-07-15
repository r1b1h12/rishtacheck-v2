import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

const resultSchema = v.object({
  overallScore: v.number(),
  verdict: v.string(),
  categories: v.array(
    v.object({ name: v.string(), score: v.number(), comment: v.string() })
  ),
  greenFlags: v.array(v.string()),
  redFlags: v.array(v.string()),
  auntysNote: v.string(),
})

export default defineSchema({
  prospects: defineTable({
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
  }),
})
