"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle, Loader2, Send } from "lucide-react";
import { api, toast } from "@/components/admin/api";
import { Card, Field, Toggle, btn, inputCls } from "@/components/admin/ui";

interface Status {
  provider: "meta" | "twilio" | null;
  usesTemplate: boolean;
  templateName: string | null;
  number: string;
  enabled: boolean;
  ready: boolean;
}

/** 923140434545 -> 0314 0434545 for display (other countries: +<digits>). */
function displayNumber(n: string) {
  if (/^923\d{9}$/.test(n)) return `0${n.slice(2, 5)} ${n.slice(5)}`;
  return n ? `+${n}` : "";
}

export default function WhatsAppSettingsForm({ initial }: { initial: Status }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  const [number, setNumber] = useState(displayNumber(initial.number));
  const [enabled, setEnabled] = useState(initial.enabled);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const next = await api<Status>("/api/admin/notifications/settings", { method: "PUT", json: { whatsappNumber: number, whatsappEnabled: enabled } });
      setStatus(next);
      setNumber(displayNumber(next.number));
      toast("WhatsApp settings saved");
      router.refresh();
    } catch (err) {
      setError((err as Error).message.replace(/^\w+: /, ""));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    try {
      const r = await api<{ to: string }>("/api/admin/notifications/test", { method: "POST" });
      toast(`Test message sent to ${displayNumber(r.to)}. Check your WhatsApp.`);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setTesting(false);
    }
  };

  const providerName = status.provider === "meta" ? "Meta WhatsApp Cloud API" : status.provider === "twilio" ? "Twilio WhatsApp" : null;

  return (
    <Card title="Settings">
      <form onSubmit={save} className="space-y-5">
        <div className={`flex gap-3 rounded-xl p-3 text-sm ${status.ready ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          {status.ready ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
          <div>
            {status.ready ? (
              <p>WhatsApp alerts are active via {providerName}{status.usesTemplate ? ` (template “${status.templateName}”)` : ""}.</p>
            ) : (
              <>
                <p className="font-medium">WhatsApp alerts are not active yet.</p>
                <ul className="mt-1 list-disc pl-4">
                  {!providerName && <li>Add your WhatsApp API credentials to the server&apos;s <code>.env</code> file (see README, &ldquo;WhatsApp order alerts&rdquo;).</li>}
                  {!status.number && <li>Enter your WhatsApp number below.</li>}
                  {!status.enabled && <li>Alerts are switched off.</li>}
                </ul>
              </>
            )}
            {providerName && status.provider === "meta" && !status.usesTemplate && (
              <p className="mt-1 text-xs">No message template is set: Meta only delivers plain messages if you messaged the business number in the last 24 hours. Set WHATSAPP_TEMPLATE_NAME for reliable alerts.</p>
            )}
          </div>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <Field label="Your WhatsApp number" hint="New-order alerts are sent here. Pakistani numbers like 03001234567 are converted automatically.">
          <input className={inputCls} value={number} onChange={(e) => setNumber(e.target.value)} inputMode="tel" placeholder="03XX XXXXXXX" />
        </Field>
        <Toggle checked={enabled} onChange={setEnabled} label="Send WhatsApp alerts for new orders" />
        <div className="flex flex-wrap gap-2">
          <button className={btn.primary} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />} Save</button>
          <button type="button" className={btn.secondary} onClick={test} disabled={testing || !status.provider || !status.number}>
            {testing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send test message
          </button>
        </div>
      </form>
    </Card>
  );
}
