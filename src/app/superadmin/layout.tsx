import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/superadmin-auth";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireSuperAdmin();
  if (!user) {
    redirect("/admin");
  }
  return <>{children}</>;
}
