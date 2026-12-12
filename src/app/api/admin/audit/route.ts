import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSessionUser, isSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, users } from "@/lib/db/schema";

export async function GET() {
  const actor = await getSessionUser();
  if (!actor || !(await isSuperAdmin(actor.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const entries = await getDb().select({
    id: auditLogs.id,
    action: auditLogs.action,
    targetType: auditLogs.targetType,
    targetId: auditLogs.targetId,
    salonId: auditLogs.salonId,
    metadata: auditLogs.metadata,
    createdAt: auditLogs.createdAt,
    actorName: users.displayName,
    actorEmail: users.email,
  }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.createdAt)).limit(200);
  return NextResponse.json({ auditLogs: entries });
}
