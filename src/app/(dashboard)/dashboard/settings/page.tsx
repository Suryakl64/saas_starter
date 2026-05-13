import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { DeleteOrgButton } from "@/features/dashboard/delete-org-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

export default async function SettingsPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization || !ctx.role) {
    redirect("/dashboard");
  }

  const isOwner = ctx.role === "owner";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace profile and advanced options.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>Basic details visible to members.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{ctx.organization.name}</span>
            <Badge variant="outline">/{ctx.organization.slug}</Badge>
          </div>
          <p className="text-muted-foreground">
            Your role: <span className="capitalize text-foreground">{ctx.role}</span>
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>API keys</CardTitle>
          <CardDescription>Optional programmatic access (schema ready, wire your issuance flow).</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The `api_keys` table stores hashed keys per user. Add an issuance endpoint with rate limits before enabling in
          production.
        </CardContent>
      </Card>
      {isOwner ? (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Danger zone</CardTitle>
            <CardDescription>Irreversible actions for this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Separator />
            <DeleteOrgButton organizationId={ctx.organization.id} organizationName={ctx.organization.name} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
