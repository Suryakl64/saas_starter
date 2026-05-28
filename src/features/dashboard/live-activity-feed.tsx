"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { relativeTime } from "@/lib/activity/format";

type ActivityItem = {
  id: string;
  action: string;
  createdAt: string;
  actor: string;
};

type Props = {
  organizationId: string;
  initial: ActivityItem[];
};

export function LiveActivityFeed({ organizationId, initial }: Props) {
  const [items, setItems] = useState(initial);

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`activity-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_logs",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            action: string;
            created_at: string;
          };
          setItems((prev) => [
            {
              id: row.id,
              action: row.action.replace(/\./g, " · "),
              createdAt: row.created_at,
              actor: "Team member",
            },
            ...prev.slice(0, 7),
          ]);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [organizationId]);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((log) => (
        <li key={log.id} className="flex items-start justify-between gap-2 text-sm">
          <div>
            <span className="font-medium">{log.action}</span>
            <p className="text-xs text-muted-foreground">{log.actor}</p>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {relativeTime(new Date(log.createdAt))}
          </span>
        </li>
      ))}
    </ul>
  );
}
