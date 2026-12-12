import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db, getDb } from "@/lib/db";
import { auditLogs, memberships, salons } from "@/lib/db/schema";

const salonInput = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().max(240).default(""),
  description: z.string().trim().max(500).default(""),
  phone: z.string().trim().max(30).optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const parsed = salonInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the salon details." }, { status: 400 });

  const existing = await getDb().query.memberships.findFirst({
    where: (membership, { eq }) => eq(membership.userId, user.id),
  });
  if (existing) {
    return NextResponse.json({ error: "Your account already manages a salon." }, { status: 409 });
  }
  const slugBase = `${slugify(parsed.data.name)}-${slugify(parsed.data.city)}`.slice(0, 72);
  const slug = `${slugBase || "salon"}-${crypto.randomUUID().slice(0, 6)}`;
  const created = await getDb().transaction(async (tx) => {
    const [salon] = await tx
      .insert(salons)
      .values({ ...parsed.data, slug })
      .returning();
    await tx.insert(memberships).values({ salonId: salon.id, userId: user.id, role: "owner" });
    await tx.insert(auditLogs).values({
      actorId: user.id,
      salonId: salon.id,
      action: "salon.created",
      targetType: "salon",
      targetId: salon.id,
    });
    return salon;
  });
  return NextResponse.json({ salon: created }, { status: 201 });
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
