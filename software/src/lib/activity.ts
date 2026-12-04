import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export type ActivityModule =
  | "BOOKING"
  | "CUSTOMER"
  | "CAR"
  | "PAYMENT"
  | "INVOICE"
  | "PARKING"
  | "MAINTENANCE"
  | "INSPECTION"
  | "TRASH"
  | "SETTINGS"
  | "AUTH";

export type ActivityActionType =
  | "CREATED"
  | "UPDATED"
  | "STATUS_CHANGED"
  | "PAYMENT_RECORDED"
  | "DELETED"
  | "RESTORED"
  | "PURGED"
  | "LOGIN"
  | "LOGOUT";

export async function logActivity(params: {
  userId?: string | null;
  userName?: string | null;
  userRole?: string | null;
  module: ActivityModule;
  action: ActivityActionType;
  entityId?: string | null;
  entityLabel?: string | null;
  description: string;
  metadata?: Record<string, any> | null;
}) {
  try {
    let userId = params.userId ?? null;
    let userName = params.userName ?? null;
    let userRole = params.userRole ?? null;

    if (!userName || !userRole) {
      const current = await getCurrentUser().catch(() => null);
      if (current) {
        userId = userId ?? current.id;
        userName = userName ?? current.name;
        userRole = userRole ?? current.role;
      }
    }

    await prisma.activityLog.create({
      data: {
        userId: userId || null,
        userName: userName || "System",
        userRole: userRole || "SYSTEM",
        module: params.module,
        action: params.action,
        entityId: params.entityId || null,
        entityLabel: params.entityLabel || null,
        description: params.description,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  } catch (err) {
    // Logging should never break primary business operations
    console.error("Failed to record activity log:", err);
  }
}
