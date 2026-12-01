import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("promotion_packages")
      .select("id,key,name,duration_days,price_paise,is_active,display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ packages: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Promotion packages are not configured." }, { status: 503 });
  }
}
