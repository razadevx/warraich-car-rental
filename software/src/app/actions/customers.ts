"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth/session";
import { customerUpdateSchema } from "@/lib/validations/car";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";

export async function updateCustomerAction(id: string, formData: any) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  const validation = customerUpdateSchema.safeParse(formData);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0]?.message || "Invalid customer data" };
  }

  const data = validation.data;

  try {
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        fullName: data.fullName,
        phone: data.phone,
        email: (data.email || "").toLowerCase().trim(),
        address: data.address || null,
        drivingLicenceDetails: data.drivingLicenceDetails || null,
        internalNotes: data.internalNotes || null,
      },
    });

    revalidatePath("/admin/customers");
    await logActivity({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      module: "CUSTOMER",
      action: "UPDATED",
      entityId: customer.id,
      entityLabel: customer.fullName,
      description: `Updated customer profile for ${customer.fullName} (${customer.phone})`,
    });
    return { success: true, customer };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update customer" };
  }
}

export async function createCustomerAction(formData: any) {
  const staff = await requireAuth(["ADMIN", "STAFF"]);

  const validation = customerUpdateSchema.safeParse(formData);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0]?.message || "Invalid customer data" };
  }

  const data = validation.data;

  try {
    const customer = await prisma.customer.create({
      data: {
        fullName: data.fullName,
        phone: data.phone,
        email: (data.email || "").toLowerCase().trim(),
        address: data.address || null,
        drivingLicenceDetails: data.drivingLicenceDetails || null,
        internalNotes: data.internalNotes || null,
      },
    });

    revalidatePath("/admin/customers");
    await logActivity({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      module: "CUSTOMER",
      action: "CREATED",
      entityId: customer.id,
      entityLabel: customer.fullName,
      description: `Added new customer ${customer.fullName} (${customer.phone})`,
    });
    return { success: true, customer };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create customer" };
  }
}

export async function deleteCustomerAction(id: string) {
  await requireAuth(["ADMIN"]);
  const { softDeleteEntityAction } = await import("./trash");
  return softDeleteEntityAction("CUSTOMER", id);
}
