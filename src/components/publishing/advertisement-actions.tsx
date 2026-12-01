"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

export function AdvertisementActions({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [pending, setPending] = useState(false);

  async function action(method: "DELETE" | "POST" | "PATCH", submit = false) {
    setPending(true);
    try {
      const response = await fetch(`/api/advertisements/${id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "PATCH" ? JSON.stringify({ submit }) : undefined,
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Action failed.");
      showToast({
        message:
          method === "DELETE"
            ? "Advertisement deleted."
            : method === "POST"
              ? "Advertisement duplicated."
              : submit
                ? "Submitted for review."
                : "Draft saved.",
        tone: "success",
      });
      router.refresh();
      if (method === "POST") {
        router.replace("/dashboard/advertisements");
      }
    } catch (caught) {
      showToast({
        message: caught instanceof Error ? caught.message : "Action failed.",
        tone: "error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button className="px-3" size="sm" variant="outline" onClick={() => router.push(`/dashboard/advertisements/${id}/edit`)}>
        Edit
      </Button>
      {["draft", "rejected"].includes(status) ? (
        <Button className="px-3" disabled={pending} size="sm" variant="outline" onClick={() => action("POST")}>
          Duplicate
        </Button>
      ) : null}
      {status === "rejected" ? (
        <Button className="px-3" disabled={pending} size="sm" onClick={() => action("PATCH", true)}>
          Resubmit
        </Button>
      ) : null}
      <Button className="px-3" disabled={pending} size="sm" variant="ghost" onClick={() => {
        if (window.confirm("Delete this advertisement? This cannot be undone.")) {
          void action("DELETE");
        }
      }}>
        Delete
      </Button>
    </div>
  );
}
