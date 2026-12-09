"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { orderStatusLabel } from "@/lib/format";
import { api, toast } from "@/components/admin/api";
import { btn, inputCls } from "@/components/admin/ui";

export default function OrderStatusControl({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api(`/api/admin/orders/${id}`, { method: "PATCH", json: { status: value } });
      toast(`Order marked as ${orderStatusLabel[value].toLowerCase()}`);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <select className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Order status">
        {Object.entries(orderStatusLabel).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>
      <button className={`${btn.primary} w-full`} onClick={save} disabled={saving || value === status}>
        {saving && <Loader2 size={16} className="animate-spin" />} Update status
      </button>
    </div>
  );
}
