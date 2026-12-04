import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { getActivityLogsAction } from "@/app/actions/activity";
import { ActivityLogManager } from "@/components/admin/ActivityLogManager";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const user = await requireAuth(["ADMIN", "STAFF"]).catch(() => null);
  if (!user) {
    redirect("/admin/login");
  }

  const [initialLogs, users] = await Promise.all([
    getActivityLogsAction({ range: "TODAY", limit: 400 }),
    prisma.user.findMany({
      select: { name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const staffNames = Array.from(
    new Set([
      ...users.map((u) => u.name),
      ...initialLogs.map((l) => l.userName),
    ])
  ).filter(Boolean);

  return (
    <ActivityLogManager
      initialLogs={initialLogs}
      staffNames={staffNames}
    />
  );
}
