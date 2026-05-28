"use client";

import { useState } from "react";
import { Copy, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

type Props = { aiConfigured: boolean };

export function EmailGenerator({ aiConfigured }: Props) {
  const [type, setType] = useState<"onboarding" | "invite" | "sprint_update" | "announcement">(
    "onboarding",
  );
  const [tone, setTone] = useState<"professional" | "friendly" | "concise" | "enthusiastic">(
    "professional",
  );
  const [context, setContext] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (!aiConfigured) {
      toast({ title: "AI not configured", description: "Add GEMINI_API_KEY to .env", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai/email", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, tone, context, recipientName }),
      });
      const data = (await res.json()) as { content?: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setContent(data.content ?? "");
    } catch (e) {
      toast({
        title: "Generation failed",
        description: e instanceof Error ? e.message : "Error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Email settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="onboarding">Onboarding</SelectItem>
                <SelectItem value="invite">Invite</SelectItem>
                <SelectItem value="sprint_update">Sprint update</SelectItem>
                <SelectItem value="announcement">Announcement</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Tone</Label>
            <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="friendly">Friendly</SelectItem>
                <SelectItem value="concise">Concise</SelectItem>
                <SelectItem value="enthusiastic">Enthusiastic</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Recipient name (optional)</Label>
            <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Extra context</Label>
            <Textarea value={context} onChange={(e) => setContext(e.target.value)} rows={3} />
          </div>
          <Button onClick={() => void generate()} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate email
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Preview</CardTitle>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={!content}
              onClick={() => {
                void navigator.clipboard.writeText(content);
                toast({ title: "Copied to clipboard" });
              }}
            >
              <Copy className="mr-1 h-3.5 w-3.5" />
              Copy
            </Button>
            <Button variant="outline" size="sm" disabled={loading} onClick={() => void generate()}>
              <RefreshCw className="mr-1 h-3.5 w-3.5" />
              Regenerate
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {content ? (
            <pre className="whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm">{content}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">Generated email will appear here.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
