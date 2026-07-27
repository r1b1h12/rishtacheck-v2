"use node"

// TODO: integrate Razorpay when ready

/*
import crypto from "crypto"
import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { action } from "./_generated/server"
import { internal } from "./_generated/api"

export const createOrder = action({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) throw new Error("Razorpay not configured")

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify({
        amount: 29900, // ₹299 in paise
        currency: "INR",
        receipt: `rankings_${userId}`,
      }),
    })

    if (!response.ok) {
      throw new Error(`Razorpay order creation failed: ${await response.text()}`)
    }

    const order = (await response.json()) as { id: string; amount: number; currency: string }
    return { orderId: order.id, amount: order.amount, currency: order.currency, keyId }
  },
})

export const verifyPayment = action({
  args: {
    razorpay_order_id: v.string(),
    razorpay_payment_id: v.string(),
    razorpay_signature: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new Error("Unauthenticated")

    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keySecret) throw new Error("Razorpay not configured")

    const body = `${args.razorpay_order_id}|${args.razorpay_payment_id}`
    const expectedSignature = crypto.createHmac("sha256", keySecret).update(body).digest("hex")

    if (expectedSignature !== args.razorpay_signature) {
      throw new Error("Payment signature verification failed")
    }

    await ctx.runMutation(internal.users.unlockRankings, { userId })
    return { success: true }
  },
})
*/
