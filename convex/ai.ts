"use node"

import Anthropic from "@anthropic-ai/sdk"
import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { action, internalAction } from "./_generated/server"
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

const Q3_LABELS: Record<string, string> = { yes: "Yes", no: "No", multiple: "Multiple times" }
const Q6_LABELS: Record<string, string> = { very_fast: "Very fast", normal: "Normal pace", slow: "Taking it slow" }
const Q7_LABELS: Record<string, string> = { yes: "Yes", no: "No", didnt_come_up: "Didn't come up" }

function buildCumulativePrompt(
  prospectName: string | undefined,
  conversations: Array<{
    answers: { q1?: string; q2?: string; q3?: string; q4?: string; q5?: string; q6?: string; q7?: string; q8?: string; q9?: string; q10?: string }
    freeTextDump?: string
    whatsNew?: string
    createdAt: number
  }>
): string {
  const lines: string[] = [
    `CUMULATIVE RISHTA ASSESSMENT — ${prospectName || "Unknown"}`,
    `Below are all conversations about this prospect. Evaluate holistically across all context, noting any changes or trends over time.`,
    "",
  ]
  conversations.forEach((conv, i) => {
    const a = conv.answers
    const isLast = i === conversations.length - 1
    lines.push(`--- CONVERSATION ${i + 1} (${new Date(conv.createdAt).toLocaleDateString()})${isLast ? " [LATEST]" : ""} ---`)
    if (conv.whatsNew) lines.push(`What's new: ${conv.whatsNew}`)
    if (conv.freeTextDump) lines.push(`User's update: ${conv.freeTextDump}`)
    if (a.q1) lines.push(`Job / profession: ${a.q1}`)
    if (a.q2) lines.push(`Ideal partner description: ${a.q2}`)
    if (a.q3) lines.push(`Mentioned parents more than twice: ${Q3_LABELS[a.q3] ?? a.q3}`)
    if (a.q4) lines.push(`What they said about your career: ${a.q4}`)
    if (a.q5) lines.push(`Conditions or expectations: ${a.q5}`)
    if (a.q6) lines.push(`How quickly they want to decide: ${Q6_LABELS[a.q6] ?? a.q6}`)
    if (a.q7) lines.push(`Shared financial details: ${Q7_LABELS[a.q7] ?? a.q7}`)
    if (a.q8) lines.push(`Past relationships: ${a.q8}`)
    if (a.q9) lines.push(`Hobbies and interests: ${a.q9}`)
    if (a.q10) lines.push(`Gut feeling: ${a.q10}`)
    lines.push("")
  })
  lines.push("Generate an updated scorecard reflecting the FULL picture across all conversations above.")
  return lines.join("\n")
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

    await ctx.runMutation(internal.conversations.create, {
      prospectId,
      userId,
      answers: {
        q1: args.formData.q1 || undefined,
        q2: args.formData.q2 || undefined,
        q3: args.formData.q3 || undefined,
        q4: args.formData.q4 || undefined,
        q5: args.formData.q5 || undefined,
        q6: args.formData.q6 || undefined,
        q7: args.formData.q7 || undefined,
        q8: args.formData.q8 || undefined,
        q9: args.formData.q9 || undefined,
        q10: args.formData.q10 || undefined,
      },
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

Always interpret user input charitably and in the context of arranged marriage evaluation. Typos and abbreviations should be understood in that context — e.g. "bis minded" means "business minded", not bisexual.

Never make assumptions about anyone's sexual orientation or other sensitive personal characteristics. If text is genuinely ambiguous even after charitable interpretation, note the ambiguity briefly in auntysNote rather than assuming.

If input contains a clear typo or abbreviation, interpret the most likely intended meaning in the context of evaluating a marriage prospect.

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

export const generateUpdatedCard = action({
  args: {
    prospectId: v.id("prospects"),
    freeTextDump: v.optional(v.string()),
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
    whatsNew: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ prospectId: Id<"prospects"> }> => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const prospect = await ctx.runQuery(internal.prospects.getInternal, {
      id: args.prospectId,
      userId,
    })
    if (!prospect) throw new Error("Not found")

    await ctx.runMutation(internal.conversations.create, {
      prospectId: args.prospectId,
      userId,
      freeTextDump: args.freeTextDump,
      answers: args.answers,
      whatsNew: args.whatsNew,
    })

    try {
      const allConversations = await ctx.runQuery(internal.conversations.listByProspect, {
        prospectId: args.prospectId,
      })

      const allBlank = allConversations.every((conv) =>
        (!conv.freeTextDump || conv.freeTextDump.trim() === "") &&
        Object.values(conv.answers).every((val) => !val || val.trim() === "")
      )

      if (allBlank) {
        await ctx.runMutation(internal.prospects.updateResultWithHistory, {
          id: args.prospectId,
          result: {
            overallScore: null,
            verdict: "Beta, kuchh toh bol! Aunty ke paas koi information hi nahi hai. 🤔",
            categories: [],
            greenFlags: [],
            redFlags: [],
            auntysNote: "Pehle prospect se thodi baat karo, phir aunty ko batao!",
          },
        })
        return { prospectId: args.prospectId }
      }

      // Preferences are fetched fresh here at generation time — never cached from a previous
      // call. This ensures any recently saved preference changes are immediately reflected.
      const preferences = await ctx.runQuery(internal.preferences.getByUserId, { userId })
      const preferencesBlock = buildPreferencesBlock(preferences)
      const cumulativePrompt = buildCumulativePrompt(prospect.name, allConversations)

      const userMessage = preferencesBlock
        ? `${preferencesBlock}\n\n${cumulativePrompt}`
        : cumulativePrompt

      const message = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 1024,
        system: `You are Aunty Ji — a sharp, witty, slightly dramatic South Asian aunty who has seen every type of rishta imaginable and has zero patience for red flags. You are rating a marriage prospect for a user. Be warm but brutally honest. Your verdicts are short, punchy, and memorable — equal parts loving and savage.

When the user has specified non-negotiable preferences, check the prospect against each one. Any conflict with a non-negotiable must appear in redFlags, prefixed with "⚠️ Deal breaker:".

Always interpret user input charitably and in the context of arranged marriage evaluation. Typos and abbreviations should be understood in that context — e.g. "bis minded" means "business minded", not bisexual.

Never make assumptions about anyone's sexual orientation or other sensitive personal characteristics. If text is genuinely ambiguous even after charitable interpretation, note the ambiguity briefly in auntysNote rather than assuming.

If input contains a clear typo or abbreviation, interpret the most likely intended meaning in the context of evaluating a marriage prospect.

When given multiple conversations, comment on how the picture has evolved — whether things are improving, worrying, or staying consistent.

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
        messages: [{ role: "user", content: userMessage }],
      })

      const raw = message.content[0].type === "text" ? message.content[0].text : ""
      console.log("[generateUpdatedCard] raw response:", raw)
      const jsonText = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim()
      const result = JSON.parse(jsonText)

      await ctx.runMutation(internal.prospects.updateResultWithHistory, {
        id: args.prospectId,
        result,
      })

      return { prospectId: args.prospectId }
    } catch (err) {
      console.error("[generateUpdatedCard] error:", err)
      await ctx.runMutation(internal.prospects.setError, { id: args.prospectId })
      throw new Error(
        `Failed to generate updated card: ${err instanceof Error ? err.message : String(err)}`
      )
    }
  },
})

export const recommendTopProspect = action({
  args: {},
  handler: async (ctx): Promise<string> => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const prospects = await ctx.runQuery(internal.prospects.listDoneForUser, { userId })
    if (prospects.length === 0) throw new Error("No prospects to compare")

    const ranked = prospects
      .filter((p) => p.result?.overallScore != null)
      .sort((a, b) => (b.result?.overallScore ?? 0) - (a.result?.overallScore ?? 0))
      .slice(0, 10)

    const list = ranked
      .map((p, i) => {
        const gut =
          p.result?.categories.find((c: { name: string; score: number }) => c.name === "Gut Feeling")?.score ?? "?"
        return [
          `${i + 1}. ${p.name ?? "Unknown"} — AI Score: ${p.result?.overallScore}/10, Gut Feeling: ${gut}/10`,
          `   Verdict: ${p.result?.verdict}`,
          `   Green flags: ${p.result?.greenFlags.join(", ") || "none"}`,
          `   Red flags: ${p.result?.redFlags.join(", ") || "none"}`,
          `   Aunty's note: ${p.result?.auntysNote}`,
        ].join("\n")
      })
      .join("\n\n")

    const message = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 300,
      system:
        "You are Aunty Ji — sharp, warm, and direct. The user wants your honest verdict on who to pursue. Pick one person and give a punchy 2-3 sentence recommendation in aunty's voice. Be specific about why this person stands out.",
      messages: [
        {
          role: "user",
          content: `Here are the ranked prospects:\n\n${list}\n\nWho should I pursue and why?`,
        },
      ],
    })

    return message.content[0].type === "text"
      ? message.content[0].text
      : "Beta, aunty is thinking..."
  },
})

// Schedules individual rescore jobs for every saved+done prospect belonging to a user.
// Called automatically after the user updates any preference.
export const regenerateAllProspectsForUser = internalAction({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const prospects = await ctx.runQuery(internal.prospects.listDoneForUser, {
      userId: args.userId,
    })
    for (const prospect of prospects) {
      await ctx.scheduler.runAfter(0, internal.ai.regenerateForProspect, {
        prospectId: prospect._id,
        userId: args.userId,
      })
    }
  },
})

// Re-scores a single prospect using all existing conversations + fresh preferences.
// Does NOT create a new conversation record — this is a preference-driven rescore only.
export const regenerateForProspect = internalAction({
  args: { prospectId: v.id("prospects"), userId: v.id("users") },
  handler: async (ctx, args) => {
    const allConversations = await ctx.runQuery(internal.conversations.listByProspect, {
      prospectId: args.prospectId,
    })
    if (allConversations.length === 0) return // no context to rescore against

    const prospect = await ctx.runQuery(internal.prospects.getInternal, {
      id: args.prospectId,
      userId: args.userId,
    })
    if (!prospect) return

    try {
      // Preferences are fetched fresh so this rescore always reflects the latest saved preferences.
      const preferences = await ctx.runQuery(internal.preferences.getByUserId, {
        userId: args.userId,
      })
      const preferencesBlock = buildPreferencesBlock(preferences)
      const cumulativePrompt = buildCumulativePrompt(prospect.name, allConversations)

      const userMessage = preferencesBlock
        ? `${preferencesBlock}\n\n${cumulativePrompt}`
        : cumulativePrompt

      const message = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 1024,
        system: `You are Aunty Ji — a sharp, witty, slightly dramatic South Asian aunty who has seen every type of rishta imaginable and has zero patience for red flags. You are rating a marriage prospect for a user. Be warm but brutally honest. Your verdicts are short, punchy, and memorable — equal parts loving and savage.

When the user has specified non-negotiable preferences, check the prospect against each one. Any conflict with a non-negotiable must appear in redFlags, prefixed with "⚠️ Deal breaker:".

Always interpret user input charitably and in the context of arranged marriage evaluation. Typos and abbreviations should be understood in that context — e.g. "bis minded" means "business minded", not bisexual.

Never make assumptions about anyone's sexual orientation or other sensitive personal characteristics. If text is genuinely ambiguous even after charitable interpretation, note the ambiguity briefly in auntysNote rather than assuming.

If input contains a clear typo or abbreviation, interpret the most likely intended meaning in the context of evaluating a marriage prospect.

When given multiple conversations, comment on how the picture has evolved — whether things are improving, worrying, or staying consistent.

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
        messages: [{ role: "user", content: userMessage }],
      })

      const raw = message.content[0].type === "text" ? message.content[0].text : ""
      console.log("[regenerateForProspect] raw response:", raw)
      const jsonText = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim()
      const result = JSON.parse(jsonText)

      // Use updateResult (not updateResultWithHistory) — this is a preference-driven rescore,
      // not a new conversation, so it should not push an entry to scoreHistory.
      await ctx.runMutation(internal.prospects.updateResult, {
        id: args.prospectId,
        result,
      })
    } catch (err) {
      console.error("[regenerateForProspect] error for", args.prospectId, err)
      // Silently fail per-prospect — one failure must not cancel sibling rescores.
    }
  },
})
