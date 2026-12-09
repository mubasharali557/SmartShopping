import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import AccountForms from "./AccountForms";

export default async function AccountPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin-login");
  return (
    <>
      <PageHeader title="Account" description="Your admin profile and password." />
      <AccountForms
        username={admin.username}
        displayName={admin.displayName}
        passwordChangedAt={admin.passwordChangedAt?.toISOString() ?? null}
      />
    </>
  );
}
