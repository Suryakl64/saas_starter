"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FileText, Loader2, Trash2, MessageSquare } from "lucide-react";
import { uploadDocumentAction, deleteDocumentAction } from "@/features/documents/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

type Doc = {
  id: string;
  name: string;
  status: string;
  sizeBytes: number;
  createdAt: string;
};

type Props = {
  documents: Doc[];
  aiConfigured: boolean;
};

export function DocumentPanel({ documents, aiConfigured }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<
    Array<{ documentName: string; chunkIndex: number; excerpt: string }>
  >([]);
  const [asking, setAsking] = useState(false);

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    startTransition(async () => {
      try {
        await uploadDocumentAction(fd);
        toast({ title: "Document uploaded", description: "Indexing for AI search…" });
        router.refresh();
      } catch (err) {
        toast({
          title: "Upload failed",
          description: err instanceof Error ? err.message : "Error",
          variant: "destructive",
        });
      }
    });
    e.target.value = "";
  }

  async function ask() {
    if (!question.trim() || !aiConfigured) return;
    setAsking(true);
    try {
      const res = await fetch("/api/ai/documents/ask", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = (await res.json()) as {
        answer?: string;
        citations?: Array<{ documentName: string; chunkIndex: number; excerpt: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error);
      setAnswer(data.answer ?? "");
      setCitations(data.citations ?? []);
    } catch (err) {
      toast({
        title: "Q&A failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "destructive",
      });
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Knowledge base</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input type="file" accept=".pdf,.txt,.md" onChange={onUpload} disabled={pending} />
          {pending && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Processing…
            </p>
          )}
          <ul className="space-y-2">
            {documents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Upload PDFs, TXT, or Markdown files.</p>
            ) : (
              documents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm">{d.name}</span>
                    <Badge variant="secondary" className="shrink-0 text-[10px] capitalize">
                      {d.status}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => {
                      startTransition(async () => {
                        await deleteDocumentAction(d.id);
                        router.refresh();
                      });
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))
            )}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4" />
            Ask your documents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="What does our onboarding doc say about security?"
            rows={3}
          />
          <Button onClick={() => void ask()} disabled={asking || !aiConfigured} className="gap-2">
            {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Ask AI
          </Button>
          {answer && (
            <div className="space-y-3 rounded-lg bg-muted p-3 text-sm">
              <p className="whitespace-pre-wrap">{answer}</p>
              {citations.length > 0 && (
                <div className="space-y-2 border-t pt-2">
                  <p className="text-xs font-medium text-muted-foreground">Citations</p>
                  {citations.map((c, i) => (
                    <p key={i} className="text-xs text-muted-foreground">
                      [{i + 1}] {c.documentName} — {c.excerpt.slice(0, 120)}…
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
