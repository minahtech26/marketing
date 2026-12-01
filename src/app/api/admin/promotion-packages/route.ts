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
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }
  const { data: admin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || admin !== true) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const durationDays = Number(body?.durationDays);
  const priceRupees = Number(body?.priceRupees);
  const active = body?.active !== false;
  if (!/^[0-9a-f-]{36}$/i.test(id) || name.length < 1 || name.length > 80) {
    return NextResponse.json({ error: "Invalid package." }, { status: 400 });
  }
  if (!Number.isInteger(durationDays) || durationDays < 0) {
    return NextResponse.json({ error: "Duration must be a non-negative number of days." }, { status: 400 });
  }
  if (!Number.isFinite(priceRupees) || priceRupees < 0) {
    return NextResponse.json({ error: "Price must be zero or greater." }, { status: 400 });
  }

  const { error } = await supabase
    .from("promotion_packages")
    .update({
      name,
      duration_days: durationDays,
      price_paise: Math.round(priceRupees * 100),
      is_active: active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Promotion package could not be updated." }, { status: 400 });
  }
  return NextResponse.json({ updated: true });
}
