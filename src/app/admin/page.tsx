import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminFromServerCookies } from "@/lib/auth";
import { getBusinessConfig } from "@/lib/db";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workshop Operations Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const admin = await getAdminFromServerCookies();
  if (!admin) {
    redirect("/admin/login");
  }

  const config = await getBusinessConfig();

  return (
    <AdminDashboardClient
      adminName={admin.name}
      adminEmail={admin.email}
      initialConfig={config}
    />
  );
}
