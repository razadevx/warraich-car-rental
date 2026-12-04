import { cookies } from "next/headers";
import { verifySessionToken } from "./jwt";
import { SessionUser } from "@/types";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE_NAME = "wm_staff_session";

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenUser = await verifySessionToken(token);
  if (!tokenUser) return null;

  try {
    // Verify the user exists in the currently connected database (handles DB switches cleanly)
    let dbUser = await prisma.user.findUnique({
      where: { id: tokenUser.id },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!dbUser && tokenUser.email) {
      dbUser = await prisma.user.findUnique({
        where: { email: tokenUser.email.toLowerCase().trim() },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      });
    }

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    return {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    };
  } catch {
    return tokenUser;
  }
}

export async function requireAuth(allowedRoles: Array<"ADMIN" | "STAFF"> = ["ADMIN", "STAFF"]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: Authentication required");
  }

  if (!allowedRoles.includes(user.role)) {
    throw new Error("Forbidden: Insufficient permissions for this action");
  }

  return user;
}
