"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth/session";

export interface ActivityFilterInput {
  range?: "TODAY" | "YESTERDAY" | "WEEK" | "MONTH" | "ALL" | "CUSTOM";
  startDate?: string;
  endDate?: string;
  module?: string;
  action?: string;
  userName?: string;
  search?: string;
  limit?: number;
}

export async function getActivityLogsAction(filters: ActivityFilterInput = {}) {
  await requireAuth(["ADMIN", "STAFF"]);

  const where: any = {};
  const now = new Date();

  if (filters.range === "TODAY") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    where.createdAt = { gte: start, lte: end };
  } else if (filters.range === "YESTERDAY") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const start = new Date(y.getFullYear(), y.getMonth(), y.getDate(), 0, 0, 0, 0);
    const end = new Date(y.getFullYear(), y.getMonth(), y.getDate(), 23, 59, 59, 999);
    where.createdAt = { gte: start, lte: end };
  } else if (filters.range === "WEEK") {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    where.createdAt = { gte: start, lte: now };
  } else if (filters.range === "MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    where.createdAt = { gte: start, lte: now };
  } else if (filters.range === "CUSTOM" && (filters.startDate || filters.endDate)) {
    where.createdAt = {};
    if (filters.startDate) {
      const s = new Date(filters.startDate);
      s.setHours(0, 0, 0, 0);
      where.createdAt.gte = s;
    }
    if (filters.endDate) {
      const e = new Date(filters.endDate);
      e.setHours(23, 59, 59, 999);
      where.createdAt.lte = e;
    }
  }

  if (filters.module && filters.module !== "ALL") {
    where.module = filters.module;
  }

  if (filters.action && filters.action !== "ALL") {
    where.action = filters.action;
  }

  if (filters.userName && filters.userName !== "ALL") {
    where.userName = filters.userName;
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { description: { contains: q, mode: "insensitive" } },
      { entityLabel: { contains: q, mode: "insensitive" } },
      { userName: { contains: q, mode: "insensitive" } },
    ];
  }

  const logs = await prisma.activityLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: filters.limit || 300,
  });

  return logs.map((l) => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
  }));
}
