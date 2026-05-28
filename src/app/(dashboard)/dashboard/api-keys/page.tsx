"use client";

import * as React from "react";
import { Plus, Copy, Eye, EyeOff, Trash2, Key, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const keys = [
  {
    id: "1",
    name: "Production",
    prefix: "sk_live_abc",
    suffix: "...xyz9",
    created: "Dec 1, 2024",
    lastUsed: "2 hours ago",
    active: true,
  },
  {
    id: "2",
    name: "Development",
    prefix: "sk_test_def",
    suffix: "...pqr4",
    created: "Nov 12, 2024",
    lastUsed: "5 days ago",
    active: true,
  },
  {
    id: "3",
    name: "CI / CD",
    prefix: "sk_live_ghi",
    suffix: "...mno7",
    created: "Oct 3, 2024",
    lastUsed: "Never",
    active: false,
  },
];

export default function ApiKeysPage() {
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newKeyName, setNewKeyName] = React.useState("");
  const [newKeyValue, setNewKeyValue] = React.useState<string | null>(null);
  const [revealId, setRevealId] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const handleCreate = () => {
    setNewKeyValue("sk_live_" + Math.random().toString(36).slice(2, 18));
  };

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">API Keys</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Keys are scoped to your organization. Keep them secret.
          </p>
        </div>
        <Button
          className="gap-2 rounded-xl"
          onClick={() => {
            setCreateOpen(true);
            setNewKeyValue(null);
            setNewKeyName("");
          }}
        >
          <Plus className="h-4 w-4" />
          New key
        </Button>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-900/20">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="text-xs text-amber-800 dark:text-amber-300">
          API keys grant full access to your organization. Never expose them in client-side code or public
          repositories.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Key</th>
              <th className="hidden px-4 py-3 text-left text-xs font-medium text-muted-foreground md:table-cell">
                Created
              </th>
              <th className="hidden px-4 py-3 text-left text-xs font-medium text-muted-foreground md:table-cell">
                Last used
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
              <th className="w-20 px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {keys.map((k, i) => (
              <tr
                key={k.id}
                className={`group ${i < keys.length - 1 ? "border-b border-border/40" : ""} hover:bg-muted/20`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Key className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">{k.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs">
                      {revealId === k.id
                        ? `${k.prefix}XXXXXXXXXXXXXXXX${k.suffix}`
                        : `${k.prefix}••••••••${k.suffix}`}
                    </code>
                    <button
                      type="button"
                      onClick={() => setRevealId(revealId === k.id ? null : k.id)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {revealId === k.id ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${k.prefix}XXXXXXXXXXXXXXXX${k.suffix}`)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
                <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">{k.created}</td>
                <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">{k.lastUsed}</td>
                <td className="px-4 py-3">
                  {k.active ? (
                    <Badge className="rounded-full bg-emerald-100 text-[10px] text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="rounded-full text-[10px]">
                      Inactive
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>Give your key a name so you can identify it later.</DialogDescription>
          </DialogHeader>
          {!newKeyValue ? (
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Key name</label>
                <Input
                  placeholder="e.g. Production, CI/CD, Mobile app"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" className="rounded-lg" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button className="gap-2 rounded-lg" onClick={handleCreate} disabled={!newKeyName.trim()}>
                  <Key className="h-4 w-4" />
                  Create key
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800/50 dark:bg-emerald-900/20">
                <p className="mb-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  Key created — copy it now. It won&apos;t be shown again.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 overflow-x-auto rounded bg-background p-2 font-mono text-xs">
                    {newKeyValue}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 shrink-0 rounded-lg"
                    onClick={() => handleCopy(newKeyValue)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {copied && (
                  <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400">Copied!</p>
                )}
              </div>
              <div className="flex justify-end">
                <Button className="rounded-lg" onClick={() => setCreateOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
