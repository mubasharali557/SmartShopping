"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { formatDate } from "@/lib/format";
import { api, toast } from "@/components/admin/api";
import { Card, Field, btn, inputCls } from "@/components/admin/ui";

export default function AccountForms({ username, displayName, passwordChangedAt }: { username: string; displayName: string; passwordChangedAt: string | null }) {
  const router = useRouter();
  const [profile, setProfile] = useState({ username, displayName });
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api("/api/admin/account", { method: "PATCH", json: profile });
      toast("Profile updated");
      router.refresh();
    } catch (err) {
      toast((err as Error).message.replace(/^\w+: /, ""), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (pw.newPassword !== pw.confirm) return setPwError("The new passwords do not match.");
    setSavingPw(true);
    try {
      await api("/api/admin/account/password", { method: "POST", json: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Password changed. Other devices have been signed out.");
      router.refresh();
    } catch (err) {
      setPwError((err as Error).message.replace(/^\w+: /, ""));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Profile">
        <form onSubmit={saveProfile} className="space-y-4">
          <Field label="Display name" hint="Shown in the admin panel.">
            <input className={inputCls} value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} maxLength={60} required />
          </Field>
          <Field label="Username" hint="Used to sign in. Letters, numbers, dots, dashes, underscores.">
            <input className={inputCls} value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value.toLowerCase() })} autoCapitalize="none" maxLength={40} required />
          </Field>
          <button className={btn.primary} disabled={savingProfile}>{savingProfile && <Loader2 size={16} className="animate-spin" />} Save profile</button>
        </form>
      </Card>

      <Card title="Change password" description={passwordChangedAt ? `Last changed ${formatDate(passwordChangedAt)}` : "You are using the initial password."}>
        <form onSubmit={savePassword} className="space-y-4">
          {pwError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{pwError}</p>}
          <Field label="Current password">
            <input className={inputCls} type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
          </Field>
          <Field label="New password" hint="At least 10 characters, with letters and numbers.">
            <input className={inputCls} type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} minLength={10} required />
          </Field>
          <Field label="Confirm new password">
            <input className={inputCls} type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
          </Field>
          <button className={btn.primary} disabled={savingPw}>{savingPw && <Loader2 size={16} className="animate-spin" />} Change password</button>
        </form>
      </Card>
    </div>
  );
}
