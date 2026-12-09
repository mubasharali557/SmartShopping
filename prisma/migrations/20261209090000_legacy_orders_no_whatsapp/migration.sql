-- Orders placed before WhatsApp alerts existed must never trigger an alert on deploy,
-- and should not flood the admin panel's "new order" bell.
UPDATE "Order"
SET "whatsappStatus" = 'not_configured',
    "whatsappError"  = 'Placed before WhatsApp alerts were added',
    "seenAt"         = COALESCE("seenAt", "createdAt")
WHERE "whatsappStatus" = 'pending' AND "whatsappAttempts" = 0;
