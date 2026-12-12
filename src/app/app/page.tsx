import { redirect } from "next/navigation";
import { findSalonMembership, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLanding() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (user.isSuperAdmin) redirect("/app/admin");
  const membership = await findSalonMembership(user.id);
  if (membership) redirect("/app/owner");
  redirect("/app/customer");
}
