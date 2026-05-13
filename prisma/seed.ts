/**
 * Seed script — optional. Creates demo auth users via Supabase Admin when
 * SUPABASE_SERVICE_ROLE_KEY is set; otherwise prints manual steps.
 *
 * Run: npm run db:seed
 */
import { PrismaClient, MembershipRole } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.info(
      "[seed] Skipping auth user creation — set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to auto-provision test users.",
    );
    console.info("[seed] After signing up in the app, use Prisma Studio to inspect organizations and memberships.");
    return;
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const demoEmail = "founder@example.com";
  const demoPassword = "password12345";

  const { data, error } = await admin.auth.admin.createUser({
    email: demoEmail,
    password: demoPassword,
    email_confirm: true,
    user_metadata: { full_name: "Demo Founder" },
  });

  if (error && !error.message?.includes("already been registered")) {
    console.error("[seed] Supabase admin error:", error.message);
    return;
  }

  const userId = data.user?.id;
  if (!userId) {
    console.info("[seed] User may already exist — fetch id from Supabase dashboard if needed.");
    return;
  }

  await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: demoEmail,
      fullName: "Demo Founder",
    },
    update: { email: demoEmail, fullName: "Demo Founder" },
  });

  const slug = `demo-${userId.slice(0, 8)}`;
  const org = await prisma.organization.create({
    data: {
      name: "Demo Workspace",
      slug,
      ownerId: userId,
      memberships: {
        create: { userId, role: MembershipRole.owner },
      },
      subscription: {
        create: {},
      },
      activityLogs: {
        create: {
          userId,
          action: "organization.seeded",
          metadata: { source: "prisma/seed.ts" },
        },
      },
    },
  });

  console.info("[seed] Created demo workspace:", org.slug);
  console.info("[seed] Sample account:", demoEmail, "/", demoPassword);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
