import "server-only"

import { Resend } from "resend"

let cached: Resend | null = null

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  if (!cached) {
    cached = new Resend(key)
  }
  return cached
}

const NOTIFY_EMAIL = "hello@storage2u.ca"

export async function sendMoveInQuoteRequestEmail(input: {
  name: string
  email: string
  phone: string
  universityName: string
  campusName: string
  homeAddress: string
  moveInDate: string
  itemsSummary: string
  distanceKm: number | null
}): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping move-in quote email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"

  const distanceLine =
    input.distanceKm != null
      ? `${input.distanceKm.toFixed(1)} km (over auto-booking cap)`
      : "Distance unknown"

  const html = `
    <h2>Move-in custom quote request</h2>
    <p><strong>Name:</strong> ${escapeHtml(input.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(input.phone)}</p>
    <p><strong>University:</strong> ${escapeHtml(input.universityName)}</p>
    <p><strong>Campus:</strong> ${escapeHtml(input.campusName)}</p>
    <p><strong>Home address:</strong> ${escapeHtml(input.homeAddress)}</p>
    <p><strong>Move-in date:</strong> ${escapeHtml(input.moveInDate)}</p>
    <p><strong>Items:</strong> ${escapeHtml(input.itemsSummary)}</p>
    <p><strong>Distance:</strong> ${escapeHtml(distanceLine)}</p>
  `

  try {
    await resend.emails.send({
      from,
      to: NOTIFY_EMAIL,
      replyTo: input.email,
      subject: `Move-in quote request — ${input.name}`,
      html,
    })
    return true
  } catch (err) {
    console.error(
      "[email] move-in quote request failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

export async function sendBookingReopenSignupEmail(
  email: string
): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping reopen signup email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"

  try {
    await resend.emails.send({
      from,
      to: email,
      subject: "You're on the Storage2U list",
      html: `
        <p>Thanks for signing up.</p>
        <p>Booking is paused for a few weeks. We'll email <strong>${escapeHtml(email)}</strong> when pickups and university move-ins are open again.</p>
        <p>— Storage2U</p>
      `,
    })
    return true
  } catch (err) {
    console.error(
      "[email] booking reopen signup failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

export async function sendStorageBookingConfirmationEmail(input: {
  email: string
  name: string
  address: string
  pickupDate: string
  timeWindow: string | null
  boxDeliveryDate: string | null
  boxDeliveryAddress: string | null
}): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping booking confirmation email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"
  const boxBlock = input.boxDeliveryDate
    ? `<p><strong>Empty boxes arrive:</strong> ${escapeHtml(input.boxDeliveryDate)}${
        input.boxDeliveryAddress
          ? ` at ${escapeHtml(input.boxDeliveryAddress)}`
          : ""
      }</p>`
    : ""

  try {
    await resend.emails.send({
      from,
      to: input.email,
      subject: "Your Storage2U pickup is booked",
      html: `
        <p>Hi ${escapeHtml(input.name || "there")},</p>
        <p>Your pickup is booked.</p>
        ${boxBlock}
        <p><strong>Pickup:</strong> ${escapeHtml(input.pickupDate)}${
          input.timeWindow ? ` · ${escapeHtml(input.timeWindow)}` : ""
        }</p>
        <p><strong>Address:</strong> ${escapeHtml(input.address)}</p>
        <p>— Storage2U</p>
      `,
    })
    return true
  } catch (err) {
    console.error(
      "[email] booking confirmation failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

export async function sendMoveInBookingConfirmationEmail(input: {
  email: string
  name: string
  homeAddress: string
  campusName: string
  moveInDate: string
  boxDeliveryDate: string | null
  boxDeliveryAddress: string | null
}): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping move-in confirmation email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"
  const boxBlock = input.boxDeliveryDate
    ? `<p><strong>Empty boxes arrive:</strong> ${escapeHtml(input.boxDeliveryDate)}${
        input.boxDeliveryAddress
          ? ` at ${escapeHtml(input.boxDeliveryAddress)}`
          : ` at ${escapeHtml(input.homeAddress)}`
      }</p>`
    : ""

  try {
    await resend.emails.send({
      from,
      to: input.email,
      subject: "Your Storage2U move-in is booked",
      html: `
        <p>Hi ${escapeHtml(input.name || "there")},</p>
        <p>Your move-in is booked.</p>
        ${boxBlock}
        <p><strong>Collect from:</strong> ${escapeHtml(input.homeAddress)}</p>
        <p><strong>Deliver to:</strong> ${escapeHtml(input.campusName)}</p>
        <p><strong>Move-in day:</strong> ${escapeHtml(input.moveInDate)}</p>
        <p>— Storage2U</p>
      `,
    })
    return true
  } catch (err) {
    console.error(
      "[email] move-in confirmation failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

export async function sendContactMessageEmail(input: {
  firstName: string
  lastName: string
  email: string
  campusName: string
  message: string
}): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping contact email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"
  const name = [input.firstName, input.lastName].filter(Boolean).join(" ") || "Someone"

  try {
    await resend.emails.send({
      from,
      to: NOTIFY_EMAIL,
      replyTo: input.email,
      subject: `Contact form — ${name}`,
      html: `
        <h2>New contact message</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
        ${
          input.campusName
            ? `<p><strong>University:</strong> ${escapeHtml(input.campusName)}</p>`
            : ""
        }
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(input.message).replace(/\n/g, "<br>")}</p>
      `,
    })
    return true
  } catch (err) {
    console.error(
      "[email] contact message failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

export async function sendDeliveryRequestEmail(input: {
  bookingRef: string
  name: string | null
  email: string | null
  phone: string | null
  date: string
  timeWindow: string
  address: string
  itemsSummary: string
}): Promise<boolean> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set — skipping delivery request email.")
    return false
  }

  const from = process.env.RESEND_FROM_EMAIL ?? "Storage2U <hello@storage2u.ca>"
  const name = input.name?.trim() || "A customer"

  try {
    const { error } = await resend.emails.send({
      from,
      to: NOTIFY_EMAIL,
      ...(input.email ? { replyTo: input.email } : {}),
      subject: `Delivery request — ${name}, ${input.date}`,
      html: `
        <h2>New delivery request</h2>
        <p><strong>Booking:</strong> #${escapeHtml(input.bookingRef)}</p>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(input.email ?? "Not on file")}</p>
        <p><strong>Phone:</strong> ${escapeHtml(input.phone ?? "Not on file")}</p>
        <p><strong>Deliver on:</strong> ${escapeHtml(input.date)} · ${escapeHtml(input.timeWindow)}</p>
        <p><strong>Deliver to:</strong> ${escapeHtml(input.address)}</p>
        <p><strong>Items:</strong> ${escapeHtml(input.itemsSummary || "None listed")}</p>
        <p>It's on the ops schedule for that day, ready to assign to a driver.</p>
      `,
    })
    if (error) {
      console.error("[email] delivery request failed:", error.message)
      return false
    }
    return true
  } catch (err) {
    console.error(
      "[email] delivery request failed:",
      err instanceof Error ? err.message : err
    )
    return false
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}
