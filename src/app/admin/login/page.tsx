import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminFromServerCookies } from "@/lib/auth";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const existing = await getAdminFromServerCookies();
  if (existing) {
    redirect("/admin");
  }

  return (
    <section className="flex min-h-[75vh] items-center justify-center bg-[#F5F7FA] px-4 py-16">
      <AdminLoginClient mfaEnabled={Boolean(process.env.ADMIN_MFA_SECRET)} />
    </section>
  );
}
