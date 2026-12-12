import { asc, ilike, or, eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, getDb } from "@/lib/db";
import { salons, services } from "@/lib/db/schema";

export async function GET(request: Request) {
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const search = new URL(request.url).searchParams.get("q")?.trim();
  const results = await getDb()
    .select({
      id: salons.id,
      name: salons.name,
      slug: salons.slug,
      description: salons.description,
      address: salons.address,
      city: salons.city,
      timezone: salons.timezone,
      serviceId: services.id,
      serviceName: services.name,
      serviceDescription: services.description,
      pricePaise: services.pricePaise,
      durationMinutes: services.durationMinutes,
    })
    .from(salons)
    .leftJoin(services, and(eq(services.salonId, salons.id), eq(services.isActive, true)))
    .where(
      search
        ? and(
            eq(salons.status, "active"),
            or(ilike(salons.name, `%${search}%`), ilike(salons.city, `%${search}%`)),
          )
        : eq(salons.status, "active"),
    )
    .orderBy(asc(salons.city), asc(salons.name));

  const byId = new Map<string, {
    id: string;
    name: string;
    slug: string;
    description: string;
    address: string;
    city: string;
    timezone: string;
    services: { id: string; name: string; description: string; pricePaise: number; durationMinutes: number }[];
  }>();
  for (const result of results) {
    if (!byId.has(result.id)) {
      byId.set(result.id, {
        id: result.id,
        name: result.name,
        slug: result.slug,
        description: result.description,
        address: result.address,
        city: result.city,
        timezone: result.timezone,
        services: [],
      });
    }
    if (result.serviceId) {
      byId.get(result.id)!.services.push({
        id: result.serviceId,
        name: result.serviceName!,
        description: result.serviceDescription!,
        pricePaise: result.pricePaise!,
        durationMinutes: result.durationMinutes!,
      });
    }
  }
  return NextResponse.json({ salons: [...byId.values()] });
}
