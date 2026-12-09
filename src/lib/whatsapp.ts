import "server-only";
import { z } from "zod";
import { prisma } from "./db";
import { formatMoney } from "./format";
import { getSiteContent } from "./catalog";

/**
 * WhatsApp alerts to the store owner for every new order.
 *
 * Providers (credentials come ONLY from environment variables):
 *  - Meta WhatsApp Cloud API: WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID
 *    (+ WHATSAPP_TEMPLATE_NAME for an approved message template - required by Meta
 *    for business-initiated messages outside a 24-hour conversation window).
 *  - Twilio WhatsApp: TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_WHATSAPP_FROM.
 *
 * The recipient number is stored in the database (Admin > Notifications), with
 * WHATSAPP_ADMIN_NUMBER as an optional fallback.
 */

const MAX_ATTEMPTS = 3;
const SETTINGS_KEY = "notifications";

export const notificationSettingsSchema = z.object({
  whatsappEnabled: z.boolean().default(true),
  // Digits only, international format without "+", e.g. 923001234567.
  whatsappNumber: z.string().trim().max(20).default(""),
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

/** "0314 0434545", "+92 314 0434545", "0092..." -> "923140434545". Returns null if invalid. */
export function normalizeWhatsAppNumber(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("03")) digits = `92${digits.slice(1)}`; // Pakistani mobile
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export async function getNotificationSettings(): Promise<NotificationSettings> {
  const row = await prisma.setting.findUnique({ where: { key: SETTINGS_KEY } });
  let settings = notificationSettingsSchema.parse({});
  if (row) {
    try {
      settings = notificationSettingsSchema.parse(JSON.parse(row.value));
    } catch {
      /* fall back to defaults */
    }
  }
  if (!settings.whatsappNumber && process.env.WHATSAPP_ADMIN_NUMBER) {
    settings.whatsappNumber = normalizeWhatsAppNumber(process.env.WHATSAPP_ADMIN_NUMBER) ?? "";
  }
  return settings;
}

export async function saveNotificationSettings(settings: NotificationSettings) {
  const value = JSON.stringify(settings);
  await prisma.setting.upsert({ where: { key: SETTINGS_KEY }, create: { key: SETTINGS_KEY, value }, update: { value } });
}

type Provider =
  | { kind: "meta"; token: string; phoneNumberId: string; template?: string; lang: string; baseUrl: string }
  | { kind: "twilio"; sid: string; token: string; from: string; baseUrl: string };

export function getProvider(): Provider | null {
  const env = process.env;
  const choice = (env.WHATSAPP_PROVIDER || "").toLowerCase();
  const meta =
    env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID
      ? {
          kind: "meta" as const,
          token: env.WHATSAPP_ACCESS_TOKEN,
          phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
          template: env.WHATSAPP_TEMPLATE_NAME || undefined,
          lang: env.WHATSAPP_TEMPLATE_LANG || "en",
          baseUrl: (env.WHATSAPP_API_URL || "https://graph.facebook.com/v21.0").replace(/\/$/, ""),
        }
      : null;
  const twilio =
    env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_WHATSAPP_FROM
      ? {
          kind: "twilio" as const,
          sid: env.TWILIO_ACCOUNT_SID,
          token: env.TWILIO_AUTH_TOKEN,
          from: env.TWILIO_WHATSAPP_FROM.startsWith("whatsapp:") ? env.TWILIO_WHATSAPP_FROM : `whatsapp:${env.TWILIO_WHATSAPP_FROM}`,
          baseUrl: (env.TWILIO_API_URL || "https://api.twilio.com").replace(/\/$/, ""),
        }
      : null;
  if (choice === "twilio") return twilio;
  if (choice === "meta") return meta;
  return meta ?? twilio;
}

/** Public, secret-free description of the setup for the admin panel. */
export async function getWhatsAppStatus() {
  const [provider, settings] = await Promise.all([Promise.resolve(getProvider()), getNotificationSettings()]);
  return {
    provider: provider?.kind ?? null,
    usesTemplate: provider?.kind === "meta" ? Boolean(provider.template) : false,
    templateName: provider?.kind === "meta" ? provider.template ?? null : null,
    number: settings.whatsappNumber,
    enabled: settings.whatsappEnabled,
    ready: Boolean(provider && settings.whatsappNumber && settings.whatsappEnabled),
  };
}

type OrderForMessage = {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  totalCents: number;
  shippingCents: number;
  items: { name: string; quantity: number; unitPriceCents: number; size: string; color: string }[];
};

// Template parameters may not contain newlines/tabs or long runs of spaces (Meta rule).
const flat = (s: string) => s.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 900);

export function buildOrderMessage(order: OrderForMessage, currency: string) {
  const money = (c: number) => formatMoney(c, currency);
  const address = [order.address, order.city, order.postalCode].filter(Boolean).join(", ");
  const products = order.items.map((i) => {
    const variant = [i.color, i.size].filter(Boolean).join(" / ");
    return { line: `${i.name}${variant ? ` (${variant})` : ""}`, qty: i.quantity, price: money(i.unitPriceCents) };
  });
  const text = [
    "New Order Received!",
    "",
    `Order ID: #${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.phone}`,
    "",
    ...products.flatMap((p) => [`Product: ${p.line}`, `Quantity: ${p.qty}`, `Price: ${p.price}`, ""]),
    `Delivery: ${money(order.shippingCents)}`,
    `Total: ${money(order.totalCents)}`,
    `Address: ${address}`,
    "",
    "Please check the admin panel for complete order details.",
  ].join("\n");

  // Same information as 6 single-line values for an approved Meta template.
  const templateParams = [
    `#${order.orderNumber}`,
    order.customerName,
    order.phone,
    products.map((p) => `${p.line} x${p.qty} @ ${p.price}`).join("; "),
    money(order.totalCents),
    address,
  ].map(flat);

  return { text, templateParams };
}

async function deliver(provider: Provider, to: string, message: { text: string; templateParams: string[] }) {
  const signal = AbortSignal.timeout(15_000);
  if (provider.kind === "meta") {
    const payload = provider.template
      ? {
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: provider.template,
            language: { code: provider.lang },
            components: [{ type: "body", parameters: message.templateParams.map((text) => ({ type: "text", text })) }],
          },
        }
      : { messaging_product: "whatsapp", to, type: "text", text: { preview_url: false, body: message.text } };
    const res = await fetch(`${provider.baseUrl}/${provider.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${provider.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Meta API ${res.status}: ${data?.error?.message ?? "request failed"}`);
    return String(data?.messages?.[0]?.id ?? "");
  }

  const body = new URLSearchParams({ From: provider.from, To: `whatsapp:+${to}`, Body: message.text });
  const res = await fetch(`${provider.baseUrl}/2010-04-01/Accounts/${provider.sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${provider.sid}:${provider.token}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Twilio API ${res.status}: ${data?.message ?? "request failed"}`);
  return String(data?.sid ?? "");
}

const logEvent = (orderId: string, type: string, message: string) =>
  prisma.orderEvent.create({ data: { orderId, type, message: message.slice(0, 1000) } });

/**
 * Sends the WhatsApp alert for one order. Safe to call any number of times: an atomic
 * "claim" guarantees at most one send in flight, and a sent order is never sent again.
 * Never throws - an order must stay saved even if WhatsApp is down.
 */
export async function sendOrderWhatsApp(orderId: string): Promise<string> {
  try {
    const claimed = await prisma.order.updateMany({
      where: { id: orderId, whatsappStatus: { in: ["pending", "failed", "not_configured"] }, whatsappAttempts: { lt: MAX_ATTEMPTS } },
      data: { whatsappStatus: "sending", whatsappAttempts: { increment: 1 } },
    });
    if (claimed.count === 0) return "skipped";

    const [order, settings, content] = await Promise.all([
      prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } }),
      getNotificationSettings(),
      getSiteContent(),
    ]);
    const provider = getProvider();
    if (!provider || !settings.whatsappNumber || !settings.whatsappEnabled) {
      const reason = !settings.whatsappEnabled
        ? "WhatsApp alerts are switched off"
        : !settings.whatsappNumber
          ? "No admin WhatsApp number is set"
          : "WhatsApp API credentials are not configured";
      // Not an attempt: give the attempt back so it can be sent once setup is complete.
      await prisma.order.update({
        where: { id: orderId },
        data: { whatsappStatus: "not_configured", whatsappError: reason, whatsappAttempts: { decrement: 1 } },
      });
      await logEvent(orderId, "whatsapp_skipped", `WhatsApp alert not sent: ${reason}.`);
      return "not_configured";
    }

    try {
      const messageId = await deliver(provider, settings.whatsappNumber, buildOrderMessage(order, content.commerce.currencySymbol));
      await prisma.order.update({
        where: { id: orderId },
        data: { whatsappStatus: "sent", whatsappError: "", whatsappMessageId: messageId, whatsappSentAt: new Date() },
      });
      await logEvent(orderId, "whatsapp_sent", `WhatsApp alert sent to +${settings.whatsappNumber} via ${provider.kind}.`);
      return "sent";
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await prisma.order.update({ where: { id: orderId }, data: { whatsappStatus: "failed", whatsappError: message.slice(0, 500) } });
      await logEvent(orderId, "whatsapp_failed", `WhatsApp attempt ${order.whatsappAttempts} failed: ${message}`);
      console.error(`[whatsapp] order ${order.orderNumber}: ${message}`);
      return "failed";
    }
  } catch (err) {
    console.error("[whatsapp] unexpected error", err);
    return "error";
  }
}

let sweeping = false;
/**
 * Retries failed alerts (up to 3 attempts, at least 1 minute apart) and recovers sends
 * interrupted by a server restart. Runs whenever the admin panel polls for new orders.
 */
export async function retryWhatsAppAlerts() {
  if (sweeping) return;
  sweeping = true;
  try {
    const minuteAgo = new Date(Date.now() - 60_000);
    const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    await prisma.order.updateMany({
      where: { whatsappStatus: "sending", updatedAt: { lt: new Date(Date.now() - 2 * 60_000) } },
      data: { whatsappStatus: "failed", whatsappError: "Send was interrupted" },
    });
    const due = await prisma.order.findMany({
      where: {
        createdAt: { gte: since },
        whatsappAttempts: { lt: MAX_ATTEMPTS },
        OR: [
          { whatsappStatus: "failed", updatedAt: { lt: minuteAgo } },
          { whatsappStatus: "pending", createdAt: { lt: new Date(Date.now() - 30_000) } },
        ],
      },
      select: { id: true },
      take: 10,
    });
    for (const o of due) await sendOrderWhatsApp(o.id);
  } finally {
    sweeping = false;
  }
}

/** Sends a short test message using the current settings. Throws with the provider's error. */
export async function sendWhatsAppTest() {
  const provider = getProvider();
  const settings = await getNotificationSettings();
  if (!provider) throw new Error("WhatsApp API credentials are not configured on the server (see README).");
  if (!settings.whatsappNumber) throw new Error("Set the admin WhatsApp number first.");
  const { storeName } = await getSiteContent();
  const text = `Test message from ${storeName}: WhatsApp order alerts are working.`;
  const params = ["#TEST", "Test Customer", "03000000000", "Test product x1", "Rs. 0", "Test address"];
  await deliver(provider, settings.whatsappNumber, { text, templateParams: params });
  return settings.whatsappNumber;
}

/** Lets an admin re-send an order's alert manually (only if it was never delivered). */
export async function resendOrderWhatsApp(orderId: string) {
  await prisma.order.updateMany({
    where: { id: orderId, whatsappStatus: { in: ["failed", "not_configured"] } },
    data: { whatsappStatus: "pending", whatsappAttempts: 0 },
  });
  return sendOrderWhatsApp(orderId);
}
