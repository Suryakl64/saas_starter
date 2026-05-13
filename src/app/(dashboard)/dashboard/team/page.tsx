import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { InviteForm } from "@/features/dashboard/invite-form";
import { MemberActions } from "@/features/dashboard/member-actions";
import { InviteRowActions } from "@/features/dashboard/invite-row-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function TeamPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) {
    redirect("/dashboard");
  }

  const orgId = ctx.organization.id;

  const [members, invites] = await Promise.all([
    prisma.membership.findMany({
      where: { organizationId: orgId },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invite.findMany({
      where: { organizationId: orgId, acceptedAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="text-sm text-muted-foreground">Manage members and invitations for this workspace.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Invite people</CardTitle>
          <CardDescription>Invited users must sign in with the same email address the invite was sent to.</CardDescription>
        </CardHeader>
        <CardContent>
          <InviteForm organizationId={orgId} actorRole={ctx.role!} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>Everyone with access to this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.user.fullName ?? "—"}</TableCell>
                  <TableCell>{m.user.email}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {m.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <MemberActions
                      organizationId={orgId}
                      ownerId={ctx.organization!.ownerId}
                      actorRole={ctx.role!}
                      member={{
                        userId: m.userId,
                        email: m.user.email,
                        fullName: m.user.fullName,
                        role: m.role,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Pending invitations</CardTitle>
          <CardDescription>Open invites that have not been accepted yet.</CardDescription>
        </CardHeader>
        <CardContent>
          {invites.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending invitations.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="w-[100px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invites.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.email}</TableCell>
                    <TableCell className="capitalize">{i.role}</TableCell>
                    <TableCell>{i.expiresAt.toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <InviteRowActions inviteId={i.id} organizationId={orgId} actorRole={ctx.role!} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
