import { requireAdminPage } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin-shell";
import { PasswordForm, SettingsForm } from "@/components/settings-form";
import { getSiteSettings } from "@/lib/content/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "后台 · 站点配置" };

export default async function AdminSettingsPage() {
  await requireAdminPage();
  return (
    <AdminShell active="settings" title="站点配置" count="站点信息 · 页脚 · 关于页 · 后台口令">
      <SettingsForm initial={getSiteSettings()} />
      <PasswordForm />
    </AdminShell>
  );
}
