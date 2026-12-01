import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Administration is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return NextResponse.json({ error: "Authentication is required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const categoryId = typeof body.categoryId === "string" && body.categoryId ? body.categoryId : null;
  const name = typeof body.name === "string" ? body.name : "";
  const slug = typeof body.slug === "string" ? body.slug : null;
  if (!name.trim()) return NextResponse.json({ error: "Category name is required." }, { status: 400 });

  const { data, error } = await supabase.rpc("admin_upsert_category", {
    p_category_id: categoryId,
    p_name: name,
    p_slug: slug,
    p_description: typeof body.description === "string" ? body.description : null,
    p_icon: typeof body.icon === "string" ? body.icon : null,
    p_is_active: body.isActive !== false,
    p_display_order: Number.isFinite(body.displayOrder) ? Math.max(0, Number(body.displayOrder)) : 0,
  });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Category could not be saved." }, {
      status: forbidden ? 403 : 400,
    });
  }
  return NextResponse.json({ id: data });
}

export async function DELETE(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Administration is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return NextResponse.json({ error: "Authentication is required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const categoryId = typeof body?.categoryId === "string" ? body.categoryId : "";
  if (!/^[0-9a-f-]{36}$/i.test(categoryId)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }
  const { error } = await supabase.rpc("admin_delete_category", { p_category_id: categoryId });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Category could not be deleted." }, {
      status: forbidden ? 403 : 400,
    });
  }
  return NextResponse.json({ deleted: true });
}
