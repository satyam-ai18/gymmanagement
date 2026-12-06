import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.mustChangePassword) {
    redirect(user.role === "member" ? "/member/set-password" : "/change-password");
  }
  if (user.role === "member") {
    redirect("/member");
  }
  if (user.role === "super_admin") {
    redirect("/superadmin");
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
