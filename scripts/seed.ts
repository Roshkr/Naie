import { loadEnvConfig } from "@next/env";

const demoSalons = [
  {
    name: "Mauve Room (Demo)",
    slug: "mauve-room-demo-bengaluru",
    description: "A demo neighbourhood studio for cuts, colour and unhurried mornings.",
    city: "Bengaluru",
    address: "Demo location · Indiranagar",
    services: [
      { name: "The easy cut", description: "A thoughtful cut and a little reset.", durationMinutes: 45, pricePaise: 90000 },
      { name: "Wash & blow-dry", description: "A wash, a blow-dry and a fresh start.", durationMinutes: 45, pricePaise: 70000 },
      { name: "Gloss refresh", description: "A little shine and a lot of softness.", durationMinutes: 90, pricePaise: 240000 },
    ],
  },
  {
    name: "The Sunday Studio (Demo)",
    slug: "sunday-studio-demo-pune",
    description: "A demo salon with easy rituals for the rest of your week.",
    city: "Pune",
    address: "Demo location · Koregaon Park",
    services: [
      { name: "Signature cut", description: "A consultation and a cut that feels like you.", durationMinutes: 60, pricePaise: 110000 },
      { name: "Soft waves", description: "Loose, touchable waves for any day.", durationMinutes: 45, pricePaise: 85000 },
    ],
  },
  {
    name: "Mogra & Mane (Demo)",
    slug: "mogra-mane-demo-mumbai",
    description: "A demo neighbourhood salon with a soft spot for good hair.",
    city: "Mumbai",
    address: "Demo location · Bandra West",
    services: [
      { name: "A little trim", description: "A tidy-up and a deep breath.", durationMinutes: 30, pricePaise: 65000 },
      { name: "Colour consultation", description: "Let’s find your shade together.", durationMinutes: 45, pricePaise: 50000 },
      { name: "Wash & style", description: "A wash, a finish and a little extra bounce.", durationMinutes: 60, pricePaise: 95000 },
    ],
  },
];

async function seed() {
  loadEnvConfig(process.cwd());
  const [{ closeDb, db, getDb }, { eq, sql }, { plans, salons, schedules, services }] =
    await Promise.all([
      import("../src/lib/db"),
      import("drizzle-orm"),
      import("../src/lib/db/schema"),
    ]);
  try {
  if (!db) throw new Error("DATABASE_URL is not configured. Set it in .env.local before seeding.");
  const database = getDb();
  await database.insert(plans).values([
    { code: "starter", name: "Little beginnings", description: "A simple home for a small salon team.", maxStaff: 3 },
    { code: "studio", name: "Room to grow", description: "More space for a growing salon team.", maxStaff: 10 },
    { code: "collective", name: "The collective", description: "A larger team, still one lovely salon.", maxStaff: 25 },
  ]).onConflictDoUpdate({
    target: plans.code,
    set: {
      name: sql`excluded.name`,
      description: sql`excluded.description`,
      maxStaff: sql`excluded.max_staff`,
    },
  });

  for (const demo of demoSalons) {
    const [salon] = await database.insert(salons).values({
      name: demo.name,
      slug: demo.slug,
      description: demo.description,
      city: demo.city,
      address: demo.address,
    }).onConflictDoUpdate({
      target: salons.slug,
      set: {
        name: demo.name,
        description: demo.description,
        city: demo.city,
        address: demo.address,
        status: "active",
      },
    }).returning();

    const existingServices = await database.select({ id: services.id }).from(services)
      .where(eq(services.salonId, salon.id)).limit(1);
    if (!existingServices.length) {
      await database.insert(services).values(demo.services.map((service) => ({
        ...service,
        salonId: salon.id,
      })));
    }

    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
      const isClosed = dayOfWeek === 0;
      await database.insert(schedules).values({
        salonId: salon.id,
        dayOfWeek,
        opensAt: "09:00",
        closesAt: "18:00",
        isClosed,
      }).onConflictDoUpdate({
        target: [schedules.salonId, schedules.dayOfWeek],
        set: { opensAt: "09:00", closesAt: "18:00", isClosed },
      });
    }
  }
  console.log(`Seeded ${demoSalons.length} clearly labelled demo salons and the plan catalog.`);
  } finally {
    await closeDb();
  }
}

void seed().catch(() => {
  console.error("Database seeding failed. Check DATABASE_URL, migration status and database availability.");
  process.exitCode = 1;
});
