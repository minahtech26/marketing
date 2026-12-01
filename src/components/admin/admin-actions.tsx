"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type Props =
  | { kind: "moderate"; id: string }
  | { kind: "report"; id: string }
  | { kind: "user"; id: string; suspended: boolean }
  | { kind: "business"; id: string; status: string };

export function AdminActions(props: Props) {
  const router = useRouter();
  const showToast = useToast();
  const [pending, setPending] = useState(false);

  async function send(endpoint: string, payload: Record<string, unknown>, success: string) {
    setPending(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Action failed.");
      showToast({ message: success, tone: "success" });
      router.refresh();
    } catch (caught) {
      showToast({
        message: caught instanceof Error ? caught.message : "Action failed.",
        tone: "error",
      });
    } finally {
      setPending(false);
    }
  }

  if (props.kind === "moderate") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} size="sm" onClick={() => send("/api/admin/moderate", { advertisementId: props.id, status: "approved" }, "Advertisement approved.")}>
          Approve
        </Button>
        <Button disabled={pending} size="sm" variant="outline" onClick={() => {
          const reason = window.prompt("Reason for rejection");
          if (reason?.trim()) void send("/api/admin/moderate", { advertisementId: props.id, status: "rejected", reason }, "Advertisement rejected.");
        }}>
          Reject
        </Button>
        <Button disabled={pending} size="sm" variant="ghost" onClick={() => send("/api/admin/moderate", { advertisementId: props.id, status: "suspended" }, "Advertisement suspended.")}>
          Suspend
        </Button>
      </div>
    );
  }

  if (props.kind === "report") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} size="sm" variant="outline" onClick={() => send("/api/admin/reports", { reportId: props.id, status: "investigating" }, "Report marked as investigating.")}>
          Investigate
        </Button>
        <Button disabled={pending} size="sm" onClick={() => {
          const note = window.prompt("Resolution note") ?? "";
          void send("/api/admin/reports", { reportId: props.id, status: "resolved", note }, "Report resolved.");
        }}>
          Resolve
        </Button>
        <Button disabled={pending} size="sm" variant="ghost" onClick={() => send("/api/admin/reports", { reportId: props.id, status: "dismissed" }, "Report dismissed.")}>
          Dismiss
        </Button>
      </div>
    );
  }

  if (props.kind === "user") {
    return (
      <Button disabled={pending} size="sm" variant={props.suspended ? "outline" : "danger"} onClick={() => send("/api/admin/users", { userId: props.id, suspended: !props.suspended }, props.suspended ? "Account restored." : "Account suspended.")}>
        {props.suspended ? "Restore" : "Suspend"}
      </Button>
    );
  }

  return (
    <select
      aria-label="Business verification status"
      className="min-h-10 rounded-xl border border-border bg-white px-3 text-xs font-semibold"
      defaultValue={props.status}
      disabled={pending}
      onChange={(event) => {
        void send("/api/admin/businesses", { businessId: props.id, status: event.target.value }, "Verification status updated.");
      }}
    >
      {["unverified", "pending", "verified", "rejected", "suspended"].map((status) => (
        <option key={status} value={status}>{status}</option>
      ))}
    </select>
  );
}
