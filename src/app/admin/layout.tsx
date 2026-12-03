import { getCurrentUser } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser().catch(() => null);

  // If user is not authenticated, render cleanly (e.g. for /admin/login)
  if (!user) {
    return <>{children}</>;
  }

  return (
    <AdminShell userRole={user.role} userName={user.name}>
      {children}
    </AdminShell>
  );
}
