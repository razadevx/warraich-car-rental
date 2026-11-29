import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PortalRootPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/admin/login");
  }

  redirect("/admin");
}
