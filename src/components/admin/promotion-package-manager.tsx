"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";

export type PromotionPackageRow = {
  id: string;
  key: string;
  name: string;
  duration_days: number;
  price_paise: number;
  is_active: boolean;
  display_order: number;
};

export function PromotionPackageManager({ packages }: { packages: PromotionPackageRow[] }) {
  const router = useRouter();
  const showToast = useToast();
  const [pending, setPending] = useState(false);

  async function save(item: PromotionPackageRow, name: string, durationDays: number, priceRupees: number, active: boolean) {
    setPending(true);
    try {
      const response = await fetch("/api/admin/promotion-packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          name,
          durationDays,
          priceRupees,
          active,
        }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Package could not be updated.");
      showToast({ message: "Promotion package updated.", tone: "success" });
      router.refresh();
    } catch (caught) {
      showToast({ message: caught instanceof Error ? caught.message : "Action failed.", tone: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {packages.map((item) => (
        <PackageEditor disabled={pending} key={item.id} item={item} onSave={save} />
      ))}
    </div>
  );
}

function PackageEditor({
  item,
  onSave,
  disabled,
}: {
  item: PromotionPackageRow;
  onSave: (item: PromotionPackageRow, name: string, durationDays: number, priceRupees: number, active: boolean) => Promise<void>;
  disabled: boolean;
}) {
  const [name, setName] = useState(item.name);
  const [duration, setDuration] = useState(String(item.duration_days));
  const [price, setPrice] = useState(String(item.price_paise / 100));
  const [active, setActive] = useState(item.is_active);

  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{item.key}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Name</span>
          <Input onChange={(event) => setName(event.target.value)} value={name} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Status</span>
          <Select onChange={(event) => setActive(event.target.value === "active")} value={active ? "active" : "inactive"}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Duration (days)</span>
          <Input min="0" onChange={(event) => setDuration(event.target.value)} type="number" value={duration} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Price (₹)</span>
          <Input min="0" step="0.01" onChange={(event) => setPrice(event.target.value)} type="number" value={price} />
        </label>
      </div>
      <Button
        className="mt-4"
        disabled={disabled}
        onClick={() => void onSave(item, name, Number(duration), Number(price), active)}
        size="sm"
      >
        Save package
      </Button>
    </div>
  );
}
