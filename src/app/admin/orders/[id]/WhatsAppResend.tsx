"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { api, toast } from "@/components/admin/api";
import { btn } from "@/components/admin/ui";

export default function WhatsAppResend({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const r = await api<{ whatsappStatus: string; whatsappError: string }>(`/api/admin/orders/${id}`, { method: "POST" });
      if (r.whatsappStatus === "sent") toast("WhatsApp alert sent");
      else toast(r.whatsappError || "WhatsApp alert was not sent", "error");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button onClick={send} disabled={busy} className={`${btn.secondary} mt-2 w-full`}>
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send WhatsApp alert now
    </button>
  );
}
