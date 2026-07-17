"use node"

import Anthropic from "@anthropic-ai/sdk"
import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { action } from "./_generated/server"
import { internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const CATEGORY_LABELS: Record<string, string> = {
  values: "Values",
  lifestyle: "Lifestyle",
  career: "Career",
  family: "Family",
}

function buildPreferencesBlock(
  preferences: Array<{
    category: string
    selectedChips: string[]
    freeText?: string
    isNegotiable: boolean
  }>
): string {
  const withChips = preferences.filter((p) => p.selectedChips.length > 0)
  if (withChips.length === 0) return ""

  const nonNeg = withChips.filter((p) => !p.isNegotiable)
  const neg = withChips.filter((p) => p.isNegotiable)

  const lines: string[] = ["THE USER'S PREFERENCES FOR THEIR IDEAL PARTNER:"]

  if (nonNeg.length > 0) {
    lines.push(
      "\nNon-negotiable (deal breakers) — if the prospect conflicts with any of these, flag it explicitly as a red flag:"
    )
    for (const p of nonNeg) {
      const label = CATEGORY_LABELS[p.category] ?? p.category
      const chips = p.selectedChips.join(", ")
      lines.push(`  • ${label}: ${chips}${p.freeText ? ` — ${p.freeText}` : ""}`)
    }
  }

  if (neg.length > 0) {
    lines.push("\nPreferred (flexible):")
    for (const p of neg) {
      const label = CATEGORY_LABELS[p.category] ?? p.category
      const chips = p.selectedChips.join(", ")
      lines.push(`  • ${label}: ${chips}${p.freeText ? ` — ${p.freeText}` : ""}`)
    }
  }

  return lines.join("\n")
}

function isAllBlank(data: {
  q1: string; q2: string; q3?: string; q4: string; q5: string
  q6?: string; q7?: string; q8: string; q9: string; q10: string
}): boolean {
  return [data.q1, data.q2, data.q3, data.q4, data.q5,
          data.q6, data.q7, data.q8, data.q9, data.q10]
    .every((f) => !f || f.trim() === "")
}

function buildPrompt(
  name: string | undefined,
  data: {
    q1: string; q2: string; q3?: string; q4: string; q5: string
    q6?: string; q7?: string; q8: string; q9: string; q10: string
  }
): string {
  const q3Label: Record<string, string> = {
    yes: "Yes", no: "No", multiple: "Multiple times"
  }
  const q6Label: Record<string, string> = {
    very_fast: "Very fast", normal: "Normal pace", slow: "Taking it slow"
  }
  const q7Label: Record<string, string> = {
    yes: "Yes", no: "No", didnt_come_up: "Didn't come up"
  }

  const lines: string[] = [
    `Prospect name: ${name || "Unknown"}`,
    data.q1 && `Job / profession: ${data.q1}`,
    data.q2 && `Their ideal partner description: ${data.q2}`,
    data.q3 && `Mentioned parents more than twice: ${q3Label[data.q3] ?? data.q3}`,
    data.q4 && `What they said about your career: ${data.q4}`,
    data.q5 && `Conditions or expectations mentioned: ${data.q5}`,
    data.q6 && `How quickly they want to decide: ${q6Label[data.q6] ?? data.q6}`,
    data.q7 && `Shared financial details openly: ${q7Label[data.q7] ?? data.q7}`,
    data.q8 && `How they talked about past relationships: ${data.q8}`,
    data.q9 && `Hobbies and interests: ${data.q9}`,
    data.q10 && `Gut feeling after talking to them: ${data.q10}`,
  ].filter(Boolean) as string[]

  return lines.join("\n")
}

export const generateCard = action({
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
  handler: async (ctx, args): Promise<{ prospectId: Id<"prospects"> }> => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const prospectId: Id<"prospects"> = await ctx.runMutation(internal.prospects.create, {
      userId,
      name: args.name,
      photoPreview: args.photoPreview,
      formData: args.formData,
    })

    if (isAllBlank(args.formData)) {
      await ctx.runMutation(internal.prospects.updateResult, {
        id: prospectId,
        result: {
          overallScore: null,
          verdict: "Beta, kuchh toh bol! Aunty ke paas koi information hi nahi hai. 🤔",
          categories: [],
          greenFlags: [],
          redFlags: [],
          auntysNote: "Pehle prospect se thodi baat karo, phir aunty ko batao!",
        },
      })
      return { prospectId }
    }

    try {
      const preferences = await ctx.runQuery(internal.preferences.getByUserId, { userId })
      const preferencesBlock = buildPreferencesBlock(preferences)
      const prospectDetails = buildPrompt(args.name, args.formData)

      const userMessage = preferencesBlock
        ? `${preferencesBlock}\n\nNow evaluate this prospect against those preferences:\n\n${prospectDetails}`
        : `Please evaluate this prospect:\n\n${prospectDetails}`

      const message = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 1024,
        system: `You are Aunty Ji — a sharp, witty, slightly dramatic South Asian aunty who has seen every type of rishta imaginable and has zero patience for red flags. You are rating a marriage prospect for a user. Be warm but brutally honest. Your verdicts are short, punchy, and memorable — equal parts loving and savage.

When the user has specified non-negotiable preferences, check the prospect against each one. Any conflict with a non-negotiable must appear in redFlags, prefixed with "⚠️ Deal breaker:".

Respond ONLY with a valid JSON object in this exact shape:
{
  "overallScore": <number 1-10, one decimal allowed>,
  "verdict": "<one punchy aunty-style verdict, max 15 words>",
  "categories": [
    { "name": "Career & Stability", "score": <1-10>, "comment": "<20 words max>" },
    { "name": "Family Values", "score": <1-10>, "comment": "<20 words max>" },
    { "name": "Compatibility", "score": <1-10>, "comment": "<20 words max>" },
    { "name": "Communication", "score": <1-10>, "comment": "<20 words max>" },
    { "name": "Gut Feeling", "score": <1-10>, "comment": "<20 words max>" }
  ],
  "greenFlags": ["<flag>", "<flag>"],
  "redFlags": ["<flag>"],
  "auntysNote": "<2-3 sentences in aunty's voice — warm, funny, and specific to the details given>"
}

If information is missing for a category, give a neutral score of 5 and note it. greenFlags and redFlags are arrays of strings (0-3 each). Do not include any text outside the JSON.`,
        messages: [
          {
            role: "user",
            content: userMessage,
          },
        ],
      })

      const raw = message.content[0].type === "text" ? message.content[0].text : ""
      console.log("[generateCard] raw response:", raw)

      // Strip markdown code fences if present (Claude sometimes wraps JSON in ```json ... ```)
      const jsonText = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim()
      const result = JSON.parse(jsonText)

      await ctx.runMutation(internal.prospects.updateResult, {
        id: prospectId,
        result,
      })

      return { prospectId }
    } catch (err) {
      console.error("[generateCard] error:", err)
      await ctx.runMutation(internal.prospects.setError, { id: prospectId })
      throw new Error(
        `Failed to generate card: ${err instanceof Error ? err.message : String(err)}`
      )
    }
  },
})
