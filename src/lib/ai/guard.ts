import { getSessionUser, ensureDbUser } from "@/lib/auth";
import { resolveActiveOrganization } from "@/lib/dashboard/active-org";

export type AiAuthContext = {
  userId: string;
  organizationId: string;
  role: string;
};

export async function requireAiAccess(): Promise<AiAuthContext> {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await ensureDbUser(user);

  const { organizationId, role } = await resolveActiveOrganization(user.id);

  return {
    userId: user.id,
    organizationId,
    role,
  };
}
