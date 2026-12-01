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
  const businessId = typeof body?.businessId === "string" ? body.businessId : "";
  const status = typeof body?.status === "string" ? body.status : "";
  if (!/^[0-9a-f-]{36}$/i.test(businessId)) {
    return NextResponse.json({ error: "Invalid business profile." }, { status: 400 });
  }
  if (!["unverified", "pending", "verified", "rejected", "suspended"].includes(status)) {
    return NextResponse.json({ error: "Invalid verification status." }, { status: 400 });
  }
  const { error } = await supabase.rpc("admin_set_business_verification", {
    p_business_id: businessId,
    p_status: status,
  });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Verification could not be updated." }, {
      status: forbidden ? 403 : 400,
    });
  }
  return NextResponse.json({ updated: true });
}
