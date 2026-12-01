"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  display_order: number;
};

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const showToast = useToast();
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState("0");
  const [pending, setPending] = useState(false);

  function selectCategory(category: CategoryRow) {
    setCategoryId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description);
    setIsActive(category.is_active);
    setDisplayOrder(String(category.display_order));
  }

  function reset() {
    setCategoryId("");
    setName("");
    setSlug("");
    setDescription("");
    setIsActive(true);
    setDisplayOrder("0");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: categoryId || null,
          name,
          slug: slug || null,
          description,
          isActive,
          displayOrder: Number(displayOrder),
        }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Category could not be saved.");
      showToast({ message: categoryId ? "Category updated." : "Category created.", tone: "success" });
      reset();
      router.refresh();
    } catch (caught) {
      showToast({ message: caught instanceof Error ? caught.message : "Action failed.", tone: "error" });
    } finally {
      setPending(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this category? Advertisements using it may lose their category.")) return;
    setPending(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: id }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Category could not be deleted.");
      showToast({ message: "Category deleted.", tone: "success" });
      reset();
      router.refresh();
    } catch (caught) {
      showToast({ message: caught instanceof Error ? caught.message : "Action failed.", tone: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <form className="space-y-4 rounded-2xl border border-border bg-white p-5" onSubmit={save}>
        <h2 className="font-heading text-base font-semibold">{categoryId ? "Edit category" : "Add category"}</h2>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Name</span>
          <Input onChange={(event) => setName(event.target.value)} required value={name} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Slug</span>
          <Input onChange={(event) => setSlug(event.target.value)} placeholder="optional" value={slug} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Description</span>
          <Textarea onChange={(event) => setDescription(event.target.value)} value={description} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Display order</span>
            <Input min="0" onChange={(event) => setDisplayOrder(event.target.value)} type="number" value={displayOrder} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Status</span>
            <Select onChange={(event) => setIsActive(event.target.value === "active")} value={isActive ? "active" : "inactive"}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </label>
        </div>
        <div className="flex gap-2">
          {categoryId ? <Button disabled={pending} variant="outline" onClick={reset} type="button">Cancel</Button> : null}
          <Button className="flex-1" disabled={pending || !name.trim()} type="submit">
            {pending ? "Saving…" : "Save category"}
          </Button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        {categories.length ? (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr className="border-t border-border" key={category.id}>
                  <td className="px-4 py-3">
                    <button className="text-left font-semibold hover:text-accent" onClick={() => selectCategory(category)} type="button">
                      {category.name}
                    </button>
                    <span className="mt-0.5 block text-xs text-muted">{category.slug}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{category.is_active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3">{category.display_order}</td>
                  <td className="px-4 py-3 text-right">
                    <Button disabled={pending} size="sm" variant="ghost" onClick={() => remove(category.id)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-5 py-8 text-sm text-muted">No categories configured.</p>
        )}
      </div>
    </div>
  );
}
