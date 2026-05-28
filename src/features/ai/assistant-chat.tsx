"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

type Props = {
  initialChats: Array<{ id: string; title: string | null; updatedAt: string }>;
  aiConfigured: boolean;
};

export function AssistantChat({ initialChats, aiConfigured }: Props) {
  const [chatId, setChatId] = React.useState<string | undefined>();
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  async function send() {
    const text = input.trim();
    if (!text || streaming || !aiConfigured) return;

    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setStreaming(true);
    let assistant = "";

    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, message: text }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "Request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          const data = JSON.parse(line.slice(6)) as {
            type: string;
            chatId?: string;
            text?: string;
            message?: string;
          };
          if (data.type === "meta" && data.chatId) setChatId(data.chatId);
          if (data.type === "token" && data.text) {
            assistant += data.text;
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = { role: "assistant", content: assistant };
              return copy;
            });
          }
          if (data.type === "error") throw new Error(data.message);
        }
      }
    } catch (err) {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "assistant",
          content: err instanceof Error ? err.message : "Something went wrong",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }

  function startNewChat() {
    setChatId(undefined);
    setMessages([]);
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      <aside className="hidden w-52 shrink-0 flex-col gap-2 border-r pr-4 md:flex">
        <Button variant="outline" size="sm" onClick={startNewChat}>
          New chat
        </Button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {initialChats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChatId(c.id)}
              className={cn(
                "w-full truncate rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted",
                chatId === c.id && "bg-muted font-medium",
              )}
            >
              {c.title ?? "Untitled"}
            </button>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {!aiConfigured && (
          <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
            Add <code className="text-xs">GEMINI_API_KEY</code> to your .env to enable the assistant.
          </p>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto rounded-xl border bg-card/50 p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
              <Sparkles className="h-8 w-8 opacity-50" />
              <p className="max-w-sm text-sm">
                Ask me to summarize workspace activity, draft team updates, write onboarding emails, or
                generate release notes.
              </p>
            </div>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[90%] rounded-lg px-3 py-2 text-sm",
                  m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                {m.role === "assistant" ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || "…"}</ReactMarkdown>
                  </div>
                ) : (
                  m.content
                )}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your workspace…"
            rows={2}
            disabled={streaming || !aiConfigured}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <Button type="submit" size="icon" disabled={streaming || !aiConfigured} className="h-auto shrink-0">
            {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}
